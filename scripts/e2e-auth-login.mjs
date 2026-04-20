const APP_URL = process.env.APP_URL ?? "http://localhost:3000";
const KEYCLOAK_PUBLIC_URL =
  process.env.KEYCLOAK_PUBLIC_URL ?? "http://localhost:8080";
const KEYCLOAK_REALM = process.env.KEYCLOAK_REALM ?? "mono";
const KEYCLOAK_ADMIN = process.env.KEYCLOAK_ADMIN ?? "admin";
const KEYCLOAK_ADMIN_PASSWORD = process.env.KEYCLOAK_ADMIN_PASSWORD ?? "admin";

class CookieJar {
  constructor() {
    this.cookies = new Map();
  }

  addFromResponse(url, response) {
    const setCookies = response.headers.getSetCookie?.() ?? [];

    for (const cookie of setCookies) {
      const [pair] = cookie.split(";");
      const separator = pair.indexOf("=");

      if (separator === -1) {
        continue;
      }

      const name = pair.slice(0, separator).trim();
      const value = pair.slice(separator + 1).trim();
      const hostname = new URL(url).hostname;

      if (!value) {
        this.cookies.delete(`${hostname}:${name}`);
        continue;
      }

      this.cookies.set(`${hostname}:${name}`, value);
    }
  }

  header(url) {
    const hostname = new URL(url).hostname;
    const pairs = [];

    for (const [key, value] of this.cookies.entries()) {
      if (!key.startsWith(`${hostname}:`)) {
        continue;
      }

      pairs.push(`${key.slice(hostname.length + 1)}=${value}`);
    }

    return pairs.join("; ");
  }
}

const decodeHtml = (value) =>
  value
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"')
    .replaceAll("&#x27;", "'")
    .replaceAll("&#39;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">");

const parseAttributes = (tag) => {
  const attributes = {};

  for (const match of tag.matchAll(
    /([a-zA-Z:-]+)\s*=\s*("([^"]*)"|'([^']*)')/g,
  )) {
    attributes[match[1]] = decodeHtml(match[3] ?? match[4] ?? "");
  }

  return attributes;
};

const parseLoginForm = (html) => {
  const formTag = [...html.matchAll(/<form\b[^>]*>/gi)]
    .map((match) => match[0])
    .find((tag) => {
      const attributes = parseAttributes(tag);
      return attributes.id === "kc-form-login";
    });

  if (!formTag) {
    throw new Error("Login form not found in Keycloak response");
  }

  const form = parseAttributes(formTag);
  const fields = {};

  for (const match of html.matchAll(/<input\b[^>]*>/gi)) {
    const attributes = parseAttributes(match[0]);

    if (!attributes.name) {
      continue;
    }

    fields[attributes.name] = attributes.value ?? "";
  }

  return {
    action: form.action,
    fields,
  };
};

const fetchWithJar = async (url, jar, options = {}) => {
  const headers = new Headers(options.headers ?? {});
  const cookie = jar.header(url);

  if (cookie) {
    headers.set("cookie", cookie);
  }

  const response = await fetch(url, {
    ...options,
    headers,
    redirect: "manual",
  });

  jar.addFromResponse(url, response);
  return response;
};

const readResponseText = async (response) => {
  const text = await response.text();

  if (!response.ok) {
    throw new Error(
      `Request failed with ${response.status}: ${text.slice(0, 280)}`,
    );
  }

  return text;
};

const readResponseJson = async (response, options = {}) => {
  const text = options.allowErrorStatus
    ? await response.text()
    : await readResponseText(response);

  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`Expected JSON response but received: ${text.slice(0, 280)}`);
  }
};

const waitForHttp = async (url, label) => {
  const timeoutMs = 180000;
  const start = Date.now();

  while (Date.now() - start < timeoutMs) {
    try {
      const response = await fetch(url, { redirect: "manual" });

      if (response.status < 500) {
        return;
      }
    } catch {}

    await new Promise((resolve) => setTimeout(resolve, 2000));
  }

  throw new Error(`Timed out waiting for ${label} at ${url}`);
};

const getAdminAccessToken = async () => {
  const response = await fetch(
    `${KEYCLOAK_PUBLIC_URL}/realms/master/protocol/openid-connect/token`,
    {
      method: "POST",
      headers: {
        "content-type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        client_id: "admin-cli",
        grant_type: "password",
        password: KEYCLOAK_ADMIN_PASSWORD,
        username: KEYCLOAK_ADMIN,
      }),
    },
  );

  const payload = await response.json();

  if (!response.ok || !payload.access_token) {
    throw new Error(
      `Failed to obtain admin token: ${JSON.stringify(payload).slice(0, 280)}`,
    );
  }

  return payload.access_token;
};

const createTestUser = async () => {
  const email = `auth-e2e-${Date.now()}@example.com`;
  const password = `AuthE2E-${Date.now()}!`;
  const accessToken = await getAdminAccessToken();
  const response = await fetch(
    `${KEYCLOAK_PUBLIC_URL}/admin/realms/${KEYCLOAK_REALM}/users`,
    {
      method: "POST",
      headers: {
        authorization: `Bearer ${accessToken}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        credentials: [
          {
            temporary: false,
            type: "password",
            value: password,
          },
        ],
        email,
        emailVerified: true,
        enabled: true,
        firstName: "Auth",
        lastName: "E2E",
        username: email,
      }),
    },
  );

  if (response.status !== 201) {
    throw new Error(`Failed to create e2e user: ${await response.text()}`);
  }

  return { email, password };
};

const followRedirects = async (initialResponse, initialUrl, jar) => {
  let response = initialResponse;
  let currentUrl = initialUrl;

  for (let index = 0; index < 12; index += 1) {
    const location = response.headers.get("location");

    if (!location || response.status < 300 || response.status >= 400) {
      return { response, url: currentUrl };
    }

    currentUrl = new URL(location, currentUrl).toString();
    response = await fetchWithJar(currentUrl, jar);
  }

  throw new Error("Too many redirects during e2e auth flow");
};

const assert = (condition, message) => {
  if (!condition) {
    throw new Error(message);
  }
};

const run = async () => {
  await waitForHttp(APP_URL, "web app");
  await waitForHttp(
    `${KEYCLOAK_PUBLIC_URL}/realms/${KEYCLOAK_REALM}/.well-known/openid-configuration`,
    "Keycloak realm",
  );

  const credentials = await createTestUser();
  const jar = new CookieJar();
  const loginStartUrl = `${APP_URL}/api/auth/login?returnTo=/dashboard`;

  const startResponse = await fetchWithJar(loginStartUrl, jar);
  assert(
    startResponse.status >= 300 && startResponse.status < 400,
    "Login route did not redirect",
  );

  const keycloakLoginUrl = new URL(
    startResponse.headers.get("location"),
    loginStartUrl,
  ).toString();
  const loginPage = await fetchWithJar(keycloakLoginUrl, jar);
  const loginHtml = await readResponseText(loginPage);
  const loginForm = parseLoginForm(loginHtml);

  const loginSubmitResponse = await fetchWithJar(
    new URL(loginForm.action, keycloakLoginUrl).toString(),
    jar,
    {
      method: "POST",
      headers: {
        "content-type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        ...loginForm.fields,
        password: credentials.password,
        username: credentials.email,
      }),
    },
  );

  const loginResult = await followRedirects(
    loginSubmitResponse,
    new URL(loginForm.action, keycloakLoginUrl).toString(),
    jar,
  );
  const appHostname = new URL(APP_URL).hostname;
  const sessionCookie = jar.cookies.get(`${appHostname}:mono_auth_session`);
  const dashboardUrl = new URL(loginResult.url);

  assert(
    dashboardUrl.pathname === "/dashboard",
    `Expected login flow to land on /dashboard but got ${dashboardUrl.pathname}`,
  );

  const sessionResponse = await fetchWithJar(`${APP_URL}/api/session`, jar);
  const sessionPayload = await readResponseJson(sessionResponse);
  const dashboardApiResponse = await fetchWithJar(`${APP_URL}/api/dashboard`, jar);
  const dashboardPayload = await readResponseJson(dashboardApiResponse);

  assert(
    sessionResponse.ok && sessionPayload?.session?.user?.email === credentials.email,
    "Authenticated session API did not return the logged-in user email",
  );
  assert(
    dashboardApiResponse.ok &&
      dashboardPayload?.session?.user?.email === credentials.email &&
      Array.isArray(dashboardPayload?.recentOrders),
    "Dashboard API did not return the authenticated buyer payload",
  );
  assert(
    typeof sessionCookie === "string" && !sessionCookie.includes("."),
    "Browser should only store an opaque session cookie value",
  );
  assert(
    !jar.cookies.has(`${appHostname}:mono_auth_state`),
    "State cookie should be cleared after callback",
  );

  const logoutResponse = await fetchWithJar(`${APP_URL}/api/auth/logout`, jar);
  const logoutResult = await followRedirects(
    logoutResponse,
    `${APP_URL}/api/auth/logout`,
    jar,
  );
  assert(
    !jar.cookies.has(`${appHostname}:mono_auth_session`),
    "Session cookie should be removed after logout",
  );

  const sessionAfterLogoutResponse = await fetchWithJar(`${APP_URL}/api/session`, jar);
  const sessionAfterLogoutPayload = await readResponseJson(sessionAfterLogoutResponse);

  assert(
    sessionAfterLogoutResponse.ok && sessionAfterLogoutPayload?.session === null,
    "Session API should return null after logout",
  );

  const dashboardAfterLogout = await fetchWithJar(`${APP_URL}/api/dashboard`, jar);
  const dashboardAfterLogoutPayload = await readResponseJson(
    dashboardAfterLogout,
    { allowErrorStatus: true },
  );

  assert(
    dashboardAfterLogout.status === 401 &&
      dashboardAfterLogoutPayload?.error === "unauthorized",
    "Dashboard API should reject access after logout",
  );

  console.log(`Auth e2e passed for ${credentials.email}`);
};

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
