import type { CmamPaperDocumentContent, PaperDocumentContentRepository } from "../domain/repositories/paper-document-content-repository";
import type { PaperProjectRepository } from "../domain/repositories/paper-project-repository";

export interface ListPaperDocumentContentsInput {
  readonly teamId: string;
  readonly paperId: string;
}

export class ListPaperDocumentContentsUseCase {
  constructor(
    private readonly projects: PaperProjectRepository,
    private readonly contents: PaperDocumentContentRepository
  ) {}

  async execute(input: ListPaperDocumentContentsInput): Promise<readonly CmamPaperDocumentContent[]> {
    const project = await this.projects.findById(input.paperId, input.teamId);
    if (!project) {
      throw new Error("CMAM_PAPER_NOT_FOUND");
    }
    return this.contents.listByPaper(input);
  }
}
