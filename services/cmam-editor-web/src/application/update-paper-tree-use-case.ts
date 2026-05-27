import type { CmamPaperTree } from "../domain/paper-tree";

export interface UpdatePaperTreeInput {
  readonly paperId: string;
  readonly teamId: string;
  readonly userId: string;
  readonly operation: "create-document" | "create-folder" | "rename-node" | "move-node" | "delete-node";
}

export class UpdatePaperTreeUseCase {
  async execute(_input: UpdatePaperTreeInput): Promise<CmamPaperTree> {
    throw new Error("CMAM_NOT_IMPLEMENTED_UPDATE_PAPER_TREE");
  }
}
