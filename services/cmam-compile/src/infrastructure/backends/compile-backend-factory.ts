import type { CmamCompileConfig } from "../config/cmam-compile-config";
import type { CompileBackend } from "./compile-backend";
import { DockerSandboxCompileBackend } from "./docker-sandbox-compile-backend";
import { LocalProcessCompileBackend } from "./local-process-compile-backend";

export function createCompileBackend(config: CmamCompileConfig): CompileBackend {
  if (config.backend === "local") {
    return new LocalProcessCompileBackend({
      texBinDir: config.texBinDir,
      allowedEngines: config.allowedEngines,
    });
  }

  if (config.backend === "docker") {
    return new DockerSandboxCompileBackend({
      image: config.dockerImage,
      platform: config.dockerPlatform,
      network: config.dockerNetwork,
      memory: config.dockerMemory,
      cpus: config.dockerCpus,
      workdir: config.dockerWorkdir,
      allowedEngines: config.allowedEngines,
    });
  }

  const unexpected: never = config.backend;
  throw new Error(`CMAM_COMPILE_BACKEND_UNSUPPORTED:${unexpected}`);
}
