import type { CmamCompileGateway, CmamCompileRequest } from "./cmam-compile-gateway";
import type { CmamCompileJob } from "../../domain/compile-job";

export const cmamCompileHttpBaseUrlEnv = "CMAM_COMPILE_HTTP_BASE_URL" as const;

export class HttpCmamCompileGateway implements CmamCompileGateway {
  constructor(
    private readonly baseUrl: string | undefined,
    private readonly collectFiles?: (input: CmamCompileRequest) => Promise<{
      readonly rootDocumentPath: string;
      readonly engine: NonNullable<CmamCompileJob["engine"]>;
      readonly files: readonly { readonly path: string; readonly content: string }[];
    }>
  ) {}

  async requestCompile(input: CmamCompileRequest): Promise<CmamCompileJob> {
    const baseUrl = this.requireBaseUrl();
    if (!this.collectFiles) {
      throw new Error("CMAM_HTTP_COMPILE_FILE_COLLECTOR_NOT_CONFIGURED");
    }
    const prepared = await this.collectFiles(input);
    const response = await fetch(`${baseUrl}/v1/papers/${encodeURIComponent(input.paperId)}/compile-jobs`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        teamId: input.teamId,
        requestedBy: input.userId,
        rootDocumentId: prepared.rootDocumentPath,
        engine: prepared.engine,
        timeoutMs: 60000,
        files: prepared.files,
      }),
    });
    const json = await readJson(response);
    return deserializeCmamCompileJob(json.job);
  }

  async getCompileJob(input: { readonly paperId: string; readonly jobId: string }): Promise<CmamCompileJob> {
    const baseUrl = this.requireBaseUrl();
    const response = await fetch(
      `${baseUrl}/v1/papers/${encodeURIComponent(input.paperId)}/compile-jobs/${encodeURIComponent(input.jobId)}`
    );
    const json = await readJson(response);
    return deserializeCmamCompileJob(json.job);
  }

  async downloadArtifact(input: {
    readonly paperId: string;
    readonly jobId: string;
    readonly artifactName: string;
  }): Promise<{ readonly artifactName: string; readonly mediaType: string; readonly bytes: Uint8Array }> {
    const baseUrl = this.requireBaseUrl();
    const response = await fetch(
      `${baseUrl}/v1/papers/${encodeURIComponent(input.paperId)}/compile-jobs/${encodeURIComponent(
        input.jobId
      )}/artifacts/${encodeURIComponent(input.artifactName)}`
    );
    if (!response.ok) {
      throw new Error(`CMAM_HTTP_COMPILE_ARTIFACT_DOWNLOAD_FAILED:${response.status}`);
    }
    return {
      artifactName: input.artifactName,
      mediaType: response.headers.get("content-type") ?? "application/octet-stream",
      bytes: new Uint8Array(await response.arrayBuffer()),
    };
  }

  private requireBaseUrl(): string {
    if (!this.baseUrl) {
      throw new Error("CMAM_COMPILE_HTTP_BASE_URL_REQUIRED");
    }
    return this.baseUrl.replace(/\/+$/, "");
  }
}

async function readJson(response: Response): Promise<{ readonly job: unknown }> {
  const json = (await response.json()) as { readonly job?: unknown; readonly code?: string };
  if (!response.ok) {
    throw new Error(json.code ?? `CMAM_HTTP_COMPILE_REQUEST_FAILED:${response.status}`);
  }
  return { job: json.job };
}

function deserializeCmamCompileJob(value: unknown): CmamCompileJob {
  const job = value as CmamCompileJob & {
    readonly requestedAt: string;
    readonly startedAt?: string;
    readonly finishedAt?: string;
  };
  return {
    ...job,
    requestedAt: new Date(job.requestedAt),
    startedAt: job.startedAt ? new Date(job.startedAt) : undefined,
    finishedAt: job.finishedAt ? new Date(job.finishedAt) : undefined,
  };
}
