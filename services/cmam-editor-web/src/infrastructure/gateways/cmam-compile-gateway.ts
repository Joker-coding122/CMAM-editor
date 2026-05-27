import type { CmamCompileJob } from "../../domain/compile-job";
import type { CmamProjectId, CmamTeamId, CmamUserId } from "../../domain/paper-project";

export interface CmamCompileRequest {
  readonly paperId: CmamProjectId;
  readonly teamId: CmamTeamId;
  readonly userId: CmamUserId;
  readonly rootDocumentId?: string;
  readonly engine?: CmamCompileJob["engine"];
}

export interface CmamCompileArtifactDownload {
  readonly artifactName: string;
  readonly mediaType: string;
  readonly bytes: Uint8Array;
}

export interface CmamCompileGateway {
  requestCompile(input: CmamCompileRequest): Promise<CmamCompileJob>;
  getCompileJob(input: {
    readonly paperId: CmamProjectId;
    readonly teamId: CmamTeamId;
    readonly jobId: string;
  }): Promise<CmamCompileJob>;
  downloadArtifact(input: {
    readonly paperId: CmamProjectId;
    readonly teamId: CmamTeamId;
    readonly jobId: string;
    readonly artifactName: string;
  }): Promise<CmamCompileArtifactDownload>;
}
