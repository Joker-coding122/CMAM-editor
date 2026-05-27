import type { CmamPaperTree } from "../paper-tree";
import type { CmamProjectId, CmamTeamId } from "../paper-project";

export interface PaperTreeRepository {
  findByPaperId(paperId: CmamProjectId, teamId: CmamTeamId): Promise<CmamPaperTree | null>;
  save(tree: CmamPaperTree, teamId: CmamTeamId): Promise<void>;
}
