import type { CmamCompileJob, CmamCompileJobId, CmamPaperId } from "../domain/compile-job";
import { isCmamCompileJobTerminal } from "../domain/compile-job";
import type { CompileBackend } from "../infrastructure/backends/compile-backend";
import type { CompileJobRepository } from "./repositories";

export class CancelCompileJobUseCase {
  constructor(
    private readonly jobs: CompileJobRepository,
    private readonly backend: CompileBackend
  ) {}

  async execute(input: {
    readonly paperId: CmamPaperId;
    readonly jobId: CmamCompileJobId;
  }): Promise<CmamCompileJob> {
    const job = await this.jobs.findById(input.paperId, input.jobId);
    if (!job) {
      throw new Error("CMAM_COMPILE_JOB_NOT_FOUND");
    }
    if (isCmamCompileJobTerminal(job.status)) {
      return job;
    }

    await this.backend.cancel(input.jobId);
    const cancelledJob: CmamCompileJob = {
      ...job,
      status: "cancelled",
      finishedAt: new Date(),
      errorSummary: "CMAM_COMPILE_CANCELLED",
    };
    await this.jobs.save(cancelledJob);
    return cancelledJob;
  }
}
