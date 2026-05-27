import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { copyFileSync, existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import type { CmamEngineKind } from "../../domain/compile-engine";
import type { CmamCompileJobId } from "../../domain/compile-job";
import type {
  CmamCompileBackendContext,
  CmamCompileBackendInput,
  CmamCompileBackendResult,
  CompileBackend,
} from "./compile-backend";

export interface LocalProcessCompileBackendOptions {
  readonly texBinDir?: string;
  readonly allowedEngines: readonly CmamEngineKind[];
}

export class LocalProcessCompileBackend implements CompileBackend {
  readonly kind = "CompileBackend" as const;
  readonly name = "cmam-compile-local-process";

  private readonly running = new Map<CmamCompileJobId, ChildProcessWithoutNullStreams>();

  constructor(private readonly options: LocalProcessCompileBackendOptions) {}

  describeCompileBackend() {
    return {
      backend: "local" as const,
      ownerService: "cmam-compile" as const,
      p0Status: "implemented-in-service" as const,
      notes: "P0 LocalProcessCompileBackend runs TeX binaries only inside services/cmam-compile.",
    };
  }

  async run(
    input: CmamCompileBackendInput,
    _context: CmamCompileBackendContext
  ): Promise<CmamCompileBackendResult> {
    if (!this.options.allowedEngines.includes(input.snapshot.engine)) {
      throw new Error("CMAM_COMPILE_ENGINE_UNSUPPORTED");
    }

    const startedAt = Date.now();
    const command = this.resolveCommand(input.snapshot.engine);
    const args = this.createArgs(input.snapshot.engine, input.snapshot.rootDocumentId, input.snapshot.outputPath);

    return await new Promise<CmamCompileBackendResult>(resolve => {
      let stdoutText = "";
      let stderrText = "";
      let settled = false;
      let timedOut = false;
      let cancelled = false;

      const child = spawn(command, args, {
        cwd: input.snapshot.workspacePath,
        env: { ...process.env },
      });
      this.running.set(input.jobId, child);

      const timeout = setTimeout(() => {
        timedOut = true;
        child.kill("SIGTERM");
      }, input.snapshot.timeoutMs);

      child.stdout.on("data", chunk => {
        stdoutText += chunk.toString();
      });

      child.stderr.on("data", chunk => {
        stderrText += chunk.toString();
      });

      child.on("error", error => {
        if (settled) {
          return;
        }
        settled = true;
        clearTimeout(timeout);
        this.running.delete(input.jobId);
        this.normalizePdf(input.snapshot.engine, input.snapshot.outputPath, input.snapshot.rootDocumentId);
        const logText = this.persistDiagnostics(input.snapshot.outputPath, input.snapshot.rootDocumentId, stdoutText, stderrText);
        resolve({
          status: "failed",
          artifactPaths: this.existingArtifacts(input.snapshot.outputPath),
          logText,
          stdoutText,
          stderrText,
          durationMs: Date.now() - startedAt,
          errorMessage: error.message,
        });
      });

      child.on("exit", code => {
        if (settled) {
          return;
        }
        settled = true;
        clearTimeout(timeout);
        cancelled = !timedOut && code === null;
        this.running.delete(input.jobId);

        this.normalizePdf(input.snapshot.engine, input.snapshot.outputPath, input.snapshot.rootDocumentId);
        const logText = this.persistDiagnostics(input.snapshot.outputPath, input.snapshot.rootDocumentId, stdoutText, stderrText);
        const artifactPaths = this.existingArtifacts(input.snapshot.outputPath);
        const pdfPath = join(input.snapshot.outputPath, "output.pdf");
        const hasPdf = existsSync(pdfPath) && statSync(pdfPath).size > 0;

        resolve({
          status: timedOut ? "timed_out" : cancelled ? "cancelled" : code === 0 && hasPdf ? "success" : "failed",
          artifactPaths,
          logText,
          stdoutText,
          stderrText,
          exitCode: code ?? undefined,
          durationMs: Date.now() - startedAt,
          errorMessage: code === 0 && hasPdf ? undefined : "CMAM_COMPILE_FAILED",
        });
      });
    });
  }

  async cancel(jobId: CmamCompileJobId): Promise<void> {
    const child = this.running.get(jobId);
    if (child) {
      child.kill("SIGTERM");
      this.running.delete(jobId);
    }
  }

  private resolveCommand(engine: CmamEngineKind): string {
    return this.options.texBinDir ? join(this.options.texBinDir, engine) : engine;
  }

  private createArgs(engine: CmamEngineKind, rootDocumentId: string, outputPath: string): readonly string[] {
    if (engine === "tectonic") {
      return ["--outdir", outputPath, rootDocumentId];
    }

    return [
      "-interaction=nonstopmode",
      "-halt-on-error",
      "-file-line-error",
      "-jobname=output",
      "-output-directory",
      outputPath,
      rootDocumentId,
    ];
  }

  private existingArtifacts(outputPath: string): readonly string[] {
    return ["output.pdf", "output.log", "output.synctex.gz", "output.stdout", "output.stderr"]
      .map(name => join(outputPath, name))
      .filter(path => existsSync(path));
  }

  private readLog(outputPath: string, rootDocumentId: string): string {
    const rootBase = rootDocumentId.replace(/\.[^.]+$/, "");
    const candidates = [join(outputPath, "output.log"), join(outputPath, `${rootBase}.log`)];
    for (const candidate of candidates) {
      if (existsSync(candidate)) {
        return readFileSync(candidate, "utf8");
      }
    }
    return "";
  }

  private normalizePdf(engine: CmamEngineKind, outputPath: string, rootDocumentId: string): void {
    if (engine !== "tectonic") {
      return;
    }
    const outputPdf = join(outputPath, "output.pdf");
    if (existsSync(outputPdf)) {
      return;
    }
    const rootPdf = join(outputPath, `${basename(rootDocumentId).replace(/\.[^.]+$/, "")}.pdf`);
    if (existsSync(rootPdf)) {
      copyFileSync(rootPdf, outputPdf);
    }
  }

  private persistDiagnostics(
    outputPath: string,
    rootDocumentId: string,
    stdoutText: string,
    stderrText: string
  ): string {
    if (stdoutText) {
      writeFileSync(join(outputPath, "output.stdout"), stdoutText, "utf8");
    }
    if (stderrText) {
      writeFileSync(join(outputPath, "output.stderr"), stderrText, "utf8");
    }

    const logText = this.readLog(outputPath, rootDocumentId);
    if (!logText) {
      const fallbackLog = [stdoutText, stderrText].filter(Boolean).join("\n") || "CMAM_COMPILE_NO_LOG_OUTPUT";
      writeFileSync(join(outputPath, "output.log"), fallbackLog, "utf8");
      return fallbackLog;
    }
    return logText;
  }
}
