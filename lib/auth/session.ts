import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";
import { sessionSecret } from "./config";

export const SESSION_COOKIE = "gitwrap_session";
const MAX_AGE_SEC = 60 * 60 * 24 * 14;

export type SessionPayload = {
  login: string;
  token: string;
  exp: number;
};

function keyFromSecret(secret: string): Buffer {
  return createHash("sha256").update(secret).digest();
}

export function sealSession(payload: SessionPayload, secret: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", keyFromSecret(secret), iv);
  const encoded = Buffer.concat([
    cipher.update(JSON.stringify(payload), "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encoded]).toString("base64url");
}

export function unsealSession(value: string, secret: string): SessionPayload | null {
  try {
    const buffer = Buffer.from(value, "base64url");
    const iv = buffer.subarray(0, 12);
    const tag = buffer.subarray(12, 28);
    const encoded = buffer.subarray(28);
    const decipher = createDecipheriv("aes-256-gcm", keyFromSecret(secret), iv);
    decipher.setAuthTag(tag);
    const json = Buffer.concat([decipher.update(encoded), decipher.final()]).toString(
      "utf8",
    );
    const payload = JSON.parse(json) as SessionPayload;
    if (!payload.login || !payload.token || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export function createSessionValue(login: string, token: string): string | null {
  const secret = sessionSecret();
  if (!secret) return null;
  return sealSession(
    { login, token, exp: Date.now() + MAX_AGE_SEC * 1000 },
    secret,
  );
}

export function readSessionValue(value: string | undefined): SessionPayload | null {
  const secret = sessionSecret();
  if (!secret || !value) return null;
  return unsealSession(value, secret);
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SEC,
  };
}
