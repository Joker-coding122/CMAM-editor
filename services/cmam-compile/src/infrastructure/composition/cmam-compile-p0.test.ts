import { describe, expect, it } from "vitest";
import { CreateCompileJobUseCase } from "../../application/create-compile-job-use-case";
import { CancelCompileJobUseCase } from "../../application/cancel-compile-job-use-case";
import { DownloadCompileArtifactUseCase } from "../../application/download-compile-artifact-use-case";
import { GetCompileJobUseCase } from "../../application/get-compile-job-use-case";
import { LocalProcessCompileBackend } from "../backends/local-process-compile-backend";
import { createCmamCompileP0 } from "./cmam-compile-p0";

describe("createCmamCompileP0", () => {
  it("wires P0 repositories, use cases, and the local backend without running TeX", () => {
    const composition = createCmamCompileP0({
      backend: "local",
      workspaceDir: "/tmp/cmam-compile-test/workspaces",
      artifactDir: "/tmp/cmam-compile-test/artifacts",
      defaultTimeoutMs: 60000,
      allowedEngines: ["pdflatex", "xelatex", "tectonic"],
      dockerImage: "cmam-tex:dev",
      dockerPlatform: "linux/amd64",
      dockerNetwork: "none",
      dockerWorkdir: "/work",
    });

    expect(composition.backend).toBeInstanceOf(LocalProcessCompileBackend);
    expect(composition.useCases.createCompileJob).toBeInstanceOf(CreateCompileJobUseCase);
    expect(composition.useCases.getCompileJob).toBeInstanceOf(GetCompileJobUseCase);
    expect(composition.useCases.cancelCompileJob).toBeInstanceOf(CancelCompileJobUseCase);
    expect(composition.useCases.downloadCompileArtifact).toBeInstanceOf(DownloadCompileArtifactUseCase);
    expect(composition.config.backend).toBe("local");
  });
});
