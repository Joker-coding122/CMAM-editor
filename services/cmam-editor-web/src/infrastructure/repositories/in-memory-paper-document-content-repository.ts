import type {
  CmamPaperDocumentContent,
  PaperDocumentContentRepository,
} from "../../domain/repositories/paper-document-content-repository";

export class InMemoryPaperDocumentContentRepository implements PaperDocumentContentRepository {
  private readonly contents = new Map<string, CmamPaperDocumentContent>();

  constructor(initialContents: readonly CmamPaperDocumentContent[] = []) {
    for (const content of initialContents) {
      this.contents.set(this.key(content.teamId, content.paperId, content.path), content);
    }
  }

  async findByPath(input: {
    readonly teamId: string;
    readonly paperId: string;
    readonly path: string;
  }): Promise<CmamPaperDocumentContent | null> {
    return this.contents.get(this.key(input.teamId, input.paperId, input.path)) ?? null;
  }

  async listByPaper(input: {
    readonly teamId: string;
    readonly paperId: string;
  }): Promise<readonly CmamPaperDocumentContent[]> {
    return [...this.contents.values()]
      .filter(content => content.teamId === input.teamId && content.paperId === input.paperId)
      .sort((left, right) => left.path.localeCompare(right.path));
  }

  async save(content: CmamPaperDocumentContent): Promise<void> {
    this.contents.set(this.key(content.teamId, content.paperId, content.path), content);
  }

  private key(teamId: string, paperId: string, path: string): string {
    return `${teamId}:${paperId}:${path}`;
  }
}
