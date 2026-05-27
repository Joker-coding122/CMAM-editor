import {
  createCmamContextAppliedEnvelope,
  createCmamErrorEnvelope,
  createCmamReadyEnvelope,
  parseCmamEmbedEnvelope,
  parseCmamInitPayload,
  isAllowedOrigin,
  type CmamEmbedErrorCode,
  type CmamInitPayload,
} from "@cmam-editor/cmam-embed-protocol";
import { createCmamApiClient, type CmamEditorSession } from "./cmam-api-client";

export interface CmamEmbedAppliedContext {
  readonly payload: CmamInitPayload;
  readonly token: string;
  readonly session: CmamEditorSession;
}

export interface StartCmamEmbedHostOptions {
  readonly apiUrl: string;
  readonly allowedOrigins: readonly string[];
  readonly onContextApplied: (context: CmamEmbedAppliedContext) => void;
  readonly onError?: (error: Error) => void;
  readonly windowRef?: Pick<Window, "addEventListener" | "removeEventListener">;
}

export function startCmamEmbedHost(options: StartCmamEmbedHostOptions): () => void {
  const windowRef = options.windowRef ?? window;

  const handleMessage = (event: MessageEvent) => {
    void applyCmamEmbedMessage(options, event);
  };

  windowRef.addEventListener("message", handleMessage as EventListener);
  return () => windowRef.removeEventListener("message", handleMessage as EventListener);
}

export async function applyCmamEmbedMessage(
  options: Omit<StartCmamEmbedHostOptions, "windowRef">,
  event: Pick<MessageEvent, "origin" | "data" | "source">
): Promise<void> {
  const reply = (type: "ready" | "context" | "error", payload: unknown) => {
    const envelope =
      type === "ready"
        ? createCmamReadyEnvelope(payload as Parameters<typeof createCmamReadyEnvelope>[0])
        : type === "context"
          ? createCmamContextAppliedEnvelope(payload as Parameters<typeof createCmamContextAppliedEnvelope>[0])
          : createCmamErrorEnvelope(payload as Parameters<typeof createCmamErrorEnvelope>[0]);
    postToSource(event.source, envelope, event.origin);
  };

  try {
    if (!isAllowedOrigin(event.origin, options.allowedOrigins)) {
      throw new CmamEmbedHostError("ORIGIN_NOT_ALLOWED", "CMAM_EMBED_ORIGIN_NOT_ALLOWED");
    }

    const envelope = parseCmamEmbedEnvelope(event.data);
    if (envelope.type !== "cmam:init") {
      return;
    }

    const payload = parseCmamInitPayload(envelope.payload);
    const api = createCmamApiClient({ baseUrl: options.apiUrl, token: payload.token });
    const paperId =
      payload.paperId ??
      (
        await api.createPaper({
          title: defaultPaperTitle(payload),
          templateId: payload.templateId,
        })
      ).project.paperId;
    const { session } = await api.openWorkspace(paperId);
    const rootDocPath = findRootDocPath(session);

    reply("ready", {
      paperId: session.project.paperId,
      editorVersion: "p0",
    });
    reply("context", {
      paperId: session.project.paperId,
      teamId: payload.teamId,
      userId: payload.userId,
      rootDocPath,
    });

    options.onContextApplied({
      payload,
      token: payload.token,
      session,
    });
  } catch (error) {
    const normalized = normalizeEmbedError(error);
    reply("error", {
      code: normalized.code,
      message: normalized.message,
    });
    options.onError?.(normalized);
  }
}

class CmamEmbedHostError extends Error {
  readonly code: CmamEmbedErrorCode;

  constructor(code: CmamEmbedErrorCode, message: string) {
    super(message);
    this.name = "CmamEmbedHostError";
    this.code = code;
  }
}

function normalizeEmbedError(error: unknown): CmamEmbedHostError {
  if (error instanceof CmamEmbedHostError) {
    return error;
  }
  if (error instanceof Error && "code" in error && typeof error.code === "string") {
    if (isKnownEmbedErrorCode(error.code)) {
      return new CmamEmbedHostError(error.code, error.message);
    }
    return new CmamEmbedHostError("CONTEXT_FAILED", `${error.code}: ${error.message}`);
  }
  if (error instanceof Error) {
    return new CmamEmbedHostError("CONTEXT_FAILED", error.message);
  }
  return new CmamEmbedHostError("CONTEXT_FAILED", "CMAM_EMBED_CONTEXT_FAILED");
}

function isKnownEmbedErrorCode(value: string): value is CmamEmbedErrorCode {
  return (
    value === "ORIGIN_NOT_ALLOWED" ||
    value === "INVALID_MESSAGE" ||
    value === "INVALID_TOKEN" ||
    value === "TOKEN_EXPIRED" ||
    value === "CONTEXT_FAILED"
  );
}

function defaultPaperTitle(payload: CmamInitPayload): string {
  return payload.templateId ? `CMAM Paper - ${payload.templateId}` : "CMAM Paper";
}

function findRootDocPath(session: CmamEditorSession): string | undefined {
  const root = session.tree.root;
  const visit = (node: typeof root): string | undefined => {
    if (node.kind === "document") {
      return node.document.isRoot ? node.document.path : undefined;
    }
    if (node.kind === "folder") {
      for (const child of node.children) {
        const found = visit(child);
        if (found) {
          return found;
        }
      }
    }
    return undefined;
  };
  return visit(root);
}

function postToSource(source: MessageEventSource | null, message: unknown, targetOrigin: string): void {
  if (!source || !("postMessage" in source)) {
    return;
  }
  (source as { postMessage: (message: unknown, targetOrigin: string) => void }).postMessage(message, targetOrigin);
}
