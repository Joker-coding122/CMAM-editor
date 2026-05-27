import type { CmamHookBus } from "../infrastructure/events/cmam-event-bus";
import type { CmamPaperDocumentContent, PaperDocumentContentRepository } from "../domain/repositories/paper-document-content-repository";
import type { PaperProjectRepository } from "../domain/repositories/paper-project-repository";
import type { PaperTreeRepository } from "../domain/repositories/paper-tree-repository";
import { assertPaperDocumentPath } from "./get-paper-document-content-use-case";

export interface UpdatePaperDocumentContentInput {
  readonly teamId: string;
  readonly paperId: string;
  readonly userId: string;
  readonly path: string;
  readonly content: string;
}

export class UpdatePaperDocumentContentUseCase {
  constructor(
    private readonly projects: PaperProjectRepository,
    private readonly trees: PaperTreeRepository,
    private readonly contents: PaperDocumentContentRepository,
    private readonly hooks: CmamHookBus
  ) {}

  async execute(input: UpdatePaperDocumentContentInput): Promise<CmamPaperDocumentContent> {
    await assertPaperDocumentPath(this.projects, this.trees, input);
    const saved = {
      teamId: input.teamId,
      paperId: input.paperId,
      path: input.path,
      content: input.content,
      updatedAt: new Date(),
    };
    await this.contents.save(saved);
    await this.hooks.emit("save.after", {
      paperId: input.paperId,
      teamId: input.teamId,
      userId: input.userId,
      source: "p0",
      metadata: { path: input.path },
    });
    return saved;
  }
}
