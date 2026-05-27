import type { CmamCompileArtifact } from "./compile-artifact";
import type { CmamEngineKind } from "./compile-engine";
import type { CmamCompileLogSummary } from "./compile-log-summary";

export type CmamCompileJobId = string;
export type CmamPaperId = string;
export type CmamTeamId = string;
export type CmamUserId = string;

export type CmamCompileJobStatus =
  | "queued"
  | "running"
  | "success"
  | "failed"
  | "cancelled"
  | "timed_out";

export interface CmamCompileJob {
  readonly jobId: CmamCompileJobId;
  readonly paperId: CmamPaperId;
  readonly teamId: CmamTeamId;
  readonly requestedBy: CmamUserId;
  readonly rootDocumentId: string;
  readonly engine: CmamEngineKind;
  readonly status: CmamCompileJobStatus;
  readonly artifacts: readonly CmamCompileArtifact[];
  readonly requestedAt: Date;
  readonly startedAt?: Date;
  readonly finishedAt?: Date;
  readonly errorSummary?: string;
  readonly logSummary?: CmamCompileLogSummary;
}

export function isCmamCompileJobTerminal(status: CmamCompileJobStatus): boolean {
  return status === "success" || status === "failed" || status === "cancelled" || status === "timed_out";
}
