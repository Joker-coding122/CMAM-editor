import type { PaperProjectRepository } from "../domain/repositories/paper-project-repository";
import type { CmamProject, CmamTeamId, CmamUserId } from "../domain/paper-project";

export interface ListPaperProjectsInput {
  readonly teamId: CmamTeamId;
  readonly userId: CmamUserId;
}

export class ListPaperProjectsUseCase {
  constructor(private readonly projects: PaperProjectRepository) {}

  async execute(input: ListPaperProjectsInput): Promise<readonly CmamProject[]> {
    void input.userId;
    return this.projects.listByTeam(input.teamId);
  }
}
