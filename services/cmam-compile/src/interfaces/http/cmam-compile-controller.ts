import type { CancelCompileJobUseCase } from "../../application/cancel-compile-job-use-case";
import type { CreateCompileJobUseCase } from "../../application/create-compile-job-use-case";
import type { DownloadCompileArtifactUseCase } from "../../application/download-compile-artifact-use-case";
import type { GetCompileJobUseCase } from "../../application/get-compile-job-use-case";
import { createCompileJobRequestSchema, serializeCmamCompileJob } from "./cmam-compile-dto";

export interface CmamCompileControllerUseCases {
  readonly createCompileJob: CreateCompileJobUseCase;
  readonly getCompileJob: GetCompileJobUseCase;
  readonly cancelCompileJob: CancelCompileJobUseCase;
  readonly downloadCompileArtifact: DownloadCompileArtifactUseCase;
}

export class CmamCompileController {
  constructor(private readonly useCases: CmamCompileControllerUseCases) {}

  async createCompileJob(input: {
    readonly paperId: string;
    readonly body: unknown;
  }): Promise<{ readonly status: 201; readonly body: { readonly job: ReturnType<typeof serializeCmamCompileJob> } }> {
    const body = createCompileJobRequestSchema.parse(input.body);
    const job = await this.useCases.createCompileJob.execute({
      paperId: input.paperId,
      teamId: body.teamId,
      requestedBy: body.requestedBy,
      rootDocumentId: body.rootDocumentId,
      engine: body.engine,
      timeoutMs: body.timeoutMs,
      files: body.files,
      idempotencyKey: body.idempotencyKey,
    });
    return { status: 201, body: { job: serializeCmamCompileJob(job) } };
  }

  async getCompileJob(input: {
    readonly paperId: string;
    readonly jobId: string;
  }): Promise<{ readonly status: 200; readonly body: { readonly job: ReturnType<typeof serializeCmamCompileJob> } }> {
    const job = await this.useCases.getCompileJob.execute(input);
    return { status: 200, body: { job: serializeCmamCompileJob(job) } };
  }

  async cancelCompileJob(input: {
    readonly paperId: string;
    readonly jobId: string;
  }): Promise<{ readonly status: 204; readonly body: undefined }> {
    await this.useCases.cancelCompileJob.execute(input);
    return { status: 204, body: undefined };
  }

  async downloadCompileArtifact(input: {
    readonly paperId: string;
    readonly jobId: string;
    readonly artifactName: string;
  }): Promise<{
    readonly status: 200;
    readonly headers: { readonly "content-type": string };
    readonly body: Uint8Array;
  }> {
    const artifact = await this.useCases.downloadCompileArtifact.execute(input);
    return {
      status: 200,
      headers: { "content-type": artifact.artifact.mediaType },
      body: artifact.bytes,
    };
  }
}
