import type { CmamCompileArtifact } from "../domain/compile-job";

export interface DownloadPaperArtifactInput {
  readonly paperId: string;
  readonly teamId: string;
  readonly jobId: string;
  readonly artifactName: string;
}

export class DownloadPaperArtifactUseCase {
  async execute(_input: DownloadPaperArtifactInput): Promise<CmamCompileArtifact> {
    throw new Error("CMAM_NOT_IMPLEMENTED_DOWNLOAD_PAPER_ARTIFACT");
  }
}
