import type { IntegrationPlugin } from "@cmam-editor/cmam-plugin-api";

export const cmamPluginAiPlaceholder = {
  name: "cmam-plugin-ai",
  ownership: "plugin",
  prompt: "Prompt 5",
  status: "placeholder",
} as const;

export function createCmamAiPlaceholderPlugin(): IntegrationPlugin {
  return {
    kind: "IntegrationPlugin",
    name: "cmam-plugin-ai-placeholder",
    registerHooks(bus) {
      bus.on("ui.toolbar", payload => {
        payload.metadata = {
          ...payload.metadata,
          plugin: "cmam-plugin-ai",
          status: "placeholder",
        };
      });
    },
  };
}
