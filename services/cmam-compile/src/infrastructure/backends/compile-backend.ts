import type { CompileBackend as CmamPluginCompileBackend } from "@cmam-editor/cmam-plugin-api";
import type { CmamCompileArtifactName } from "../../domain/compile-artifact";
import type { CmamCompileJobId } from "../../domain/compile-job";
import type { CmamCompileWorkspaceSnapshot } from "../../domain/compile-workspace-snapshot";

export interface CmamCompileBackendInput {
  readonly jobId: CmamCompileJobId;
  readonly snapshot: CmamCompileWorkspaceSnapshot;
}

export interface CmamCompileBackendContext {
  readonly traceId: string;
  readonly requestedAt: Date;
}

export type CmamCompileBackendStatus = "success" | "failed" | "cancelled" | "timed_out";

export interface CmamCompileBackendArtifactPath {
  readonly artifactName: CmamCompileArtifactName;
  readonly filePath: string;
}

export interface CmamCompileBackendResult {
  readonly status: CmamCompileBackendStatus;
  readonly artifactPaths: readonly string[];
  readonly logText: string;
  readonly stdoutText: string;
  readonly stderrText: string;
  readonly exitCode?: number;
  readonly durationMs: number;
  readonly errorMessage?: string;
}

export interface CompileBackend extends CmamPluginCompileBackend {
  readonly kind: "CompileBackend";
  readonly name: string;
  run(
    input: CmamCompileBackendInput,
    context: CmamCompileBackendContext
  ): Promise<CmamCompileBackendResult>;
  cancel(jobId: CmamCompileJobId): Promise<void>;
}
