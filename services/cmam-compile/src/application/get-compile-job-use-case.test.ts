import { describe, expect, it } from "vitest";
import { GetCompileJobUseCase } from "./get-compile-job-use-case";
import { InMemoryCompileJobRepository } from "../infrastructure/repositories/in-memory-compile-job-repository";
import type { CmamCompileJob } from "../domain/compile-job";

const job: CmamCompileJob = {
  jobId: "cmam-compile-job-test",
  paperId: "cmam-paper-test",
  teamId: "cmam-team-test",
  requestedBy: "cmam-user-test",
  rootDocumentId: "main.tex",
  engine: "pdflatex",
  status: "success",
  artifacts: [],
  requestedAt: new Date("2026-05-27T00:00:00.000Z"),
  finishedAt: new Date("2026-05-27T00:00:01.000Z"),
};

describe("GetCompileJobUseCase", () => {
  it("returns an existing job by paper and job id", async () => {
    const jobs = new InMemoryCompileJobRepository();
    await jobs.save(job);

    const useCase = new GetCompileJobUseCase(jobs);
    await expect(
      useCase.execute({
        paperId: "cmam-paper-test",
        jobId: "cmam-compile-job-test",
      })
    ).resolves.toEqual(job);
  });

  it("throws when the job is not found", async () => {
    const useCase = new GetCompileJobUseCase(new InMemoryCompileJobRepository());

    await expect(
      useCase.execute({
        paperId: "cmam-paper-test",
        jobId: "cmam-compile-job-missing",
      })
    ).rejects.toThrow("CMAM_COMPILE_JOB_NOT_FOUND");
  });
});
