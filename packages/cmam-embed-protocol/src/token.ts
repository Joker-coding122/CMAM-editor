import type { CmamEmbedErrorCode } from "./messages";

export const CMAM_DEV_TOKEN_DEFAULT_TTL_MS = 8 * 60 * 60 * 1000;

export interface CmamDevTokenClaims {
  readonly userId: string;
  readonly teamId: string;
  readonly displayName: string;
  readonly iat: number;
  readonly exp: number;
}

export class CmamEmbedTokenError extends Error {
  readonly code: Extract<CmamEmbedErrorCode, "INVALID_TOKEN" | "TOKEN_EXPIRED">;

  constructor(code: Extract<CmamEmbedErrorCode, "INVALID_TOKEN" | "TOKEN_EXPIRED">, message: string) {
    super(message);
    this.name = "CmamEmbedTokenError";
    this.code = code;
  }
}

export function buildCmamDevToken(
  userId: string,
  teamId: string,
  displayName: string,
  now = Date.now(),
  ttlMs = CMAM_DEV_TOKEN_DEFAULT_TTL_MS
): string {
  return encodeCmamDevToken({
    userId,
    teamId,
    displayName,
    iat: now,
    exp: now + ttlMs,
  });
}

export function encodeCmamDevToken(claims: CmamDevTokenClaims): string {
  assertCmamDevTokenClaims(claims);
  // P0 dev token is unsigned base64url(JSON); Prompt 8 replaces this with JWT/SSO.
  return encodeBase64Url(JSON.stringify(claims));
}

export function decodeCmamDevToken(token: string): CmamDevTokenClaims {
  if (typeof token !== "string" || token.length === 0) {
    throw new CmamEmbedTokenError("INVALID_TOKEN", "CMAM_INVALID_DEV_TOKEN");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(decodeBase64Url(token));
  } catch {
    throw new CmamEmbedTokenError("INVALID_TOKEN", "CMAM_INVALID_DEV_TOKEN_JSON");
  }

  assertCmamDevTokenClaims(parsed);

  if (parsed.exp <= Date.now()) {
    throw new CmamEmbedTokenError("TOKEN_EXPIRED", "CMAM_DEV_TOKEN_EXPIRED");
  }

  return parsed;
}

function assertCmamDevTokenClaims(value: unknown): asserts value is CmamDevTokenClaims {
  if (!isRecord(value)) {
    throw new CmamEmbedTokenError("INVALID_TOKEN", "CMAM_INVALID_DEV_TOKEN_CLAIMS");
  }

  if (
    !isNonEmptyString(value.userId) ||
    !isNonEmptyString(value.teamId) ||
    !isNonEmptyString(value.displayName) ||
    !isFiniteNumber(value.iat) ||
    !isFiniteNumber(value.exp)
  ) {
    throw new CmamEmbedTokenError("INVALID_TOKEN", "CMAM_INVALID_DEV_TOKEN_CLAIMS");
  }
}

function encodeBase64Url(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoaCompat(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function decodeBase64Url(value: string): string {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), "=");
  const binary = atobCompat(padded);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return new TextDecoder().decode(bytes);
}

function btoaCompat(value: string): string {
  const codec = globalThis as { btoa?: (input: string) => string; Buffer?: BufferConstructorLike };
  if (codec.btoa) {
    return codec.btoa(value);
  }
  if (codec.Buffer) {
    return codec.Buffer.from(value, "binary").toString("base64");
  }
  throw new CmamEmbedTokenError("INVALID_TOKEN", "CMAM_BASE64_CODEC_UNAVAILABLE");
}

function atobCompat(value: string): string {
  const codec = globalThis as { atob?: (input: string) => string; Buffer?: BufferConstructorLike };
  if (codec.atob) {
    return codec.atob(value);
  }
  if (codec.Buffer) {
    return codec.Buffer.from(value, "base64").toString("binary");
  }
  throw new CmamEmbedTokenError("INVALID_TOKEN", "CMAM_BASE64_CODEC_UNAVAILABLE");
}

interface BufferConstructorLike {
  from(value: string, encoding: "binary" | "base64"): { toString(encoding: "base64" | "binary"): string };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}
