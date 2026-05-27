import type { CmamCompileJob, CmamCompileJobId, CmamPaperId } from "../domain/compile-job";
import type { CompileJobRepository } from "./repositories";

export class GetCompileJobUseCase {
  constructor(private readonly jobs: CompileJobRepository) {}

  async execute(input: {
    readonly paperId: CmamPaperId;
    readonly jobId: CmamCompileJobId;
  }): Promise<CmamCompileJob> {
    const job = await this.jobs.findById(input.paperId, input.jobId);
    if (!job) {
      throw new Error("CMAM_COMPILE_JOB_NOT_FOUND");
    }
    return job;
  }
}
