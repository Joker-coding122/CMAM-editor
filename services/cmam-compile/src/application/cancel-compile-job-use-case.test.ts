import { describe, expect, it } from "vitest";
import { CancelCompileJobUseCase } from "./cancel-compile-job-use-case";
import { InMemoryCompileJobRepository } from "../infrastructure/repositories/in-memory-compile-job-repository";
import type {
  CmamCompileBackendContext,
  CmamCompileBackendInput,
  CmamCompileBackendResult,
  CompileBackend,
} from "../infrastructure/backends/compile-backend";
import type { CmamCompileJob, CmamCompileJobStatus } from "../domain/compile-job";

class CancelTrackingBackend implements CompileBackend {
  readonly kind = "CompileBackend" as const;
  readonly name = "cmam-compile-cancel-tracking";
  readonly cancelledJobIds: string[] = [];

  describeCompileBackend() {
    return {
      backend: "noop" as const,
      ownerService: "cmam-compile" as const,
      p0Status: "placeholder" as const,
      notes: "Test cancel tracking backend.",
    };
  }

  async run(
    _input: CmamCompileBackendInput,
    _context: CmamCompileBackendContext
  ): Promise<CmamCompileBackendResult> {
    throw new Error("CMAM_TEST_BACKEND_RUN_NOT_USED");
  }

  async cancel(jobId: string): Promise<void> {
    this.cancelledJobIds.push(jobId);
  }
}

function createJob(status: CmamCompileJobStatus): CmamCompileJob {
  return {
    jobId: "cmam-compile-job-test",
    paperId: "cmam-paper-test",
    teamId: "cmam-team-test",
    requestedBy: "cmam-user-test",
    rootDocumentId: "main.tex",
    engine: "pdflatex",
    status,
    artifacts: [],
    requestedAt: new Date("2026-05-27T00:00:00.000Z"),
    startedAt: status === "running" ? new Date("2026-05-27T00:00:01.000Z") : undefined,
    finishedAt: status === "success" ? new Date("2026-05-27T00:00:02.000Z") : undefined,
  };
}

describe("CancelCompileJobUseCase", () => {
  it("marks a running job as cancelled after backend acknowledgement", async () => {
    const jobs = new InMemoryCompileJobRepository();
    const backend = new CancelTrackingBackend();
    await jobs.save(createJob("running"));

    const useCase = new CancelCompileJobUseCase(jobs, backend);
    const job = await useCase.execute({
      paperId: "cmam-paper-test",
      jobId: "cmam-compile-job-test",
    });

    expect(backend.cancelledJobIds).toEqual(["cmam-compile-job-test"]);
    expect(job.status).toBe("cancelled");
    expect(job.errorSummary).toBe("CMAM_COMPILE_CANCELLED");
    expect(job.finishedAt).toBeInstanceOf(Date);
    await expect(
      jobs.findById("cmam-paper-test", "cmam-compile-job-test")
    ).resolves.toMatchObject({ status: "cancelled" });
  });

  it("returns a terminal job without calling backend cancel", async () => {
    const jobs = new InMemoryCompileJobRepository();
    const backend = new CancelTrackingBackend();
    await jobs.save(createJob("success"));

    const useCase = new CancelCompileJobUseCase(jobs, backend);
    const job = await useCase.execute({
      paperId: "cmam-paper-test",
      jobId: "cmam-compile-job-test",
    });

    expect(job.status).toBe("success");
    expect(backend.cancelledJobIds).toEqual([]);
  });
});
