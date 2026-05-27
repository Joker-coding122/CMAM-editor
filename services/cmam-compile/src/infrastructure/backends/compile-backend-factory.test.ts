import { describe, expect, it } from "vitest";
import { createCompileBackend } from "./compile-backend-factory";
import { DockerSandboxCompileBackend } from "./docker-sandbox-compile-backend";
import { LocalProcessCompileBackend } from "./local-process-compile-backend";
import type { CmamCompileConfig } from "../config/cmam-compile-config";

const baseConfig: CmamCompileConfig = {
  backend: "local",
  workspaceDir: "/tmp/cmam-compile/workspaces",
  artifactDir: "/tmp/cmam-compile/artifacts",
  defaultTimeoutMs: 60000,
  allowedEngines: ["pdflatex", "xelatex", "tectonic"],
  dockerImage: "cmam-tex:dev",
  dockerPlatform: "linux/amd64",
  dockerNetwork: "none",
  dockerWorkdir: "/work",
};

describe("createCompileBackend", () => {
  it("creates the local backend by default config", () => {
    const backend = createCompileBackend(baseConfig);
    expect(backend).toBeInstanceOf(LocalProcessCompileBackend);
    expect(backend.kind).toBe("CompileBackend");
    expect(backend.describeCompileBackend()).toMatchObject({
      backend: "local",
      ownerService: "cmam-compile",
      p0Status: "implemented-in-service",
    });
  });

  it("creates the docker backend implementation", () => {
    const backend = createCompileBackend({ ...baseConfig, backend: "docker" });
    expect(backend).toBeInstanceOf(DockerSandboxCompileBackend);
    expect(backend.describeCompileBackend()).toMatchObject({
      backend: "docker",
      ownerService: "cmam-compile",
      p0Status: "implemented-in-service",
    });
  });

  it("rejects an unsupported backend value", () => {
    expect(() =>
      createCompileBackend({ ...baseConfig, backend: "remote" as CmamCompileConfig["backend"] })
    ).toThrow("CMAM_COMPILE_BACKEND_UNSUPPORTED");
  });
});
