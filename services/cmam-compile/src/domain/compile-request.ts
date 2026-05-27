import type { CmamEngineKind } from "./compile-engine";
import type { CmamPaperId, CmamTeamId, CmamUserId } from "./compile-job";

export interface CmamCompileInputFile {
  readonly path: string;
  readonly content: string;
  readonly contentSha256?: string;
}

export interface CmamCompileRequest {
  readonly paperId: CmamPaperId;
  readonly teamId: CmamTeamId;
  readonly requestedBy: CmamUserId;
  readonly rootDocumentId: string;
  readonly engine: CmamEngineKind;
  readonly timeoutMs: number;
  readonly files: readonly CmamCompileInputFile[];
  readonly idempotencyKey?: string;
}
