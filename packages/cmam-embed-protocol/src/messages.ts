export const CMAM_EMBED_PROTOCOL_VERSION = 1 as const;
export const CMAM_EDITOR_VERSION = "p0" as const;

export type CmamEmbedMessageType =
  | "cmam:init"
  | "cmam:ready"
  | "cmam:context-applied"
  | "cmam:error"
  | "cmam:mmp"
  | "cmam:request-assets"
  | "cmam:assets"
  | "cmam:ai-request"
  | "cmam:ai-result"
  | "cmam:outline";

export const CMAM_EMBED_MESSAGE_TYPES = [
  "cmam:init",
  "cmam:ready",
  "cmam:context-applied",
  "cmam:error",
  "cmam:mmp",
  "cmam:request-assets",
  "cmam:assets",
  "cmam:ai-request",
  "cmam:ai-result",
  "cmam:outline",
] as const satisfies readonly CmamEmbedMessageType[];

export interface CmamEmbedEnvelope<TPayload = unknown> {
  readonly version: typeof CMAM_EMBED_PROTOCOL_VERSION;
  readonly type: CmamEmbedMessageType;
  readonly payload: TPayload;
}

export interface CmamInitPayload {
  readonly userId: string;
  readonly teamId: string;
  readonly displayName: string;
  readonly token: string;
  readonly source: "cmamsys" | "standalone";
  readonly paperId?: string;
  readonly templateId?: string;
  readonly locale?: "zh-CN" | "en-US";
}

export interface CmamReadyPayload {
  readonly paperId?: string;
  readonly editorVersion: typeof CMAM_EDITOR_VERSION;
}

export interface CmamContextAppliedPayload {
  readonly paperId: string;
  readonly teamId: string;
  readonly userId: string;
  readonly rootDocPath?: string;
}

export type CmamEmbedErrorCode =
  | "ORIGIN_NOT_ALLOWED"
  | "INVALID_MESSAGE"
  | "INVALID_TOKEN"
  | "TOKEN_EXPIRED"
  | "CONTEXT_FAILED";

export interface CmamErrorPayload {
  readonly code: CmamEmbedErrorCode;
  readonly message: string;
  readonly details?: Record<string, unknown>;
}

export interface CmamMmpPayload {
  readonly paperId: string;
  readonly teamId: string;
  readonly userId?: string;
  readonly jobId?: string;
  readonly status?: string;
  readonly action: string;
  readonly hook?: string;
  readonly metadata?: Record<string, unknown>;
}

export interface CmamRequestAssetsPayload {
  readonly paperId: string;
  readonly teamId: string;
  readonly userId?: string;
  readonly metadata?: Record<string, unknown>;
}

export interface CmamAssetPayload {
  readonly assetId: string;
  readonly title: string;
  readonly mediaType?: string;
  readonly uri?: string;
  readonly metadata?: Record<string, unknown>;
}

export interface CmamAssetsPayload {
  readonly paperId: string;
  readonly teamId: string;
  readonly assets: readonly CmamAssetPayload[];
  readonly metadata?: Record<string, unknown>;
}

export interface CmamAiRequestPayload {
  readonly requestId: string;
  readonly paperId: string;
  readonly teamId: string;
  readonly userId?: string;
  readonly prompt: string;
  readonly metadata?: Record<string, unknown>;
}

export interface CmamAiResultPayload {
  readonly requestId: string;
  readonly status: "success" | "error";
  readonly content?: string;
  readonly error?: string;
  readonly metadata?: Record<string, unknown>;
}

export interface CmamOutlinePayload {
  readonly paperId: string;
  readonly teamId: string;
  readonly sections: readonly CmamOutlineSection[];
  readonly metadata?: Record<string, unknown>;
}

export interface CmamOutlineSection {
  readonly id: string;
  readonly title: string;
  readonly level: number;
  readonly path?: string;
}

export function isKnownCmamEmbedMessageType(value: unknown): value is CmamEmbedMessageType {
  return typeof value === "string" && (CMAM_EMBED_MESSAGE_TYPES as readonly string[]).includes(value);
}
