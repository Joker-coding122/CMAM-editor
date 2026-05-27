import type { CmamPaperTemplate, CmamPluginRegistry } from "@cmam-editor/cmam-plugin-api";

export class ListPaperTemplatesUseCase {
  constructor(private readonly registry: CmamPluginRegistry) {}

  async execute(): Promise<readonly CmamPaperTemplate[]> {
    const provider = this.registry.getFirst("TemplateProvider");
    if (!provider) {
      throw new Error("CMAM_TEMPLATE_PROVIDER_NOT_REGISTERED");
    }

    return provider.listTemplates();
  }
}
