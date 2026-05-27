import { spawn } from "node:child_process";
import { EventEmitter } from "node:events";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DockerSandboxCompileBackend } from "./docker-sandbox-compile-backend";
import type { CmamCompileBackendInput } from "./compile-backend";

vi.mock("node:child_process", () => ({
  spawn: vi.fn(),
}));

const spawnMock = vi.mocked(spawn);

describe("DockerSandboxCompileBackend", () => {
  beforeEach(() => {
    spawnMock.mockReset();
  });

  it("returns failed for tectonic without spawning docker", async () => {
    const paths = makePaths();
    const backend = makeBackend({ allowedEngines: ["pdflatex", "xelatex", "tectonic"] });

    const result = await backend.run(makeInput(paths, { engine: "tectonic" }), {
      traceId: "test",
      requestedAt: new Date(),
    });

    expect(result.status).toBe("failed");
    expect(result.errorMessage).toContain("CMAM_COMPILE_ENGINE_UNSUPPORTED:tectonic");
    expect(result.stderrText).toContain("CMAM_COMPILE_ENGINE_UNSUPPORTED:tectonic");
    expect(result.artifactPaths).toContain(join(paths.outputPath, "output.log"));
    expect(readFileSync(join(paths.outputPath, "output.log"), "utf8")).toContain(
      "CMAM_COMPILE_ENGINE_UNSUPPORTED:tectonic"
    );
    expect(spawnMock).not.toHaveBeenCalled();
  });

  it("returns failed and writes fallback diagnostics when docker is unavailable", async () => {
    const paths = makePaths();
    const child = makeChild();
    spawnMock.mockImplementation(() => {
      queueMicrotask(() => child.emit("error", new Error("spawn docker ENOENT")));
      return child;
    });
    const backend = makeBackend();

    const result = await backend.run(makeInput(paths), {
      traceId: "test",
      requestedAt: new Date(),
    });

    expect(result.status).toBe("failed");
    expect(result.errorMessage).toContain("CMAM_DOCKER_UNAVAILABLE");
    expect(result.errorMessage).toContain("spawn docker ENOENT");
    expect(existsSync(join(paths.outputPath, "output.stdout"))).toBe(true);
    expect(existsSync(join(paths.outputPath, "output.stderr"))).toBe(true);
    expect(readFileSync(join(paths.outputPath, "output.log"), "utf8")).toBe("CMAM_COMPILE_NO_LOG_OUTPUT");
  });

  it("spawns docker run with cmam-tex mounts and captures successful artifacts", async () => {
    const paths = makePaths();
    const child = makeChild();
    spawnMock.mockImplementation(() => {
      queueMicrotask(() => {
        child.stdout.emit("data", "compiled\n");
        writeFileSync(join(paths.outputPath, "output.pdf"), "pdf-bytes", "utf8");
        writeFileSync(join(paths.outputPath, "output.log"), "tex log", "utf8");
        child.emit("exit", 0);
      });
      return child;
    });
    const backend = makeBackend({ memory: "1g", cpus: "2" });

    const result = await backend.run(makeInput(paths), {
      traceId: "test",
      requestedAt: new Date(),
    });

    expect(result.status).toBe("success");
    expect(result.artifactPaths).toEqual(
      expect.arrayContaining([
        join(paths.outputPath, "output.pdf"),
        join(paths.outputPath, "output.log"),
        join(paths.outputPath, "output.stdout"),
        join(paths.outputPath, "output.stderr"),
      ])
    );

    expect(spawnMock).toHaveBeenCalledTimes(1);
    const [command, args, options] = spawnMock.mock.calls[0];
    expect(command).toBe("docker");
    expect(options).toMatchObject({ shell: false });
    expect(args).toEqual(
      expect.arrayContaining([
        "run",
        "--rm",
        "--platform",
        "linux/amd64",
        "--network",
        "none",
        "--memory",
        "1g",
        "--cpus",
        "2",
        "-v",
        `${paths.workspacePath}:/work:ro`,
        "-v",
        `${paths.outputPath}:/out`,
        "-w",
        "/work",
        "cmam-tex:dev",
        "sh",
        "-lc",
      ])
    );
    expect(args?.at(-1)).toBe(
      "xelatex -interaction=nonstopmode -halt-on-error -file-line-error -jobname=output -output-directory=/out 'main.tex'"
    );
  });

  it.each(["", "/etc/passwd", "../main.tex", "chapters/../main.tex"])(
    "rejects unsafe rootDocumentId %j without spawning docker",
    async rootDocumentId => {
      const paths = makePaths();
      const backend = makeBackend();

      const result = await backend.run(makeInput(paths, { rootDocumentId }), {
        traceId: "test",
        requestedAt: new Date(),
      });

      expect(result.status).toBe("failed");
      expect(result.errorMessage).toBe("CMAM_COMPILE_INVALID_ROOT_DOCUMENT");
      expect(spawnMock).not.toHaveBeenCalled();
    }
  );
});

function makeBackend(options: Partial<ConstructorParameters<typeof DockerSandboxCompileBackend>[0]> = {}) {
  return new DockerSandboxCompileBackend({
    image: "cmam-tex:dev",
    platform: "linux/amd64",
    network: "none",
    workdir: "/work",
    allowedEngines: ["pdflatex", "xelatex"],
    ...options,
  });
}

function makePaths() {
  const root = mkdtempSync(join(tmpdir(), "cmam-docker-backend-"));
  const workspacePath = join(root, "input");
  const outputPath = join(root, "output");
  mkdirSync(workspacePath, { recursive: true });
  mkdirSync(outputPath, { recursive: true });
  writeFileSync(join(workspacePath, "main.tex"), "\\documentclass{article}\\begin{document}ok\\end{document}", "utf8");
  return { workspacePath, outputPath };
}

function makeInput(
  paths: { readonly workspacePath: string; readonly outputPath: string },
  overrides: Partial<CmamCompileBackendInput["snapshot"]> = {}
): CmamCompileBackendInput {
  return {
    jobId: "cmam-compile-job-test",
    snapshot: {
      jobId: "cmam-compile-job-test",
      paperId: "cmam-paper-test",
      rootDocumentId: "main.tex",
      engine: "xelatex",
      timeoutMs: 1000,
      workspacePath: paths.workspacePath,
      outputPath: paths.outputPath,
      files: [],
      createdAt: new Date(),
      ...overrides,
    },
  };
}

function makeChild() {
  const child = new EventEmitter() as EventEmitter & {
    stdout: EventEmitter;
    stderr: EventEmitter;
    kill: ReturnType<typeof vi.fn>;
  };
  child.stdout = new EventEmitter();
  child.stderr = new EventEmitter();
  child.kill = vi.fn(() => true);
  return child;
}
