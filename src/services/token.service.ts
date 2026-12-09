import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import type { ClientContext } from "../utils/client-ip.js";

export const API_TOKEN_TTL_MS = 15 * 60 * 1000;
const CLOCK_SKEW_MS = 5 * 1000;
const AES_GCM_IV_LENGTH = 12;
const AES_GCM_TAG_LENGTH = 16;

let ephemeralFallbackSecret: Buffer | null = null;

function getTokenSecret(): string | Buffer {
  const configuredSecret = process.env.API_TOKEN_SECRET?.trim();
  if (configuredSecret) {
    return configuredSecret;
  }

  const mongoUri = process.env.MONGODB_URI?.trim();
  if (mongoUri) {
    return createHmac("sha256", "wedding-invitation-api-token")
      .update(mongoUri)
      .digest();
  }

  if (!ephemeralFallbackSecret) {
    ephemeralFallbackSecret = randomBytes(32);
  }
  return ephemeralFallbackSecret;
}

function getEncryptionKey(): Buffer {
  return createHmac("sha256", "wedding-invitation-aes-256-gcm")
    .update(getTokenSecret())
    .digest();
}

function hashClientContext(context?: ClientContext): string {
  if (!context) {
    return "any";
  }
  return createHmac("sha256", getTokenSecret())
    .update(`${context.ip}|${context.userAgent}`)
    .digest("base64url")
    .slice(0, 16);
}

function safeEqualText(a: string, b: string): boolean {
  const aBuffer = Buffer.from(a, "utf8");
  const bBuffer = Buffer.from(b, "utf8");
  return (
    aBuffer.length === bBuffer.length && timingSafeEqual(aBuffer, bBuffer)
  );
}

export type TokenVerificationResult =
  | { valid: true }
  | { valid: false; reason: "expired" | "invalid" };

export function createApiToken(
  context?: ClientContext,
  now = Date.now(),
): string {
  const payload = JSON.stringify({
    iat: now,
    exp: now + API_TOKEN_TTL_MS,
    ctx: hashClientContext(context),
    nonce: randomBytes(8).toString("hex"),
  });

  const iv = randomBytes(AES_GCM_IV_LENGTH);
  const cipher = createCipheriv("aes-256-gcm", getEncryptionKey(), iv);
  const ciphertext = Buffer.concat([
    cipher.update(payload, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return `${iv.toString("base64url")}.${ciphertext.toString("base64url")}.${authTag.toString("base64url")}`;
}

export function verifyApiTokenWithReason(
  token: string,
  context?: ClientContext,
  now = Date.now(),
): TokenVerificationResult {
  const parts = token.split(".");
  if (parts.length !== 3) {
    return { valid: false, reason: "invalid" };
  }

  const [ivB64, ciphertextB64, authTagB64] = parts;
  if (!ivB64 || !ciphertextB64 || !authTagB64) {
    return { valid: false, reason: "invalid" };
  }

  try {
    const iv = Buffer.from(ivB64, "base64url");
    const ciphertext = Buffer.from(ciphertextB64, "base64url");
    const authTag = Buffer.from(authTagB64, "base64url");

    if (
      iv.length !== AES_GCM_IV_LENGTH ||
      authTag.length !== AES_GCM_TAG_LENGTH ||
      ciphertext.length === 0 ||
      iv.toString("base64url") !== ivB64 ||
      ciphertext.toString("base64url") !== ciphertextB64 ||
      authTag.toString("base64url") !== authTagB64
    ) {
      return { valid: false, reason: "invalid" };
    }

    const decipher = createDecipheriv("aes-256-gcm", getEncryptionKey(), iv);
    decipher.setAuthTag(authTag);
    const plaintext = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]).toString("utf8");

    const decoded = JSON.parse(plaintext) as {
      iat?: unknown;
      exp?: unknown;
      ctx?: unknown;
    };

    if (
      typeof decoded.iat !== "number" ||
      typeof decoded.exp !== "number" ||
      typeof decoded.ctx !== "string"
    ) {
      return { valid: false, reason: "invalid" };
    }

    if (!safeEqualText(decoded.ctx, hashClientContext(context))) {
      return { valid: false, reason: "invalid" };
    }

    if (decoded.exp - decoded.iat > API_TOKEN_TTL_MS) {
      return { valid: false, reason: "invalid" };
    }

    if (now < decoded.iat - CLOCK_SKEW_MS) {
      return { valid: false, reason: "invalid" };
    }

    if (now > decoded.exp) {
      return { valid: false, reason: "expired" };
    }

    return { valid: true };
  } catch {
    return { valid: false, reason: "invalid" };
  }
}

export function verifyApiToken(
  token: string,
  context?: ClientContext,
  now = Date.now(),
): boolean {
  return verifyApiTokenWithReason(token, context, now).valid;
}
