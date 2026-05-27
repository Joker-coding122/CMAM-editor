import type { CmamCompileGateway, CmamCompileRequest } from "./cmam-compile-gateway";
import type { CmamCompileJob } from "../../domain/compile-job";

export class StubCmamCompileGateway implements CmamCompileGateway {
  private readonly jobs = new Map<string, CmamCompileJob>();

  async requestCompile(input: CmamCompileRequest): Promise<CmamCompileJob> {
    const requestedAt = new Date();
    const job = {
      jobId: `cmam-compile-${input.paperId}-${requestedAt.getTime()}`,
      paperId: input.paperId,
      teamId: input.teamId,
      requestedBy: input.userId,
      rootDocumentId: input.rootDocumentId ?? "main.tex",
      engine: input.engine ?? "pdflatex",
      status: "success",
      requestedAt,
      finishedAt: requestedAt,
      artifacts: [
        {
          artifactName: "output.pdf",
          mediaType: "application/pdf",
          downloadPath: `/api/cmam/papers/${input.paperId}/compile-jobs/stub/artifacts/output.pdf`,
        },
      ],
    };
    this.jobs.set(job.jobId, job);
    return job;
  }

  async getCompileJob(input: { readonly jobId: string }): Promise<CmamCompileJob> {
    const job = this.jobs.get(input.jobId);
    if (!job) {
      throw new Error("CMAM_COMPILE_JOB_NOT_FOUND");
    }
    return job;
  }

  async downloadArtifact(): Promise<never> {
    throw new Error("CMAM_COMPILE_ARTIFACT_NOT_FOUND");
  }
}
