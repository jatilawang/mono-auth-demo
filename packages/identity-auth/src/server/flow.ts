import { createHash } from "node:crypto";
import { getAuthConfig } from "./config";
import { appendResponseCookie } from "./http";
import {
  AUTH_STATE_COOKIE,
  createRandomUrlValue,
  createStateCookieValue,
  getStateCookieOptions,
} from "./session";

const normalizeReturnTo = (value: string | null) => {
  if (!value || !value.startsWith("/")) {
    return "/dashboard";
  }

  return value;
};

const createPkceCodeChallenge = (codeVerifier: string) =>
  createHash("sha256").update(codeVerifier, "ascii").digest("base64url");

export const beginAuthFlow = (
  request: Request,
  mode: "login" | "register",
) => {
  const config = getAuthConfig();
  const state = createRandomUrlValue(24);
  const nonce = createRandomUrlValue(24);
  const codeVerifier = createRandomUrlValue(48);
  const returnTo = normalizeReturnTo(
    new URL(request.url).searchParams.get("returnTo"),
  );

  const url = new URL(config.loginUrl);
  url.searchParams.set("client_id", config.clientId);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid profile email");
  url.searchParams.set("redirect_uri", config.callbackUrl);
  url.searchParams.set("state", state);
  url.searchParams.set("nonce", nonce);
  url.searchParams.set("code_challenge", createPkceCodeChallenge(codeVerifier));
  url.searchParams.set("code_challenge_method", "S256");

  if (mode === "register") {
    url.searchParams.set("kc_action", "register");
  }

  return appendResponseCookie(
    Response.redirect(url, 303),
    AUTH_STATE_COOKIE,
    createStateCookieValue({
      codeVerifier,
      issuedAt: Math.floor(Date.now() / 1000),
      nonce,
      returnTo,
      state,
    }),
    getStateCookieOptions(),
  );
};
