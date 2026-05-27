import { describe, expect, it } from "vitest";
import {
  CMAM_DEV_TOKEN_DEFAULT_TTL_MS,
  CmamEmbedProtocolError,
  CmamEmbedTokenError,
  assertAllowedOrigin,
  buildCmamDevToken,
  createCmamContextAppliedEnvelope,
  createCmamErrorEnvelope,
  createCmamInitEnvelope,
  createCmamReadyEnvelope,
  decodeCmamDevToken,
  encodeCmamDevToken,
  isAllowedOrigin,
  isKnownCmamEmbedMessageType,
  parseAllowedOrigins,
  parseCmamEmbedEnvelope,
  parseCmamInitPayload,
} from "./index";

describe("cmam dev token", () => {
  it("round-trips encoded claims", () => {
    const claims = {
      userId: "cmam-user-1",
      teamId: "cmam-team-1",
      displayName: "CMAM Dev User",
      iat: Date.now(),
      exp: Date.now() + 60_000,
    };

    expect(decodeCmamDevToken(encodeCmamDevToken(claims))).toEqual(claims);
  });

  it("builds a token with the default 8 hour ttl", () => {
    const now = Date.now();
    const claims = decodeCmamDevToken(buildCmamDevToken("cmam-user-1", "cmam-team-1", "CMAM Dev User", now));

    expect(claims).toMatchObject({
      userId: "cmam-user-1",
      teamId: "cmam-team-1",
      displayName: "CMAM Dev User",
      iat: now,
      exp: now + CMAM_DEV_TOKEN_DEFAULT_TTL_MS,
    });
  });

  it("rejects expired tokens", () => {
    const token = encodeCmamDevToken({
      userId: "cmam-user-1",
      teamId: "cmam-team-1",
      displayName: "CMAM Dev User",
      iat: 1,
      exp: 2,
    });

    expect(() => decodeCmamDevToken(token)).toThrow(CmamEmbedTokenError);
    expect(() => decodeCmamDevToken(token)).toThrow("CMAM_DEV_TOKEN_EXPIRED");
  });

  it("rejects invalid json", () => {
    expect(() => decodeCmamDevToken("not-json")).toThrow(CmamEmbedTokenError);
  });

  it("rejects non-object json", () => {
    expect(() => decodeCmamDevToken(encodeRawToken("null"))).toThrow("CMAM_INVALID_DEV_TOKEN_CLAIMS");
  });

  it("rejects missing fields", () => {
    expect(() => decodeCmamDevToken(encodeRawToken(JSON.stringify({ userId: "cmam-user-1" })))).toThrow(
      "CMAM_INVALID_DEV_TOKEN_CLAIMS"
    );
  });
});

describe("origin allowlist", () => {
  it("parses comma-separated origins with trim and empty values removed", () => {
    expect(parseAllowedOrigins(" http://localhost:3000, ,https://cmam.example ")).toEqual([
      "http://localhost:3000",
      "https://cmam.example",
    ]);
  });

  it("returns an empty list for undefined input", () => {
    expect(parseAllowedOrigins(undefined)).toEqual([]);
  });

  it("allows exact matches", () => {
    expect(isAllowedOrigin("https://cmam.example", ["https://cmam.example"])).toBe(true);
  });

  it("allows dev localhost wildcard ports", () => {
    expect(isAllowedOrigin("http://localhost:5173", ["http://localhost:*"])).toBe(true);
  });

  it("rejects non-localhost wildcard matches", () => {
    expect(isAllowedOrigin("http://127.0.0.1:5173", ["http://localhost:*"])).toBe(false);
  });

  it("rejects localhost wildcard with the wrong protocol", () => {
    expect(isAllowedOrigin("https://localhost:5173", ["http://localhost:*"])).toBe(false);
  });

  it("throws ORIGIN_NOT_ALLOWED for rejected origins", () => {
    expect(() => assertAllowedOrigin("https://evil.example", ["https://cmam.example"])).toThrow(
      CmamEmbedProtocolError
    );
    try {
      assertAllowedOrigin("https://evil.example", ["https://cmam.example"]);
    } catch (error) {
      expect(error).toMatchObject({ code: "ORIGIN_NOT_ALLOWED" });
    }
  });
});

describe("init payload parsing", () => {
  it("parses a valid init payload", () => {
    const payload = {
      userId: "cmam-user-1",
      teamId: "cmam-team-1",
      displayName: "CMAM Dev User",
      token: "cmam-token",
      source: "cmamsys",
      paperId: "cmam-paper-1",
      templateId: "cmam-template-cumcm",
      locale: "zh-CN",
    } as const;

    expect(parseCmamInitPayload(payload)).toEqual(payload);
  });

  it("rejects missing userId", () => {
    expect(() =>
      parseCmamInitPayload({
        teamId: "cmam-team-1",
        displayName: "CMAM Dev User",
        token: "cmam-token",
        source: "cmamsys",
      })
    ).toThrow("CMAM_INIT_MISSING_USER_ID");
  });

  it("rejects invalid source", () => {
    expect(() =>
      parseCmamInitPayload({
        userId: "cmam-user-1",
        teamId: "cmam-team-1",
        displayName: "CMAM Dev User",
        token: "cmam-token",
        source: "unknown",
      })
    ).toThrow("CMAM_INIT_INVALID_SOURCE");
  });

  it("rejects invalid locale", () => {
    expect(() =>
      parseCmamInitPayload({
        userId: "cmam-user-1",
        teamId: "cmam-team-1",
        displayName: "CMAM Dev User",
        token: "cmam-token",
        source: "standalone",
        locale: "fr-FR",
      })
    ).toThrow("CMAM_INIT_INVALID_LOCALE");
  });
});

describe("envelope parsing and factories", () => {
  const initPayload = {
    userId: "cmam-user-1",
    teamId: "cmam-team-1",
    displayName: "CMAM Dev User",
    token: "cmam-token",
    source: "cmamsys",
  } as const;

  it("rejects unsupported envelope versions", () => {
    expect(() => parseCmamEmbedEnvelope({ version: 2, type: "cmam:init", payload: initPayload })).toThrow(
      "CMAM_EMBED_UNSUPPORTED_VERSION"
    );
  });

  it("rejects unknown message types", () => {
    expect(() => parseCmamEmbedEnvelope({ version: 1, type: "cmam:unknown", payload: {} })).toThrow(
      "CMAM_EMBED_UNKNOWN_MESSAGE_TYPE"
    );
  });

  it("rejects missing payload", () => {
    expect(() => parseCmamEmbedEnvelope({ version: 1, type: "cmam:ready" })).toThrow("CMAM_EMBED_MISSING_PAYLOAD");
  });

  it("parses init factory output", () => {
    const envelope = createCmamInitEnvelope(initPayload);

    expect(parseCmamEmbedEnvelope(envelope)).toEqual(envelope);
  });

  it("parses ready factory output", () => {
    const envelope = createCmamReadyEnvelope({ paperId: "cmam-paper-1", editorVersion: "p0" });

    expect(parseCmamEmbedEnvelope(envelope)).toEqual(envelope);
  });

  it("parses context-applied factory output", () => {
    const envelope = createCmamContextAppliedEnvelope({
      paperId: "cmam-paper-1",
      teamId: "cmam-team-1",
      userId: "cmam-user-1",
      rootDocPath: "main.tex",
    });

    expect(parseCmamEmbedEnvelope(envelope)).toEqual(envelope);
  });

  it("parses error factory output", () => {
    const envelope = createCmamErrorEnvelope({
      code: "CONTEXT_FAILED",
      message: "Context failed",
      details: { paperId: "cmam-paper-1" },
    });

    expect(parseCmamEmbedEnvelope(envelope)).toEqual(envelope);
  });

  it("recognizes reserved 6.3 message types", () => {
    expect(isKnownCmamEmbedMessageType("cmam:mmp")).toBe(true);
    expect(isKnownCmamEmbedMessageType("cmam:request-assets")).toBe(true);
    expect(isKnownCmamEmbedMessageType("cmam:assets")).toBe(true);
    expect(isKnownCmamEmbedMessageType("cmam:ai-request")).toBe(true);
    expect(isKnownCmamEmbedMessageType("cmam:ai-result")).toBe(true);
    expect(isKnownCmamEmbedMessageType("cmam:outline")).toBe(true);
  });

  it("loosely parses reserved 6.3 message envelopes", () => {
    const envelope = {
      version: 1,
      type: "cmam:mmp",
      payload: {
        paperId: "cmam-paper-1",
        teamId: "cmam-team-1",
        action: "compile.after",
      },
    } as const;

    expect(parseCmamEmbedEnvelope(envelope)).toEqual(envelope);
  });
});

function encodeRawToken(json: string): string {
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
