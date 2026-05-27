import type { CmamProjectId, CmamTeamId, CmamUserId } from "./paper-project";

export type CmamCompileJobId = string;

export type CmamCompileStatus = "queued" | "running" | "success" | "failed" | "cancelled" | "timed_out";

export type CmamCompileEngine = "pdflatex" | "xelatex" | "tectonic";

export interface CmamCompileLogSummary {
  readonly message: string;
  readonly warnings: readonly string[];
  readonly errors: readonly string[];
  readonly logArtifactName?: string;
}

export interface CmamCompileArtifact {
  readonly artifactName: string;
  readonly mediaType: string;
  readonly downloadPath: string;
  readonly sizeBytes?: number;
  readonly sha256?: string;
}

export interface CmamCompileJob {
  readonly jobId: CmamCompileJobId;
  readonly paperId: CmamProjectId;
  readonly teamId: CmamTeamId;
  readonly requestedBy: CmamUserId;
  readonly rootDocumentId: string;
  readonly engine?: CmamCompileEngine;
  readonly status: CmamCompileStatus;
  readonly artifacts: readonly CmamCompileArtifact[];
  readonly requestedAt: Date;
  readonly startedAt?: Date;
  readonly finishedAt?: Date;
  readonly errorSummary?: string;
  readonly logSummary?: CmamCompileLogSummary;
}
