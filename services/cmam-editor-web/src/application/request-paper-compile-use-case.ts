import type { CmamCompileGateway } from "../infrastructure/gateways/cmam-compile-gateway";
import type { CmamHookBus } from "../infrastructure/events/cmam-event-bus";
import type { CmamCompileJob } from "../domain/compile-job";
import type { CmamProjectId, CmamTeamId, CmamUserId } from "../domain/paper-project";
import type { PaperProjectRepository } from "../domain/repositories/paper-project-repository";

export interface RequestPaperCompileInput {
  readonly paperId: CmamProjectId;
  readonly teamId: CmamTeamId;
  readonly userId: CmamUserId;
  readonly rootDocumentId?: string;
  readonly engine?: CmamCompileJob["engine"];
}

export class RequestPaperCompileUseCase {
  constructor(
    private readonly projects: PaperProjectRepository,
    private readonly compile: CmamCompileGateway,
    private readonly hooks: CmamHookBus
  ) {}

  async execute(input: RequestPaperCompileInput): Promise<CmamCompileJob> {
    const project = await this.projects.findById(input.paperId, input.teamId);
    if (!project) {
      throw new Error("CMAM_PAPER_NOT_FOUND");
    }

    await this.hooks.emit("compile.before", {
      paperId: input.paperId,
      teamId: input.teamId,
      userId: input.userId,
      source: "p0",
    });

    const job = await this.compile.requestCompile(input);

    await this.hooks.emit("compile.after", {
      paperId: input.paperId,
      teamId: input.teamId,
      userId: input.userId,
      jobId: job.jobId,
      status: job.status,
      source: "p0",
    });

    return job;
  }
}
