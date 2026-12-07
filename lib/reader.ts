import "server-only";
import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";

/**
 * Client accounts are floo's user accounts ([managed.accounts.users] in
 * floo.app.toml): the browser signs in at /api/auth on this host, asks
 * /api/auth/token for a short-lived JWT, and hands it to this app, which
 * checks it here against the environment's signing keys. Same pattern as
 * Perceptron Papers' lib/reader.ts.
 */
export type Reader = { id: string; email: string; name: string; emailVerified: unknown };

let keys: { url: string; set: JWTVerifyGetKey } | null = null;

function keySet(): JWTVerifyGetKey {
  const url = process.env.FLOO_AUTH_JWKS_URL;
  if (!url) throw new Error("Client accounts are off here: FLOO_AUTH_JWKS_URL is not set.");
  if (keys?.url !== url) keys = { url, set: createRemoteJWKSet(new URL(url), { cacheMaxAge: 10 * 60_000 }) };
  return keys.set;
}

export async function verifyReader(token: string): Promise<Reader> {
  const { payload } = await jwtVerify(token, keySet(), { maxTokenAge: "20m" });
  const id = typeof payload.sub === "string" ? payload.sub : typeof payload.id === "string" ? payload.id : "";
  const email = typeof payload.email === "string" ? payload.email.toLowerCase() : "";
  if (!id || !email) throw new Error("The sign-in token names no client.");
  const name = typeof payload.name === "string" && payload.name.trim() ? payload.name.trim() : email.split("@")[0];
  return { id, email, name: name.slice(0, 80), emailVerified: payload.emailVerified };
}

/** The caller for an API request, from its Authorization: Bearer <reader token>. */
export async function callerFrom(request: Request): Promise<Reader> {
  const header = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(header);
  if (!match) throw new Error("Missing bearer token.");
  return verifyReader(match[1].trim());
}
