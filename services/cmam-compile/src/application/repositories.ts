import type { CmamCompileArtifact, CmamCompileArtifactBytes } from "../domain/compile-artifact";
import type { CmamCompileJob, CmamCompileJobId, CmamPaperId } from "../domain/compile-job";
import type { CmamCompileRequest } from "../domain/compile-request";
import type { CmamCompileWorkspaceSnapshot } from "../domain/compile-workspace-snapshot";

export interface CompileJobRepository {
  save(job: CmamCompileJob): Promise<void>;
  findById(paperId: CmamPaperId, jobId: CmamCompileJobId): Promise<CmamCompileJob | undefined>;
}

export interface CompileWorkspaceRepository {
  prepare(request: CmamCompileRequest, jobId: CmamCompileJobId): Promise<CmamCompileWorkspaceSnapshot>;
}

export interface CompileArtifactRepository {
  capture(input: {
    readonly job: CmamCompileJob;
    readonly snapshot: CmamCompileWorkspaceSnapshot;
    readonly artifactPaths: readonly string[];
  }): Promise<readonly CmamCompileArtifact[]>;
  read(input: {
    readonly paperId: CmamPaperId;
    readonly jobId: CmamCompileJobId;
    readonly artifactName: string;
  }): Promise<CmamCompileArtifactBytes | undefined>;
}
