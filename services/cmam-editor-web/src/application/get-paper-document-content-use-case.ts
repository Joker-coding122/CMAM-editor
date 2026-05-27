import type { CmamPaperDocumentContent, PaperDocumentContentRepository } from "../domain/repositories/paper-document-content-repository";
import type { PaperProjectRepository } from "../domain/repositories/paper-project-repository";
import type { PaperTreeRepository } from "../domain/repositories/paper-tree-repository";
import type { CmamPaperTreeNode } from "../domain/paper-tree";

export interface GetPaperDocumentContentInput {
  readonly teamId: string;
  readonly paperId: string;
  readonly path: string;
}

export class GetPaperDocumentContentUseCase {
  constructor(
    private readonly projects: PaperProjectRepository,
    private readonly trees: PaperTreeRepository,
    private readonly contents: PaperDocumentContentRepository
  ) {}

  async execute(input: GetPaperDocumentContentInput): Promise<CmamPaperDocumentContent> {
    await assertPaperDocumentPath(this.projects, this.trees, input);
    const content = await this.contents.findByPath(input);
    if (!content) {
      throw new Error("CMAM_DOCUMENT_CONTENT_NOT_FOUND");
    }
    return content;
  }
}

export async function assertPaperDocumentPath(
  projects: PaperProjectRepository,
  trees: PaperTreeRepository,
  input: GetPaperDocumentContentInput
): Promise<void> {
  const project = await projects.findById(input.paperId, input.teamId);
  if (!project) {
    throw new Error("CMAM_PAPER_NOT_FOUND");
  }

  const tree = await trees.findByPaperId(input.paperId, input.teamId);
  if (!tree || !findDocumentNodeByPath(tree.root, input.path)) {
    throw new Error("CMAM_DOCUMENT_NOT_FOUND");
  }
}

export function findDocumentNodeByPath(node: CmamPaperTreeNode, path: string): CmamPaperTreeNode | undefined {
  if (node.kind === "document" && node.document.path === path) {
    return node;
  }
  if (node.kind === "folder") {
    return node.children.map(child => findDocumentNodeByPath(child, path)).find(Boolean);
  }
  return undefined;
}
