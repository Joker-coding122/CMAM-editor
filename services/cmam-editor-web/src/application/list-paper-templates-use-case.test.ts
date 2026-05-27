import { describe, expect, it } from "vitest";
import { createCmamPluginRegistry } from "@cmam-editor/cmam-plugin-api";
import { createCmamTemplatesProvider } from "@cmam-editor/cmam-plugin-templates";
import { ListPaperTemplatesUseCase } from "./list-paper-templates-use-case";

describe("ListPaperTemplatesUseCase", () => {
  it("lists templates through the CMAM registry provider boundary", async () => {
    const registry = createCmamPluginRegistry();
    registry.register(createCmamTemplatesProvider());

    const templates = await new ListPaperTemplatesUseCase(registry).execute();

    expect(templates).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ templateId: "cmam-template-cumcm" }),
        expect.objectContaining({ templateId: "cmam-template-mcm" }),
      ])
    );
  });

  it("fails clearly when no template provider is registered", async () => {
    await expect(new ListPaperTemplatesUseCase(createCmamPluginRegistry()).execute()).rejects.toThrow(
      "CMAM_TEMPLATE_PROVIDER_NOT_REGISTERED"
    );
  });
});
