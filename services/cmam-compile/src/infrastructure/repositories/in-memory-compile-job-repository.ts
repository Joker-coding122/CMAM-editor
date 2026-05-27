import type { CompileJobRepository } from "../../application/repositories";
import type { CmamCompileJob, CmamCompileJobId, CmamPaperId } from "../../domain/compile-job";

export class InMemoryCompileJobRepository implements CompileJobRepository {
  private readonly jobs = new Map<string, CmamCompileJob>();

  async save(job: CmamCompileJob): Promise<void> {
    this.jobs.set(this.key(job.paperId, job.jobId), job);
  }

  async findById(paperId: CmamPaperId, jobId: CmamCompileJobId): Promise<CmamCompileJob | undefined> {
    return this.jobs.get(this.key(paperId, jobId));
  }

  private key(paperId: CmamPaperId, jobId: CmamCompileJobId): string {
    return `${paperId}:${jobId}`;
  }
}
