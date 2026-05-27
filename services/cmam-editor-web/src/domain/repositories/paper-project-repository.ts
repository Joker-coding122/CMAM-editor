import type { CmamProject, CmamProjectId, CmamTeamId } from "../paper-project";

export interface PaperProjectRepository {
  listByTeam(teamId: CmamTeamId): Promise<readonly CmamProject[]>;
  findById(paperId: CmamProjectId, teamId: CmamTeamId): Promise<CmamProject | null>;
  save(project: CmamProject): Promise<void>;
}
