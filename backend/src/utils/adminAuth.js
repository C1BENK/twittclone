import crypto from "node:crypto";

import { ENV } from "../config/env.js";

// The hidden admin account (see routes/admin.route.js). Its MongoDB
// document uses this synthetic clerkId; it never exists in Clerk itself.
export const ADMIN_CLERK_ID = "admin_c1benk";

const TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;

export const hashPassword = (password) => {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64);

  return `scrypt:${salt.toString("hex")}:${hash.toString("hex")}`;
};

export const verifyPassword = (password, stored) => {
  try {
    const [scheme, saltHex, hashHex] = String(stored || "").split(":");

    if (scheme !== "scrypt" || !saltHex || !hashHex) return false;

    const expected = Buffer.from(hashHex, "hex");
    const actual = crypto.scryptSync(password, Buffer.from(saltHex, "hex"), expected.length);

    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
};

const base64Url = (value) => Buffer.from(value).toString("base64url");

const sign = (data) =>
  crypto.createHmac("sha256", ENV.ADMIN_JWT_SECRET).update(data).digest("base64url");

// Compact HS256 tokens, signed with ADMIN_JWT_SECRET (backend .env only).
export const signAdminToken = (username) => {
  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = base64Url(
    JSON.stringify({
      sub: ADMIN_CLERK_ID,
      username,
      iat: now,
      exp: now + TOKEN_TTL_SECONDS,
    })
  );
  const unsigned = `${header}.${payload}`;

  return `${unsigned}.${sign(unsigned)}`;
};

export const verifyAdminToken = (token) => {
  if (!token || typeof token !== "string" || !ENV.ADMIN_JWT_SECRET) return null;

  const parts = token.split(".");
  if (parts.length !== 3) return null;

  const [header, payload, signature] = parts;
  const expected = sign(`${header}.${payload}`);
  const givenBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);

  if (
    givenBuffer.length !== expectedBuffer.length ||
    !crypto.timingSafeEqual(givenBuffer, expectedBuffer)
  ) {
    return null;
  }

  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));

    if (data.sub !== ADMIN_CLERK_ID) return null;
    if (!data.exp || data.exp < Math.floor(Date.now() / 1000)) return null;

    return data;
  } catch {
    return null;
  }
};
