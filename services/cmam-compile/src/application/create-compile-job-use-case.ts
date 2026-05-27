import { randomUUID } from "node:crypto";
import type { CmamCompileLogSummary } from "../domain/compile-log-summary";
import { summarizeCmamCompileLog } from "../domain/compile-log-summary";
import type { CmamCompileJob } from "../domain/compile-job";
import type { CmamCompileRequest } from "../domain/compile-request";
import type { CompileBackend } from "../infrastructure/backends/compile-backend";
import type {
  CompileArtifactRepository,
  CompileJobRepository,
  CompileWorkspaceRepository,
} from "./repositories";

export interface CreateCompileJobUseCaseOptions {
  readonly defaultTimeoutMs: number;
}

export class CreateCompileJobUseCase {
  constructor(
    private readonly jobs: CompileJobRepository,
    private readonly workspaces: CompileWorkspaceRepository,
    private readonly artifacts: CompileArtifactRepository,
    private readonly backend: CompileBackend,
    private readonly options: CreateCompileJobUseCaseOptions
  ) {}

  async execute(input: CmamCompileRequest): Promise<CmamCompileJob> {
    const requestedAt = new Date();
    const jobId = `cmam-compile-job-${randomUUID()}`;
    const request = {
      ...input,
      timeoutMs: input.timeoutMs || this.options.defaultTimeoutMs,
    };
    const queuedJob: CmamCompileJob = {
      jobId,
      paperId: request.paperId,
      teamId: request.teamId,
      requestedBy: request.requestedBy,
      rootDocumentId: request.rootDocumentId,
      engine: request.engine,
      status: "queued",
      artifacts: [],
      requestedAt,
    };
    await this.jobs.save(queuedJob);

    const snapshot = await this.workspaces.prepare(request, jobId);
    const runningJob: CmamCompileJob = {
      ...queuedJob,
      status: "running",
      startedAt: new Date(),
    };
    await this.jobs.save(runningJob);

    const result = await this.backend.run(
      { jobId, snapshot },
      { traceId: request.idempotencyKey ?? jobId, requestedAt }
    );
    const logSummary = this.toLogSummary(result);
    const terminalWithoutArtifacts: CmamCompileJob = {
      ...runningJob,
      status: result.status,
      finishedAt: new Date(),
      errorSummary: result.status === "success" ? undefined : logSummary.message,
      logSummary,
    };
    const capturedArtifacts = await this.artifacts.capture({
      job: terminalWithoutArtifacts,
      snapshot,
      artifactPaths: result.artifactPaths,
    });
    const terminalJob: CmamCompileJob = {
      ...terminalWithoutArtifacts,
      artifacts: capturedArtifacts,
    };
    await this.jobs.save(terminalJob);

    return terminalJob;
  }

  private toLogSummary(result: {
    readonly logText: string;
    readonly stdoutText: string;
    readonly stderrText: string;
    readonly errorMessage?: string;
  }): CmamCompileLogSummary {
    return summarizeCmamCompileLog({
      logText: result.logText,
      stdoutText: result.stdoutText,
      stderrText: result.stderrText,
      fallbackMessage: result.errorMessage ?? "CMAM_COMPILE_FAILED",
    });
  }
}
