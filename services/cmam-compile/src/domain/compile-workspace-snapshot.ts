import type { CmamEngineKind } from "./compile-engine";
import type { CmamCompileJobId, CmamPaperId } from "./compile-job";

export interface CmamCompileWorkspaceFile {
  readonly path: string;
  readonly sha256: string;
  readonly sizeBytes: number;
}

export interface CmamCompileWorkspaceSnapshot {
  readonly jobId: CmamCompileJobId;
  readonly paperId: CmamPaperId;
  readonly rootDocumentId: string;
  readonly engine: CmamEngineKind;
  readonly timeoutMs: number;
  readonly workspacePath: string;
  readonly outputPath: string;
  readonly files: readonly CmamCompileWorkspaceFile[];
  readonly createdAt: Date;
}
