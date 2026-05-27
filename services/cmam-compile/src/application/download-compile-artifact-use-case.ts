import type { CmamCompileArtifactBytes } from "../domain/compile-artifact";
import type { CmamCompileJobId, CmamPaperId } from "../domain/compile-job";
import type { CompileArtifactRepository, CompileJobRepository } from "./repositories";

export class DownloadCompileArtifactUseCase {
  constructor(
    private readonly jobs: CompileJobRepository,
    private readonly artifacts: CompileArtifactRepository
  ) {}

  async execute(input: {
    readonly paperId: CmamPaperId;
    readonly jobId: CmamCompileJobId;
    readonly artifactName: string;
  }): Promise<CmamCompileArtifactBytes> {
    const job = await this.jobs.findById(input.paperId, input.jobId);
    if (!job) {
      throw new Error("CMAM_COMPILE_JOB_NOT_FOUND");
    }

    const artifact = await this.artifacts.read(input);
    if (!artifact) {
      throw new Error("CMAM_COMPILE_ARTIFACT_NOT_FOUND");
    }
    return artifact;
  }
}
