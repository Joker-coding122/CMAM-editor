import {
  CMAM_EMBED_PROTOCOL_VERSION,
  type CmamContextAppliedPayload,
  type CmamEmbedEnvelope,
  type CmamEmbedErrorCode,
  type CmamErrorPayload,
  type CmamInitPayload,
  type CmamReadyPayload,
  isKnownCmamEmbedMessageType,
} from "./messages";
import { isAllowedOrigin } from "./origin";

export class CmamEmbedProtocolError extends Error {
  readonly code: CmamEmbedErrorCode;

  constructor(code: CmamEmbedErrorCode, message: string) {
    super(message);
    this.name = "CmamEmbedProtocolError";
    this.code = code;
  }
}

export function isCmamEmbedEnvelope(value: unknown): value is CmamEmbedEnvelope {
  return (
    isRecord(value) &&
    value.version === CMAM_EMBED_PROTOCOL_VERSION &&
    isKnownCmamEmbedMessageType(value.type) &&
    Object.hasOwn(value, "payload")
  );
}

export function parseCmamEmbedEnvelope(raw: unknown): CmamEmbedEnvelope {
  if (!isRecord(raw)) {
    throw invalidMessage("CMAM_EMBED_ENVELOPE_NOT_OBJECT");
  }
  if (raw.version !== CMAM_EMBED_PROTOCOL_VERSION) {
    throw invalidMessage("CMAM_EMBED_UNSUPPORTED_VERSION");
  }
  if (!isKnownCmamEmbedMessageType(raw.type)) {
    throw invalidMessage("CMAM_EMBED_UNKNOWN_MESSAGE_TYPE");
  }
  if (!Object.hasOwn(raw, "payload")) {
    throw invalidMessage("CMAM_EMBED_MISSING_PAYLOAD");
  }

  return {
    version: CMAM_EMBED_PROTOCOL_VERSION,
    type: raw.type,
    payload: raw.payload,
  };
}

export function parseCmamInitPayload(raw: unknown): CmamInitPayload {
  if (!isRecord(raw)) {
    throw invalidMessage("CMAM_INIT_PAYLOAD_NOT_OBJECT");
  }
  if (!isNonEmptyString(raw.userId)) {
    throw invalidMessage("CMAM_INIT_MISSING_USER_ID");
  }
  if (!isNonEmptyString(raw.teamId)) {
    throw invalidMessage("CMAM_INIT_MISSING_TEAM_ID");
  }
  if (!isNonEmptyString(raw.displayName)) {
    throw invalidMessage("CMAM_INIT_MISSING_DISPLAY_NAME");
  }
  if (!isNonEmptyString(raw.token)) {
    throw invalidMessage("CMAM_INIT_MISSING_TOKEN");
  }
  if (raw.source !== "cmamsys" && raw.source !== "standalone") {
    throw invalidMessage("CMAM_INIT_INVALID_SOURCE");
  }
  if (raw.paperId !== undefined && !isNonEmptyString(raw.paperId)) {
    throw invalidMessage("CMAM_INIT_INVALID_PAPER_ID");
  }
  if (raw.templateId !== undefined && !isNonEmptyString(raw.templateId)) {
    throw invalidMessage("CMAM_INIT_INVALID_TEMPLATE_ID");
  }
  if (raw.locale !== undefined && raw.locale !== "zh-CN" && raw.locale !== "en-US") {
    throw invalidMessage("CMAM_INIT_INVALID_LOCALE");
  }

  return {
    userId: raw.userId,
    teamId: raw.teamId,
    displayName: raw.displayName,
    token: raw.token,
    source: raw.source,
    paperId: raw.paperId,
    templateId: raw.templateId,
    locale: raw.locale,
  };
}

export function createCmamInitEnvelope(payload: CmamInitPayload): CmamEmbedEnvelope<CmamInitPayload> {
  return {
    version: CMAM_EMBED_PROTOCOL_VERSION,
    type: "cmam:init",
    payload: parseCmamInitPayload(payload),
  };
}

export function createCmamReadyEnvelope(payload: CmamReadyPayload): CmamEmbedEnvelope<CmamReadyPayload> {
  if (!isRecord(payload)) {
    throw invalidMessage("CMAM_READY_PAYLOAD_NOT_OBJECT");
  }
  if (payload.paperId !== undefined && !isNonEmptyString(payload.paperId)) {
    throw invalidMessage("CMAM_READY_INVALID_PAPER_ID");
  }
  if (payload.editorVersion !== "p0") {
    throw invalidMessage("CMAM_READY_INVALID_EDITOR_VERSION");
  }

  return {
    version: CMAM_EMBED_PROTOCOL_VERSION,
    type: "cmam:ready",
    payload,
  };
}

export function createCmamContextAppliedEnvelope(
  payload: CmamContextAppliedPayload
): CmamEmbedEnvelope<CmamContextAppliedPayload> {
  if (!isRecord(payload)) {
    throw invalidMessage("CMAM_CONTEXT_APPLIED_PAYLOAD_NOT_OBJECT");
  }
  if (!isNonEmptyString(payload.paperId) || !isNonEmptyString(payload.teamId) || !isNonEmptyString(payload.userId)) {
    throw invalidMessage("CMAM_CONTEXT_APPLIED_MISSING_REQUIRED_FIELDS");
  }
  if (payload.rootDocPath !== undefined && !isNonEmptyString(payload.rootDocPath)) {
    throw invalidMessage("CMAM_CONTEXT_APPLIED_INVALID_ROOT_DOC_PATH");
  }

  return {
    version: CMAM_EMBED_PROTOCOL_VERSION,
    type: "cmam:context-applied",
    payload,
  };
}

export function createCmamErrorEnvelope(payload: CmamErrorPayload): CmamEmbedEnvelope<CmamErrorPayload> {
  if (!isRecord(payload)) {
    throw invalidMessage("CMAM_ERROR_PAYLOAD_NOT_OBJECT");
  }
  if (!isKnownErrorCode(payload.code) || !isNonEmptyString(payload.message)) {
    throw invalidMessage("CMAM_ERROR_INVALID_PAYLOAD");
  }
  if (payload.details !== undefined && !isRecord(payload.details)) {
    throw invalidMessage("CMAM_ERROR_INVALID_DETAILS");
  }

  return {
    version: CMAM_EMBED_PROTOCOL_VERSION,
    type: "cmam:error",
    payload,
  };
}

export function assertAllowedOrigin(origin: string, allowlist: readonly string[]): void {
  if (!isAllowedOrigin(origin, allowlist)) {
    throw new CmamEmbedProtocolError("ORIGIN_NOT_ALLOWED", "CMAM_EMBED_ORIGIN_NOT_ALLOWED");
  }
}

function invalidMessage(message: string): CmamEmbedProtocolError {
  return new CmamEmbedProtocolError("INVALID_MESSAGE", message);
}

function isKnownErrorCode(value: unknown): value is CmamEmbedErrorCode {
  return (
    value === "ORIGIN_NOT_ALLOWED" ||
    value === "INVALID_MESSAGE" ||
    value === "INVALID_TOKEN" ||
    value === "TOKEN_EXPIRED" ||
    value === "CONTEXT_FAILED"
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}
