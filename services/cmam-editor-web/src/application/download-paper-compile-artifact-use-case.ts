import type { CmamCompileArtifactDownload, CmamCompileGateway } from "../infrastructure/gateways/cmam-compile-gateway";
import type { PaperProjectRepository } from "../domain/repositories/paper-project-repository";

export interface DownloadPaperCompileArtifactInput {
  readonly paperId: string;
  readonly teamId: string;
  readonly jobId: string;
  readonly artifactName: string;
}

export class DownloadPaperCompileArtifactUseCase {
  constructor(
    private readonly projects: PaperProjectRepository,
    private readonly compile: CmamCompileGateway
  ) {}

  async execute(input: DownloadPaperCompileArtifactInput): Promise<CmamCompileArtifactDownload> {
    const project = await this.projects.findById(input.paperId, input.teamId);
    if (!project) {
      throw new Error("CMAM_PAPER_NOT_FOUND");
    }
    return this.compile.downloadArtifact(input);
  }
}
