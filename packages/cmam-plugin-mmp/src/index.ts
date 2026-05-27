import { mkdir, appendFile } from "node:fs/promises";
import { dirname } from "node:path";
import type { CmamHookPayload, CmamWorkspaceHookName, IntegrationPlugin } from "@cmam-editor/cmam-plugin-api";

export type CmamMmpBackend = "stub" | "http";

export interface CmamMmpIntegrationPlugin extends IntegrationPlugin {
  getRecordedHooks(): readonly CmamHookPayload[];
}

export interface CmamMmpIntegrationPluginOptions {
  readonly backend?: CmamMmpBackend;
  readonly stubPath?: string;
}

export interface CmamMmpJsonlEvent {
  readonly ts: string;
  readonly hook: CmamWorkspaceHookName;
  readonly paperId: string;
  readonly teamId: string;
  readonly userId?: string;
  readonly jobId?: string;
  readonly status?: string;
  readonly source: "stub";
}

export function createCmamMmpIntegrationPlugin(
  options: CmamMmpIntegrationPluginOptions = {}
): CmamMmpIntegrationPlugin {
  const backend = options.backend ?? readCmamEnv("CMAM_MMP_BACKEND") ?? "stub";
  if (backend === "http") {
    return createHttpMmpIntegrationPlugin();
  }

  const recordedHooks: CmamHookPayload[] = [];
  const stubPath = options.stubPath ?? readCmamStringEnv("CMAM_MMP_STUB_PATH") ?? "data/cmam-mmp/events.jsonl";

  return {
    kind: "IntegrationPlugin",
    name: "cmam-plugin-mmp-stub",
    registerHooks(bus) {
      const hookNames: readonly CmamWorkspaceHookName[] = ["compile.before", "compile.after", "save.after"];
      for (const hookName of hookNames) {
        bus.on(hookName, async payload => {
          payload.metadata = {
            ...payload.metadata,
            plugin: "cmam-plugin-mmp-stub",
          };
          recordedHooks.push({
            ...payload,
            metadata: { ...payload.metadata },
          });
          await appendMmpEvent(stubPath, hookName, payload);
        });
      }
    },
    getRecordedHooks() {
      return [...recordedHooks];
    },
  };
}

async function appendMmpEvent(path: string, hook: CmamWorkspaceHookName, payload: CmamHookPayload): Promise<void> {
  const event: CmamMmpJsonlEvent = {
    ts: new Date().toISOString(),
    hook,
    paperId: payload.paperId,
    teamId: payload.teamId,
    userId: payload.userId,
    jobId: payload.jobId,
    status: payload.status,
    source: "stub",
  };

  await mkdir(dirname(path), { recursive: true });
  await appendFile(path, `${JSON.stringify(event)}\n`, "utf8");
}

function readCmamEnv(name: string): CmamMmpBackend | undefined {
  const value = readCmamStringEnv(name);
  return value === "http" || value === "stub" ? value : undefined;
}

function readCmamStringEnv(name: string): string | undefined {
  const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
  return env?.[name];
}

export function createHttpMmpIntegrationPlugin(): CmamMmpIntegrationPlugin {
  return {
    kind: "IntegrationPlugin",
    name: "cmam-plugin-mmp-http",
    registerHooks() {
      // CMAMSys MMP HTTP API 尚未上线，P0 只保留切换点。
      throw new Error("CMAM_NOT_IMPLEMENTED_HTTP_MMP_ADAPTER");
    },
    getRecordedHooks() {
      return [];
    },
  };
}
