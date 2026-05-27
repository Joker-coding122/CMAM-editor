import type { ListPaperTemplatesUseCase } from "../../../application/list-paper-templates-use-case";
import { serializeTemplate } from "../cmam-editor-web-dto";

export class PaperTemplateController {
  constructor(private readonly listPaperTemplates: ListPaperTemplatesUseCase) {}

  async list() {
    const templates = await this.listPaperTemplates.execute();
    return { templates: templates.map(serializeTemplate) };
  }
}
