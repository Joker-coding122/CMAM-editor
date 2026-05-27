import type { GetPaperDocumentContentUseCase } from "../../../application/get-paper-document-content-use-case";
import type { UpdatePaperDocumentContentUseCase } from "../../../application/update-paper-document-content-use-case";
import { serializeDocumentContent, updateDocumentContentBodySchema } from "../cmam-editor-web-dto";

export class PaperDocumentContentController {
  constructor(
    private readonly getPaperDocumentContent: GetPaperDocumentContentUseCase,
    private readonly updatePaperDocumentContent: UpdatePaperDocumentContentUseCase
  ) {}

  async get(input: { readonly teamId: string; readonly paperId: string; readonly path: string }) {
    const content = await this.getPaperDocumentContent.execute(input);
    return { documentContent: serializeDocumentContent(content) };
  }

  async update(input: {
    readonly teamId: string;
    readonly paperId: string;
    readonly userId: string;
    readonly path: string;
    readonly body: unknown;
  }) {
    const body = updateDocumentContentBodySchema.parse(input.body);
    const content = await this.updatePaperDocumentContent.execute({
      teamId: input.teamId,
      paperId: input.paperId,
      userId: input.userId,
      path: input.path,
      content: body.content,
    });
    return { documentContent: serializeDocumentContent(content) };
  }
}
