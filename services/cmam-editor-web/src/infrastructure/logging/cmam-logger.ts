import pino from "pino";

export function createCmamEditorWebLogger() {
  return pino({
    name: "cmam-editor-web",
    base: { service: "cmam-editor-web" },
  });
}

export type CmamEditorWebLogger = ReturnType<typeof createCmamEditorWebLogger>;
