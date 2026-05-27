import { mkdtemp, readFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { describe, expect, it } from "vitest";
import { createCmamMmpIntegrationPlugin, createHttpMmpIntegrationPlugin } from "./index";
import type { CmamHookBus, CmamHookHandler, CmamHookPayload, CmamWorkspaceHookName } from "@cmam-editor/cmam-plugin-api";

class TestHookBus implements CmamHookBus {
  private readonly handlers = new Map<CmamWorkspaceHookName, CmamHookHandler[]>();

  on(name: CmamWorkspaceHookName, handler: CmamHookHandler): void {
    this.handlers.set(name, [...(this.handlers.get(name) ?? []), handler]);
  }

  async emit(name: CmamWorkspaceHookName, payload: CmamHookPayload): Promise<void> {
    for (const handler of this.handlers.get(name) ?? []) {
      await handler(payload);
    }
  }
}

describe("createCmamMmpIntegrationPlugin", () => {
  it("registers P0 hook handlers, records metadata, and appends JSONL", async () => {
    const dir = await mkdtemp(join(tmpdir(), "cmam-mmp-"));
    const stubPath = join(dir, "events.jsonl");
    const bus = new TestHookBus();
    const plugin = createCmamMmpIntegrationPlugin({ stubPath });
    plugin.registerHooks(bus);

    const payload: CmamHookPayload = {
      paperId: "cmam-paper-test",
      teamId: "cmam-team-test",
      source: "p0",
    };
    await bus.emit("compile.before", payload);
    await bus.emit("compile.after", {
      ...payload,
      jobId: "cmam-job-test",
      status: "success",
    });

    expect(plugin.kind).toBe("IntegrationPlugin");
    expect(plugin.name).toBe("cmam-plugin-mmp-stub");
    expect(payload.metadata).toMatchObject({ plugin: "cmam-plugin-mmp-stub" });
    expect(plugin.getRecordedHooks()).toHaveLength(2);

    const lines = (await readFile(stubPath, "utf8")).trim().split("\n");
    expect(lines).toHaveLength(2);
    expect(lines.map(line => JSON.parse(line))).toEqual([
      expect.objectContaining({
        hook: "compile.before",
        paperId: "cmam-paper-test",
        teamId: "cmam-team-test",
        source: "stub",
      }),
      expect.objectContaining({
        hook: "compile.after",
        jobId: "cmam-job-test",
        status: "success",
        source: "stub",
      }),
    ]);
  });

  it("keeps the HTTP MMP adapter as NotImplemented", () => {
    expect(() => createHttpMmpIntegrationPlugin().registerHooks(new TestHookBus())).toThrow(
      "CMAM_NOT_IMPLEMENTED_HTTP_MMP_ADAPTER"
    );
  });
});
