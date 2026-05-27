import type { CmamCompileGateway } from "../infrastructure/gateways/cmam-compile-gateway";
import type { CmamCompileJob } from "../domain/compile-job";
import type { PaperProjectRepository } from "../domain/repositories/paper-project-repository";

export interface GetPaperCompileJobInput {
  readonly paperId: string;
  readonly teamId: string;
  readonly jobId: string;
}

export class GetPaperCompileJobUseCase {
  constructor(
    private readonly projects: PaperProjectRepository,
    private readonly compile: CmamCompileGateway
  ) {}

  async execute(input: GetPaperCompileJobInput): Promise<CmamCompileJob> {
    const project = await this.projects.findById(input.paperId, input.teamId);
    if (!project) {
      throw new Error("CMAM_PAPER_NOT_FOUND");
    }
    return this.compile.getCompileJob(input);
  }
}
