import { describe, expect, it } from "vitest";
import { cmamPluginAiPlaceholder, createCmamAiPlaceholderPlugin } from "./index";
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

describe("cmamPluginAiPlaceholder", () => {
  it("stays a Prompt 5 placeholder without adding an extension point", () => {
    expect(cmamPluginAiPlaceholder).toEqual(
      expect.objectContaining({
        name: "cmam-plugin-ai",
        ownership: "plugin",
        status: "placeholder",
      })
    );
  });

  it("registers as an IntegrationPlugin and annotates toolbar metadata", async () => {
    const bus = new TestHookBus();
    const plugin = createCmamAiPlaceholderPlugin();
    const payload: CmamHookPayload = {
      paperId: "cmam-paper-test",
      teamId: "cmam-team-test",
      source: "p0",
      metadata: {
        toolbar: "writer-latex",
      },
    };

    plugin.registerHooks(bus);
    await bus.emit("ui.toolbar", payload);

    expect(plugin.kind).toBe("IntegrationPlugin");
    expect(payload.metadata).toEqual(
      expect.objectContaining({
        toolbar: "writer-latex",
        plugin: "cmam-plugin-ai",
        status: "placeholder",
      })
    );
  });
});
