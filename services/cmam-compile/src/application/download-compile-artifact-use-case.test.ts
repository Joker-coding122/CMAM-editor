import { describe, expect, it } from "vitest";
import { DownloadCompileArtifactUseCase } from "./download-compile-artifact-use-case";
import type { CompileArtifactRepository } from "./repositories";
import { InMemoryCompileJobRepository } from "../infrastructure/repositories/in-memory-compile-job-repository";
import type { CmamCompileArtifactBytes } from "../domain/compile-artifact";
import type { CmamCompileJob } from "../domain/compile-job";

const job: CmamCompileJob = {
  jobId: "cmam-compile-job-test",
  paperId: "cmam-paper-test",
  teamId: "cmam-team-test",
  requestedBy: "cmam-user-test",
  rootDocumentId: "main.tex",
  engine: "pdflatex",
  status: "success",
  artifacts: [
    {
      artifactName: "output.pdf",
      mediaType: "application/pdf",
      downloadPath: "/v1/papers/cmam-paper-test/compile-jobs/cmam-compile-job-test/artifacts/output.pdf",
      sizeBytes: 4,
      sha256: "cmam-test-sha256",
    },
  ],
  requestedAt: new Date("2026-05-27T00:00:00.000Z"),
  finishedAt: new Date("2026-05-27T00:00:01.000Z"),
};

class FakeArtifactRepository implements CompileArtifactRepository {
  async capture() {
    return [];
  }

  async read(input: { readonly artifactName: string }): Promise<CmamCompileArtifactBytes | undefined> {
    if (input.artifactName !== "output.pdf") {
      return undefined;
    }

    return {
      artifact: job.artifacts[0],
      bytes: new Uint8Array([1, 2, 3, 4]),
    };
  }
}

describe("DownloadCompileArtifactUseCase", () => {
  it("returns artifact bytes when the job and artifact exist", async () => {
    const jobs = new InMemoryCompileJobRepository();
    await jobs.save(job);
    const useCase = new DownloadCompileArtifactUseCase(jobs, new FakeArtifactRepository());

    const result = await useCase.execute({
      paperId: "cmam-paper-test",
      jobId: "cmam-compile-job-test",
      artifactName: "output.pdf",
    });

    expect(result.artifact.artifactName).toBe("output.pdf");
    expect([...result.bytes]).toEqual([1, 2, 3, 4]);
  });

  it("throws when the artifact is not found", async () => {
    const jobs = new InMemoryCompileJobRepository();
    await jobs.save(job);
    const useCase = new DownloadCompileArtifactUseCase(jobs, new FakeArtifactRepository());

    await expect(
      useCase.execute({
        paperId: "cmam-paper-test",
        jobId: "cmam-compile-job-test",
        artifactName: "missing.pdf",
      })
    ).rejects.toThrow("CMAM_COMPILE_ARTIFACT_NOT_FOUND");
  });

  it("throws when the job is not found", async () => {
    const useCase = new DownloadCompileArtifactUseCase(
      new InMemoryCompileJobRepository(),
      new FakeArtifactRepository()
    );

    await expect(
      useCase.execute({
        paperId: "cmam-paper-test",
        jobId: "cmam-compile-job-missing",
        artifactName: "output.pdf",
      })
    ).rejects.toThrow("CMAM_COMPILE_JOB_NOT_FOUND");
  });
});
