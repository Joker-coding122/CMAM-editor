import type { CmamPaperTree } from "../../domain/paper-tree";
import type { PaperTreeRepository } from "../../domain/repositories/paper-tree-repository";

export class InMemoryPaperTreeRepository implements PaperTreeRepository {
  private readonly trees = new Map<string, CmamPaperTree>();

  constructor(initialTrees: readonly { readonly tree: CmamPaperTree; readonly teamId: string }[] = []) {
    for (const item of initialTrees) {
      this.trees.set(this.key(item.tree.paperId, item.teamId), item.tree);
    }
  }

  async findByPaperId(paperId: string, teamId: string): Promise<CmamPaperTree | null> {
    return this.trees.get(this.key(paperId, teamId)) ?? null;
  }

  async save(tree: CmamPaperTree, teamId: string): Promise<void> {
    this.trees.set(this.key(tree.paperId, teamId), tree);
  }

  private key(paperId: string, teamId: string): string {
    return `${teamId}:${paperId}`;
  }
}
