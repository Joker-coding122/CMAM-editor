import { describe, expect, it } from "vitest";
import { createCmamTemplatesProvider } from "./index";

describe("createCmamTemplatesProvider", () => {
  it("lists all Prompt 5 P0 templates", async () => {
    const provider = createCmamTemplatesProvider();
    const templates = await provider.listTemplates();

    expect(templates).toHaveLength(5);
    expect(templates.map(template => template.templateId)).toEqual([
      "cmam-template-blank",
      "cmam-template-mcm",
      "cmam-template-icm",
      "cmam-template-cumcm",
      "cmam-template-school",
    ]);
    expect(provider.kind).toBe("TemplateProvider");
  });

  it("resolves each template by id with a root main.tex file", async () => {
    const provider = createCmamTemplatesProvider();

    for (const id of [
      "cmam-template-blank",
      "cmam-template-mcm",
      "cmam-template-icm",
      "cmam-template-cumcm",
      "cmam-template-school",
    ]) {
      const template = await provider.getTemplate(id);

      expect(template).toEqual(expect.objectContaining({ templateId: id }));
      expect(template?.files).toEqual(
        expect.arrayContaining([expect.objectContaining({ path: "main.tex", isRoot: true })])
      );
    }
  });
});
