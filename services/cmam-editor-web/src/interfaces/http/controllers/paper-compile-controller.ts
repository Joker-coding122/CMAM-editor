import type { DownloadPaperCompileArtifactUseCase } from "../../../application/download-paper-compile-artifact-use-case";
import type { GetPaperCompileJobUseCase } from "../../../application/get-paper-compile-job-use-case";
import type { RequestPaperCompileUseCase } from "../../../application/request-paper-compile-use-case";
import { requestPaperCompileBodySchema, serializeCompileJob } from "../cmam-editor-web-dto";

export class PaperCompileController {
  constructor(
    private readonly requestPaperCompile: RequestPaperCompileUseCase,
    private readonly getPaperCompileJob: GetPaperCompileJobUseCase,
    private readonly downloadPaperCompileArtifact: DownloadPaperCompileArtifactUseCase
  ) {}

  async request(input: { readonly paperId: string; readonly teamId: string; readonly userId: string; readonly body: unknown }) {
    const body = requestPaperCompileBodySchema.parse(input.body ?? {});
    const job = await this.requestPaperCompile.execute({
      paperId: input.paperId,
      teamId: input.teamId,
      userId: input.userId,
      rootDocumentId: body.rootDocumentId,
      engine: body.engine,
    });
    return { job: serializeCompileJob(job) };
  }

  async getJob(input: { readonly paperId: string; readonly teamId: string; readonly jobId: string }) {
    const job = await this.getPaperCompileJob.execute(input);
    return { job: serializeCompileJob(job) };
  }

  async downloadArtifact(input: {
    readonly paperId: string;
    readonly teamId: string;
    readonly jobId: string;
    readonly artifactName: string;
  }) {
    return this.downloadPaperCompileArtifact.execute(input);
  }
}
