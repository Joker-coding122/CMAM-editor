import { createHash } from "node:crypto";
import { mkdir, readFile, stat, copyFile } from "node:fs/promises";
import { basename, join, resolve } from "node:path";
import type { CompileArtifactRepository } from "../../application/repositories";
import type { CmamCompileArtifact, CmamCompileArtifactBytes } from "../../domain/compile-artifact";
import type { CmamCompileJob, CmamCompileJobId, CmamPaperId } from "../../domain/compile-job";
import type { CmamCompileWorkspaceSnapshot } from "../../domain/compile-workspace-snapshot";

const mediaTypes: Record<string, string> = {
  "output.pdf": "application/pdf",
  "output.log": "text/plain",
  "output.synctex.gz": "application/gzip",
  "output.stdout": "text/plain",
  "output.stderr": "text/plain",
};

export class FileSystemCompileArtifactRepository implements CompileArtifactRepository {
  constructor(private readonly artifactRoot: string) {}

  async capture(input: {
    readonly job: CmamCompileJob;
    readonly snapshot: CmamCompileWorkspaceSnapshot;
    readonly artifactPaths: readonly string[];
  }): Promise<readonly CmamCompileArtifact[]> {
    const artifactDir = this.artifactDir(input.job.paperId, input.job.jobId);
    await mkdir(artifactDir, { recursive: true });

    const artifacts: CmamCompileArtifact[] = [];
    for (const artifactPath of input.artifactPaths) {
      const artifactName = basename(artifactPath);
      const targetPath = join(artifactDir, artifactName);
      await copyFile(artifactPath, targetPath);
      const bytes = await readFile(targetPath);
      const info = await stat(targetPath);
      artifacts.push({
        artifactName,
        mediaType: mediaTypes[artifactName] ?? "application/octet-stream",
        downloadPath: `/v1/papers/${input.job.paperId}/compile-jobs/${input.job.jobId}/artifacts/${artifactName}`,
        sizeBytes: info.size,
        sha256: createHash("sha256").update(bytes).digest("hex"),
      });
    }

    return artifacts;
  }

  async read(input: {
    readonly paperId: CmamPaperId;
    readonly jobId: CmamCompileJobId;
    readonly artifactName: string;
  }): Promise<CmamCompileArtifactBytes | undefined> {
    const jobDir = this.artifactDir(input.paperId, input.jobId);
    const artifactPath = resolve(jobDir, input.artifactName);
    if (!artifactPath.startsWith(`${jobDir}/`)) {
      throw new Error("CMAM_COMPILE_INVALID_REQUEST");
    }

    try {
      const bytes = await readFile(artifactPath);
      return {
        artifact: {
          artifactName: input.artifactName,
          mediaType: mediaTypes[input.artifactName] ?? "application/octet-stream",
          downloadPath: `/v1/papers/${input.paperId}/compile-jobs/${input.jobId}/artifacts/${input.artifactName}`,
          sizeBytes: bytes.byteLength,
          sha256: createHash("sha256").update(bytes).digest("hex"),
        },
        bytes,
      };
    } catch {
      return undefined;
    }
  }

  private artifactDir(paperId: CmamPaperId, jobId: CmamCompileJobId): string {
    return resolve(this.artifactRoot, paperId, jobId);
  }
}
