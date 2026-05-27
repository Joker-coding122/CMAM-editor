import { describe, expect, it } from "vitest";
import { CmamCompileController } from "./cmam-compile-controller";
import { serializeCmamCompileJob } from "./cmam-compile-dto";
import type { CmamCompileJob } from "../../domain/compile-job";
import type { CmamCompileArtifactBytes } from "../../domain/compile-artifact";

const job: CmamCompileJob = {
  jobId: "cmam-compile-job-test",
  paperId: "cmam-paper-test",
  teamId: "cmam-team-test",
  requestedBy: "cmam-user-test",
  rootDocumentId: "main.tex",
  engine: "xelatex",
  status: "success",
  artifacts: [
    {
      artifactName: "output.pdf",
      mediaType: "application/pdf",
      downloadPath: "/v1/papers/cmam-paper-test/compile-jobs/cmam-compile-job-test/artifacts/output.pdf",
      sizeBytes: 10,
      sha256: "cmam-test-sha256",
    },
  ],
  requestedAt: new Date("2026-05-27T00:00:00.000Z"),
  startedAt: new Date("2026-05-27T00:00:01.000Z"),
  finishedAt: new Date("2026-05-27T00:00:02.000Z"),
  logSummary: {
    message: "CMAM_COMPILE_SUCCESS",
    warnings: [],
    errors: [],
    logArtifactName: "output.log",
  },
};

function createController() {
  return new CmamCompileController({
    createCompileJob: {
      execute: async input => ({
        ...job,
        paperId: input.paperId,
        teamId: input.teamId,
        requestedBy: input.requestedBy,
        rootDocumentId: input.rootDocumentId,
        engine: input.engine,
      }),
    },
    getCompileJob: {
      execute: async () => job,
    },
    cancelCompileJob: {
      execute: async () => ({ ...job, status: "cancelled" as const }),
    },
    downloadCompileArtifact: {
      execute: async (): Promise<CmamCompileArtifactBytes> => ({
        artifact: job.artifacts[0],
        bytes: new Uint8Array([37, 80, 68, 70]),
      }),
    },
  });
}

describe("CmamCompileController", () => {
  it("serializes date fields and optional log summary in the public DTO", () => {
    expect(serializeCmamCompileJob(job)).toMatchObject({
      jobId: "cmam-compile-job-test",
      engine: "xelatex",
      status: "success",
      requestedAt: "2026-05-27T00:00:00.000Z",
      startedAt: "2026-05-27T00:00:01.000Z",
      finishedAt: "2026-05-27T00:00:02.000Z",
      logSummary: {
        message: "CMAM_COMPILE_SUCCESS",
        logArtifactName: "output.log",
      },
    });
  });

  it("parses create request DTOs and returns a 201 job response", async () => {
    const response = await createController().createCompileJob({
      paperId: "cmam-paper-from-route",
      body: {
        teamId: "cmam-team-test",
        requestedBy: "cmam-user-test",
        rootDocumentId: "main.tex",
        engine: "xelatex",
        timeoutMs: 60000,
        files: [{ path: "main.tex", content: "Hello CMAM" }],
      },
    });

    expect(response.status).toBe(201);
    expect(response.body.job).toMatchObject({
      paperId: "cmam-paper-from-route",
      teamId: "cmam-team-test",
      requestedBy: "cmam-user-test",
      engine: "xelatex",
    });
  });

  it("returns get, cancel, and download response shapes", async () => {
    const controller = createController();

    await expect(
      controller.getCompileJob({
        paperId: "cmam-paper-test",
        jobId: "cmam-compile-job-test",
      })
    ).resolves.toMatchObject({ status: 200, body: { job: { jobId: "cmam-compile-job-test" } } });

    await expect(
      controller.cancelCompileJob({
        paperId: "cmam-paper-test",
        jobId: "cmam-compile-job-test",
      })
    ).resolves.toEqual({ status: 204, body: undefined });

    const artifact = await controller.downloadCompileArtifact({
      paperId: "cmam-paper-test",
      jobId: "cmam-compile-job-test",
      artifactName: "output.pdf",
    });
    expect(artifact.status).toBe(200);
    expect(artifact.headers["content-type"]).toBe("application/pdf");
    expect([...artifact.body]).toEqual([37, 80, 68, 70]);
  });
});
