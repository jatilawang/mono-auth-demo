import { getAuthConfig } from "./config";
import { beginAuthFlow } from "./flow";
import { appendResponseCookie, getRequestCookie } from "./http";
import { getVerifiedIdTokenRoles, verifyIdToken } from "./oidc";
import {
  AUTH_SESSION_COOKIE,
  AUTH_STATE_COOKIE,
  clearSessionCookie,
  clearStateCookie,
  createSession,
  destroySession,
  getSessionCookieMaxAge,
  getSessionCookieOptions,
  isExpiredState,
  readSession,
  readStateCookieValue,
} from "./session";

type AuthTokenPayload = {
  access_token?: string;
  expires_in?: number;
  id_token?: string;
  token_type?: string;
};

const buildErrorRedirect = (request: Request, code: string) => {
  const url = new URL("/", request.url);
  url.searchParams.set("authError", code);
  return url;
};

const buildAuthErrorResponse = (request: Request, code: string) => {
  return clearStateCookie(
    clearSessionCookie(Response.redirect(buildErrorRedirect(request, code), 303)),
  );
};

const exchangeAuthorizationCode = async (
  request: Request,
  code: string,
  codeVerifier: string,
) => {
  const config = getAuthConfig();
  const tokenResponse = await fetch(config.tokenUrl, {
    body: new URLSearchParams({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      code,
      code_verifier: codeVerifier,
      grant_type: "authorization_code",
      redirect_uri: config.callbackUrl,
    }),
    headers: {
      "content-type": "application/x-www-form-urlencoded",
    },
    method: "POST",
  });

  if (!tokenResponse.ok) {
    return {
      errorResponse: buildAuthErrorResponse(request, "token_exchange_failed"),
    };
  }

  const tokenPayload = (await tokenResponse.json()) as AuthTokenPayload;

  if (
    !tokenPayload.access_token ||
    !tokenPayload.expires_in ||
    !tokenPayload.id_token ||
    tokenPayload.token_type?.toLowerCase() !== "bearer"
  ) {
    return {
      errorResponse: buildAuthErrorResponse(request, "invalid_token_response"),
    };
  }

  return {
    tokenPayload: {
      accessToken: tokenPayload.access_token,
      expiresIn: tokenPayload.expires_in,
      idToken: tokenPayload.id_token,
    },
  };
};

export const startLoginFlow = (request: Request) =>
  beginAuthFlow(request, "login");

export const startRegistrationFlow = (request: Request) =>
  beginAuthFlow(request, "register");

export const handleAuthCallback = async (request: Request) => {
  const requestUrl = new URL(request.url);
  const stateCookie = readStateCookieValue(
    getRequestCookie(request, AUTH_STATE_COOKIE),
  );

  if (!stateCookie || isExpiredState(stateCookie)) {
    return buildAuthErrorResponse(request, "missing_state");
  }

  const returnedState = requestUrl.searchParams.get("state");
  const code = requestUrl.searchParams.get("code");
  const error = requestUrl.searchParams.get("error");

  if (error) {
    return buildAuthErrorResponse(request, error);
  }

  if (!code || returnedState !== stateCookie.state) {
    return buildAuthErrorResponse(request, "invalid_callback");
  }

  const exchangeResult = await exchangeAuthorizationCode(
    request,
    code,
    stateCookie.codeVerifier,
  );

  if ("errorResponse" in exchangeResult) {
    return exchangeResult.errorResponse;
  }

  try {
    const verifiedIdToken = await verifyIdToken(
      exchangeResult.tokenPayload.idToken,
      exchangeResult.tokenPayload.accessToken,
      stateCookie.nonce,
    );
    const expiresAt = Math.min(
      verifiedIdToken.exp,
      Math.floor(Date.now() / 1000) + exchangeResult.tokenPayload.expiresIn,
    );
    const sessionMaxAge = getSessionCookieMaxAge(expiresAt);

    if (sessionMaxAge <= 0) {
      return buildAuthErrorResponse(request, "session_creation_failed");
    }

    const sessionId = await createSession({
      expiresAt,
      idToken: exchangeResult.tokenPayload.idToken,
      user: {
        email: verifiedIdToken.email,
        emailVerified: verifiedIdToken.email_verified,
        name: verifiedIdToken.name,
        preferredUsername: verifiedIdToken.preferred_username,
        roles: getVerifiedIdTokenRoles(verifiedIdToken),
        sub: verifiedIdToken.sub,
      },
    });

    const redirectUrl = new URL(stateCookie.returnTo, getAuthConfig().appUrl);
    const response = appendResponseCookie(
      Response.redirect(redirectUrl, 303),
      AUTH_SESSION_COOKIE,
      sessionId,
      getSessionCookieOptions(sessionMaxAge),
    );
    return clearStateCookie(response);
  } catch {
    return buildAuthErrorResponse(request, "session_creation_failed");
  }
};

export const handleAuthLogout = async (request: Request) => {
  const config = getAuthConfig();
  const sessionId = getRequestCookie(request, AUTH_SESSION_COOKIE);
  const session = await readSession(sessionId);
  const url = new URL(config.logoutUrl);
  url.searchParams.set("client_id", config.clientId);
  url.searchParams.set("post_logout_redirect_uri", `${config.appUrl}/`);

  if (session?.idToken) {
    url.searchParams.set("id_token_hint", session.idToken);
  }

  await destroySession(sessionId);

  return clearSessionCookie(Response.redirect(url, 303));
};
