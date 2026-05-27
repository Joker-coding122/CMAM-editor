import { resolve } from "node:path";
import { z } from "zod";
import { isCmamEngineKind, type CmamEngineKind } from "../../domain/compile-engine";

export type CmamCompileBackendKind = "local" | "docker";

export interface CmamCompileConfig {
  readonly backend: CmamCompileBackendKind;
  readonly workspaceDir: string;
  readonly artifactDir: string;
  readonly defaultTimeoutMs: number;
  readonly allowedEngines: readonly CmamEngineKind[];
  readonly texBinDir?: string;
  readonly dockerImage: string;
  readonly dockerPlatform: string;
  readonly dockerNetwork: string;
  readonly dockerMemory?: string;
  readonly dockerCpus?: string;
  readonly dockerWorkdir: string;
}

const envSchema = z.object({
  CMAM_COMPILE_BACKEND: z.enum(["local", "docker"]).default("local"),
  CMAM_COMPILE_WORKSPACE_DIR: z.string().optional(),
  CMAM_COMPILE_ARTIFACT_DIR: z.string().optional(),
  CMAM_COMPILE_TIMEOUT_MS: z.coerce.number().int().positive().default(60000),
  CMAM_COMPILE_ENGINES: z.string().default("pdflatex xelatex tectonic"),
  CMAM_COMPILE_TEX_BIN_DIR: z.string().optional(),
  CMAM_COMPILE_DOCKER_IMAGE: z.string().default("cmam-tex:dev"),
  CMAM_COMPILE_DOCKER_PLATFORM: z.string().default("linux/amd64"),
  CMAM_COMPILE_DOCKER_NETWORK: z.string().default("none"),
  CMAM_COMPILE_DOCKER_MEMORY: z.string().optional(),
  CMAM_COMPILE_DOCKER_CPUS: z.string().optional(),
  CMAM_COMPILE_DOCKER_WORKDIR: z.string().default("/work"),
});

export function loadCmamCompileConfig(env: NodeJS.ProcessEnv = process.env): CmamCompileConfig {
  const parsed = envSchema.parse(env);
  const allowedEngines = parsed.CMAM_COMPILE_ENGINES.split(/[,\s]+/)
    .map(engine => engine.trim())
    .filter(Boolean);

  const invalidEngine = allowedEngines.find(engine => !isCmamEngineKind(engine));
  if (invalidEngine) {
    throw new Error(`CMAM_COMPILE_ENGINE_UNSUPPORTED:${invalidEngine}`);
  }

  return {
    backend: parsed.CMAM_COMPILE_BACKEND,
    workspaceDir: resolve(parsed.CMAM_COMPILE_WORKSPACE_DIR ?? "data/cmam-compile/workspaces"),
    artifactDir: resolve(parsed.CMAM_COMPILE_ARTIFACT_DIR ?? "data/cmam-compile/artifacts"),
    defaultTimeoutMs: parsed.CMAM_COMPILE_TIMEOUT_MS,
    allowedEngines: allowedEngines as CmamEngineKind[],
    texBinDir: parsed.CMAM_COMPILE_TEX_BIN_DIR,
    dockerImage: parsed.CMAM_COMPILE_DOCKER_IMAGE,
    dockerPlatform: parsed.CMAM_COMPILE_DOCKER_PLATFORM,
    dockerNetwork: parsed.CMAM_COMPILE_DOCKER_NETWORK,
    dockerMemory: parsed.CMAM_COMPILE_DOCKER_MEMORY,
    dockerCpus: parsed.CMAM_COMPILE_DOCKER_CPUS,
    dockerWorkdir: parsed.CMAM_COMPILE_DOCKER_WORKDIR,
  };
}
