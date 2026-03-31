import { OAuth2Client } from "google-auth-library";
import { getEnv } from "../config/env.js";
import { httpError } from "../common/utils/http-error.js";

const client = new OAuth2Client();

export async function verifyGoogleIdToken(idToken) {
  const env = getEnv();

  if (!idToken) {
    throw httpError(400, "idToken is required");
  }

  if (!env.googleClientIds.length) {
    throw httpError(500, "Google OAuth is not configured. Set GOOGLE_CLIENT_IDS.");
  }

  const ticket = await client.verifyIdToken({
    idToken,
    audience: env.googleClientIds,
  });

  const payload = ticket.getPayload();

  if (!payload) {
    throw httpError(401, "Invalid Google token");
  }

  if (!payload.email || !payload.email_verified) {
    throw httpError(401, "Google account email is not verified");
  }

  if (env.googleHostedDomain && payload.hd !== env.googleHostedDomain) {
    throw httpError(403, "Google account domain is not allowed");
  }

  return {
    sub: payload.sub,
    email: payload.email.toLowerCase(),
    fullName: payload.name || payload.email,
    profileImage: payload.picture,
    givenName: payload.given_name,
    familyName: payload.family_name,
    locale: payload.locale,
    hostedDomain: payload.hd,
  };
}
