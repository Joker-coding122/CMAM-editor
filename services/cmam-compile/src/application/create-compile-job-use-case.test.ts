import { describe, expect, it } from "vitest";
import { CreateCompileJobUseCase } from "./create-compile-job-use-case";
import type {
  CompileArtifactRepository,
  CompileWorkspaceRepository,
} from "./repositories";
import { InMemoryCompileJobRepository } from "../infrastructure/repositories/in-memory-compile-job-repository";
import type {
  CmamCompileBackendContext,
  CmamCompileBackendInput,
  CmamCompileBackendResult,
  CompileBackend,
} from "../infrastructure/backends/compile-backend";
import type { CmamCompileJob } from "../domain/compile-job";
import type { CmamCompileWorkspaceSnapshot } from "../domain/compile-workspace-snapshot";

class FakeCompileBackend implements CompileBackend {
  readonly kind = "CompileBackend" as const;
  readonly name = "cmam-compile-fake";

  constructor(private readonly result: CmamCompileBackendResult) {}

  describeCompileBackend() {
    return {
      backend: "noop" as const,
      ownerService: "cmam-compile" as const,
      p0Status: "placeholder" as const,
      notes: "Test fake backend.",
    };
  }

  async run(
    _input: CmamCompileBackendInput,
    _context: CmamCompileBackendContext
  ): Promise<CmamCompileBackendResult> {
    return this.result;
  }

  async cancel(): Promise<void> {}
}

class FakeWorkspaceRepository implements CompileWorkspaceRepository {
  async prepare(_request: { readonly paperId: string; readonly rootDocumentId: string }, jobId: string) {
    return {
      jobId,
      paperId: "cmam-paper-test",
      rootDocumentId: "main.tex",
      engine: "pdflatex" as const,
      timeoutMs: 60000,
      workspacePath: "/tmp/cmam-compile/input",
      outputPath: "/tmp/cmam-compile/output",
      files: [],
      createdAt: new Date(),
    } satisfies CmamCompileWorkspaceSnapshot;
  }
}

class FakeArtifactRepository implements CompileArtifactRepository {
  async capture(input: { readonly job: CmamCompileJob; readonly artifactPaths: readonly string[] }) {
    return input.artifactPaths.map(path => {
      const artifactName = path.endsWith(".pdf") ? "output.pdf" : "output.log";
      return {
        artifactName,
        mediaType: artifactName === "output.pdf" ? "application/pdf" : "text/plain",
        downloadPath: `/v1/papers/${input.job.paperId}/compile-jobs/${input.job.jobId}/artifacts/${artifactName}`,
        sizeBytes: 10,
        sha256: "cmam-test-sha256",
      };
    });
  }

  async read() {
    return undefined;
  }
}

function createUseCase(result: CmamCompileBackendResult) {
  const jobs = new InMemoryCompileJobRepository();
  return {
    jobs,
    useCase: new CreateCompileJobUseCase(
      jobs,
      new FakeWorkspaceRepository(),
      new FakeArtifactRepository(),
      new FakeCompileBackend(result),
      { defaultTimeoutMs: 60000 }
    ),
  };
}

describe("CreateCompileJobUseCase", () => {
  it("returns success with pdf and log artifacts", async () => {
    const { useCase } = createUseCase({
      status: "success",
      artifactPaths: ["/tmp/output.pdf", "/tmp/output.log"],
      logText: "Output written",
      stdoutText: "",
      stderrText: "",
      durationMs: 120,
    });

    const job = await useCase.execute({
      paperId: "cmam-paper-test",
      teamId: "cmam-team-test",
      requestedBy: "cmam-user-test",
      rootDocumentId: "main.tex",
      engine: "pdflatex",
      timeoutMs: 60000,
      files: [{ path: "main.tex", content: "Hello CMAM" }],
    });

    expect(job.status).toBe("success");
    expect(job.artifacts.map(artifact => artifact.artifactName)).toEqual(["output.pdf", "output.log"]);
    expect(job.errorSummary).toBeUndefined();
  });

  it("returns failed with an error log summary", async () => {
    const { useCase } = createUseCase({
      status: "failed",
      artifactPaths: ["/tmp/output.log"],
      logText: "Undefined control sequence",
      stdoutText: "",
      stderrText: "",
      durationMs: 80,
      errorMessage: "CMAM_COMPILE_FAILED",
    });

    const job = await useCase.execute({
      paperId: "cmam-paper-test",
      teamId: "cmam-team-test",
      requestedBy: "cmam-user-test",
      rootDocumentId: "main.tex",
      engine: "pdflatex",
      timeoutMs: 60000,
      files: [{ path: "main.tex", content: "\\badcommand" }],
    });

    expect(job.status).toBe("failed");
    expect(job.artifacts.map(artifact => artifact.artifactName)).toEqual(["output.log"]);
    expect(job.errorSummary).toBe("Undefined control sequence");
  });
});
