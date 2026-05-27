import { CreateCompileJobUseCase } from "../../application/create-compile-job-use-case";
import { CancelCompileJobUseCase } from "../../application/cancel-compile-job-use-case";
import { DownloadCompileArtifactUseCase } from "../../application/download-compile-artifact-use-case";
import { GetCompileJobUseCase } from "../../application/get-compile-job-use-case";
import { createCompileBackend } from "../backends/compile-backend-factory";
import { loadCmamCompileConfig, type CmamCompileConfig } from "../config/cmam-compile-config";
import { FileSystemCompileArtifactRepository } from "../repositories/file-system-compile-artifact-repository";
import { FileSystemCompileWorkspaceRepository } from "../repositories/file-system-compile-workspace-repository";
import { InMemoryCompileJobRepository } from "../repositories/in-memory-compile-job-repository";

export function createCmamCompileP0(config: CmamCompileConfig = loadCmamCompileConfig()) {
  const jobs = new InMemoryCompileJobRepository();
  const workspaces = new FileSystemCompileWorkspaceRepository(config.workspaceDir);
  const artifacts = new FileSystemCompileArtifactRepository(config.artifactDir);
  const backend = createCompileBackend(config);

  return {
    config,
    backend,
    repositories: {
      jobs,
      workspaces,
      artifacts,
    },
    useCases: {
      createCompileJob: new CreateCompileJobUseCase(jobs, workspaces, artifacts, backend, {
        defaultTimeoutMs: config.defaultTimeoutMs,
      }),
      getCompileJob: new GetCompileJobUseCase(jobs),
      cancelCompileJob: new CancelCompileJobUseCase(jobs, backend),
      downloadCompileArtifact: new DownloadCompileArtifactUseCase(jobs, artifacts),
    },
  };
}
