import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join, normalize, resolve } from "node:path";
import type { CompileWorkspaceRepository } from "../../application/repositories";
import type { CmamCompileJobId } from "../../domain/compile-job";
import type { CmamCompileRequest } from "../../domain/compile-request";
import type { CmamCompileWorkspaceSnapshot } from "../../domain/compile-workspace-snapshot";

export class FileSystemCompileWorkspaceRepository implements CompileWorkspaceRepository {
  constructor(private readonly workspaceRoot: string) {}

  async prepare(request: CmamCompileRequest, jobId: CmamCompileJobId): Promise<CmamCompileWorkspaceSnapshot> {
    const workspacePath = resolve(this.workspaceRoot, request.paperId, jobId, "input");
    const outputPath = resolve(this.workspaceRoot, request.paperId, jobId, "output");
    await mkdir(workspacePath, { recursive: true });
    await mkdir(outputPath, { recursive: true });

    const files = [];
    for (const file of request.files) {
      const safePath = this.resolveInside(workspacePath, file.path);
      await mkdir(dirname(safePath), { recursive: true });
      await writeFile(safePath, file.content, "utf8");
      const sha256 = createHash("sha256").update(file.content).digest("hex");
      files.push({
        path: normalize(file.path),
        sha256,
        sizeBytes: Buffer.byteLength(file.content, "utf8"),
      });
    }

    return {
      jobId,
      paperId: request.paperId,
      rootDocumentId: request.rootDocumentId,
      engine: request.engine,
      timeoutMs: request.timeoutMs,
      workspacePath,
      outputPath,
      files,
      createdAt: new Date(),
    };
  }

  private resolveInside(root: string, path: string): string {
    const resolved = resolve(root, path);
    if (!resolved.startsWith(`${root}/`) && resolved !== root) {
      throw new Error("CMAM_COMPILE_WORKSPACE_CONFLICT");
    }
    return resolved;
  }
}
