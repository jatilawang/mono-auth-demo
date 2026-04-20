const APP_URL = process.env.APP_URL ?? "http://localhost:3000";
const KEYCLOAK_PUBLIC_URL =
  process.env.KEYCLOAK_PUBLIC_URL ?? "http://localhost:8080";
const KEYCLOAK_REALM = process.env.KEYCLOAK_REALM ?? "mono";
const KEYCLOAK_ADMIN = process.env.KEYCLOAK_ADMIN ?? "admin";
const KEYCLOAK_ADMIN_PASSWORD = process.env.KEYCLOAK_ADMIN_PASSWORD ?? "admin";

const ONE_BY_ONE_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wn0N6cAAAAASUVORK5CYII=";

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

const assert = (condition, message) => {
  if (!condition) {
    throw new Error(message);
  }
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

const readJsonResponse = async (response) => {
  const text = await response.text();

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

  throw new Error("Too many redirects during storefront asset e2e flow");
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
  const email = `storefront-assets-${Date.now()}@example.com`;
  const password = `StorefrontAssets-${Date.now()}!`;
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
        firstName: "Storefront",
        lastName: "Assets",
        username: email,
      }),
    },
  );

  if (response.status !== 201) {
    throw new Error(`Failed to create e2e user: ${await response.text()}`);
  }

  const location = response.headers.get("location");
  const userId = location?.split("/").at(-1);

  assert(typeof userId === "string" && userId.length > 0, "Missing created user id");

  return { email, password, userId };
};

const deleteTestUser = async (userId) => {
  const accessToken = await getAdminAccessToken();
  const response = await fetch(
    `${KEYCLOAK_PUBLIC_URL}/admin/realms/${KEYCLOAK_REALM}/users/${userId}`,
    {
      method: "DELETE",
      headers: {
        authorization: `Bearer ${accessToken}`,
      },
    },
  );

  if (response.status !== 204) {
    throw new Error(`Failed to delete e2e user ${userId}: ${await response.text()}`);
  }
};

const createImageFile = (name) =>
  new File([Buffer.from(ONE_BY_ONE_PNG_BASE64, "base64")], name, {
    type: "image/png",
  });

const uploadAsset = async (jar, kind, fileName) => {
  const formData = new FormData();
  formData.set("kind", kind);
  formData.set("file", createImageFile(fileName));

  const response = await fetchWithJar(`${APP_URL}/api/my-store/assets`, jar, {
    body: formData,
    headers: {
      origin: APP_URL,
    },
    method: "POST",
  });

  const payload = await readJsonResponse(response);

  assert(
    response.status === 201 &&
      typeof payload?.asset?.url === "string" &&
      payload.asset.url.startsWith("/api/assets/"),
    `Asset upload failed: ${JSON.stringify(payload)}`,
  );

  const assetResponse = await fetch(`${APP_URL}${payload.asset.url}`);
  const assetBuffer = Buffer.from(await assetResponse.arrayBuffer());

  assert(assetResponse.ok, "Uploaded asset could not be fetched back from the BFF");
  assert(
    assetResponse.headers.get("content-type") === "image/png",
    `Expected uploaded asset content-type image/png, got ${assetResponse.headers.get("content-type")}`,
  );
  assert(assetBuffer.length > 0, "Uploaded asset response body was empty");

  return payload.asset.url;
};

const run = async () => {
  await waitForHttp(APP_URL, "web app");
  await waitForHttp(
    `${KEYCLOAK_PUBLIC_URL}/realms/${KEYCLOAK_REALM}/.well-known/openid-configuration`,
    "Keycloak realm",
  );

  let user = null;

  try {
    user = await createTestUser();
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
          password: user.password,
          username: user.email,
        }),
      },
    );

    const loginResult = await followRedirects(
      loginSubmitResponse,
      new URL(loginForm.action, keycloakLoginUrl).toString(),
      jar,
    );

    assert(
      new URL(loginResult.url).pathname === "/dashboard",
      `Expected login flow to land on /dashboard but got ${new URL(loginResult.url).pathname}`,
    );

    const storeLogoUrl = await uploadAsset(
      jar,
      "store-logo",
      "storefront-store-logo.png",
    );
    const productImageUrl = await uploadAsset(
      jar,
      "product-image",
      "storefront-product-image.png",
    );

    const openStoreResponse = await fetchWithJar(`${APP_URL}/api/my-store`, jar, {
      body: JSON.stringify({
        description:
          "Toko smoke test untuk memverifikasi upload aset storefront lewat MinIO.",
        location: "Desa Sukamakmur, Kec. Sukamaju",
        logo: storeLogoUrl,
        name: `Toko E2E ${Date.now()}`,
      }),
      headers: {
        "content-type": "application/json",
        origin: APP_URL,
      },
      method: "POST",
    });
    const openStorePayload = await readJsonResponse(openStoreResponse);

    assert(
      openStoreResponse.status === 201 &&
        openStorePayload?.merchant?.logo === storeLogoUrl,
      `Open store failed: ${JSON.stringify(openStorePayload)}`,
    );

    const storefrontResponse = await fetchWithJar(`${APP_URL}/api/storefront`, jar);
    const storefrontPayload = await readJsonResponse(storefrontResponse);
    const firstCategoryId = storefrontPayload?.categories?.[0]?.id;

    assert(
      storefrontResponse.ok && typeof firstCategoryId === "string",
      "Could not resolve storefront categories for product creation",
    );

    const createProductResponse = await fetchWithJar(
      `${APP_URL}/api/my-store/products`,
      jar,
      {
        body: JSON.stringify({
          categoryId: firstCategoryId,
          description:
            "Produk smoke test yang memakai URL gambar hasil upload MinIO.",
          image: productImageUrl,
          name: `Produk E2E ${Date.now()}`,
          price: 15000,
          stock: 8,
        }),
        headers: {
          "content-type": "application/json",
          origin: APP_URL,
        },
        method: "POST",
      },
    );
    const createProductPayload = await readJsonResponse(createProductResponse);

    assert(
      createProductResponse.status === 201 &&
        createProductPayload?.product?.image === productImageUrl,
      `Create product failed: ${JSON.stringify(createProductPayload)}`,
    );

    console.log(
      JSON.stringify({
        merchantId: openStorePayload.merchant.id,
        productId: createProductPayload.product.id,
        productImageUrl,
        status: "ok",
        storeLogoUrl,
        user: user.email,
      }),
    );
  } finally {
    if (user?.userId) {
      await deleteTestUser(user.userId);
    }
  }
};

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
