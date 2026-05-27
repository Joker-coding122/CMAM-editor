import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, posix } from "node:path";
import type { CmamEngineKind } from "../../domain/compile-engine";
import type { CmamCompileJobId } from "../../domain/compile-job";
import type {
  CmamCompileBackendContext,
  CmamCompileBackendInput,
  CmamCompileBackendResult,
  CompileBackend,
} from "./compile-backend";

export interface DockerSandboxCompileBackendOptions {
  readonly image: string;
  readonly platform?: string;
  readonly network?: string;
  readonly memory?: string;
  readonly cpus?: string;
  readonly workdir: string;
  readonly allowedEngines: readonly CmamEngineKind[];
}

export class DockerSandboxCompileBackend implements CompileBackend {
  readonly kind = "CompileBackend" as const;
  readonly name = "cmam-compile-docker-sandbox";

  private readonly running = new Map<CmamCompileJobId, ChildProcessWithoutNullStreams>();

  constructor(private readonly options: DockerSandboxCompileBackendOptions) {}

  describeCompileBackend() {
    return {
      backend: "docker" as const,
      ownerService: "cmam-compile" as const,
      p0Status: "implemented-in-service" as const,
      notes: `DockerSandboxCompileBackend runs one job per docker container using image ${this.options.image}.`,
    };
  }

  async run(
    input: CmamCompileBackendInput,
    _context: CmamCompileBackendContext
  ): Promise<CmamCompileBackendResult> {
    const startedAt = Date.now();
    mkdirSync(input.snapshot.outputPath, { recursive: true });

    const engineError = this.validateEngine(input.snapshot.engine);
    if (engineError) {
      return this.failedBeforeSpawn(input, startedAt, engineError);
    }

    const rootError = this.validateRootDocumentId(input.snapshot.rootDocumentId);
    if (rootError) {
      return this.failedBeforeSpawn(input, startedAt, rootError);
    }

    const args = this.createDockerArgs(input);

    return await new Promise<CmamCompileBackendResult>(resolve => {
      let stdoutText = "";
      let stderrText = "";
      let settled = false;
      let timedOut = false;
      let cancelled = false;

      const child = spawn("docker", args, { shell: false });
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

        const errorMessage = `CMAM_DOCKER_UNAVAILABLE:${error.message}`;
        const logText = this.persistDiagnostics(input.snapshot.outputPath, input.snapshot.rootDocumentId, stdoutText, stderrText);
        resolve({
          status: "failed",
          artifactPaths: this.existingArtifacts(input.snapshot.outputPath),
          logText,
          stdoutText,
          stderrText,
          durationMs: Date.now() - startedAt,
          errorMessage,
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

        const logText = this.persistDiagnostics(input.snapshot.outputPath, input.snapshot.rootDocumentId, stdoutText, stderrText);
        const artifactPaths = this.existingArtifacts(input.snapshot.outputPath);
        const pdfPath = join(input.snapshot.outputPath, "output.pdf");
        const hasPdf = existsSync(pdfPath) && statSync(pdfPath).size > 0;
        const succeeded = code === 0 && hasPdf;

        resolve({
          status: timedOut ? "timed_out" : cancelled ? "cancelled" : succeeded ? "success" : "failed",
          artifactPaths,
          logText,
          stdoutText,
          stderrText,
          exitCode: code ?? undefined,
          durationMs: Date.now() - startedAt,
          errorMessage: succeeded ? undefined : timedOut ? "CMAM_COMPILE_TIMED_OUT" : "CMAM_COMPILE_FAILED",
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

  private createDockerArgs(input: CmamCompileBackendInput): readonly string[] {
    const args = ["run", "--rm", "--name", this.containerName(input.jobId)];
    if (this.options.platform) {
      args.push("--platform", this.options.platform);
    }
    if (this.options.network) {
      args.push("--network", this.options.network);
    }
    if (this.options.memory) {
      args.push("--memory", this.options.memory);
    }
    if (this.options.cpus) {
      args.push("--cpus", this.options.cpus);
    }

    args.push(
      "-v",
      `${input.snapshot.workspacePath}:${this.options.workdir}:ro`,
      "-v",
      `${input.snapshot.outputPath}:/out`,
      "-w",
      this.options.workdir,
      this.options.image,
      "sh",
      "-lc",
      this.createTexCommand(input.snapshot.engine, input.snapshot.rootDocumentId)
    );

    return args;
  }

  private createTexCommand(engine: CmamEngineKind, rootDocumentId: string): string {
    return [
      engine,
      "-interaction=nonstopmode",
      "-halt-on-error",
      "-file-line-error",
      "-jobname=output",
      "-output-directory=/out",
      this.shellQuote(rootDocumentId),
    ].join(" ");
  }

  private validateEngine(engine: CmamEngineKind): string | undefined {
    if (!this.options.allowedEngines.includes(engine) || engine === "tectonic") {
      return `CMAM_COMPILE_ENGINE_UNSUPPORTED:${engine}`;
    }
    return undefined;
  }

  private validateRootDocumentId(rootDocumentId: string): string | undefined {
    if (!rootDocumentId.trim()) {
      return "CMAM_COMPILE_INVALID_ROOT_DOCUMENT";
    }
    if (rootDocumentId.startsWith("/") || /^[A-Za-z]:[\\/]/.test(rootDocumentId)) {
      return "CMAM_COMPILE_INVALID_ROOT_DOCUMENT";
    }

    const normalizedInput = rootDocumentId.replace(/\\/g, "/");
    const hasParentSegment = normalizedInput.split("/").includes("..");
    const normalized = posix.normalize(normalizedInput);
    if (hasParentSegment || normalized === "." || normalized === "..") {
      return "CMAM_COMPILE_INVALID_ROOT_DOCUMENT";
    }

    return undefined;
  }

  private failedBeforeSpawn(
    input: CmamCompileBackendInput,
    startedAt: number,
    errorMessage: string
  ): CmamCompileBackendResult {
    const logText = this.persistDiagnostics(input.snapshot.outputPath, input.snapshot.rootDocumentId, "", errorMessage);
    return {
      status: "failed",
      artifactPaths: this.existingArtifacts(input.snapshot.outputPath),
      logText,
      stdoutText: "",
      stderrText: errorMessage,
      durationMs: Date.now() - startedAt,
      errorMessage,
    };
  }

  private existingArtifacts(outputPath: string): readonly string[] {
    return ["output.pdf", "output.log", "output.synctex.gz", "output.stdout", "output.stderr"]
      .map(name => join(outputPath, name))
      .filter(path => existsSync(path));
  }

  private readLog(outputPath: string): string {
    const outputLog = join(outputPath, "output.log");
    if (existsSync(outputLog)) {
      return readFileSync(outputLog, "utf8");
    }
    return "";
  }

  private persistDiagnostics(
    outputPath: string,
    _rootDocumentId: string,
    stdoutText: string,
    stderrText: string
  ): string {
    mkdirSync(outputPath, { recursive: true });
    writeFileSync(join(outputPath, "output.stdout"), stdoutText, "utf8");
    writeFileSync(join(outputPath, "output.stderr"), stderrText, "utf8");

    const logText = this.readLog(outputPath);
    if (!logText) {
      const fallbackLog = [stdoutText, stderrText].filter(Boolean).join("\n") || "CMAM_COMPILE_NO_LOG_OUTPUT";
      writeFileSync(join(outputPath, "output.log"), fallbackLog, "utf8");
      return fallbackLog;
    }
    return logText;
  }

  private containerName(jobId: CmamCompileJobId): string {
    const safeJobId = jobId.replace(/[^a-zA-Z0-9_.-]/g, "-").slice(0, 96);
    return `cmam-compile-${safeJobId || "job"}`;
  }

  private shellQuote(value: string): string {
    return `'${value.replace(/'/g, "'\\''")}'`;
  }
}
