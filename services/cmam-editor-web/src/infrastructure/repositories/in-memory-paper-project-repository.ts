import type { CmamProject, CmamTeamId } from "../../domain/paper-project";
import type { PaperProjectRepository } from "../../domain/repositories/paper-project-repository";

export class InMemoryPaperProjectRepository implements PaperProjectRepository {
  private readonly projects = new Map<string, CmamProject>();

  constructor(initialProjects: readonly CmamProject[] = []) {
    for (const project of initialProjects) {
      this.projects.set(this.key(project.paperId, project.teamId), project);
    }
  }

  async listByTeam(teamId: CmamTeamId): Promise<readonly CmamProject[]> {
    return [...this.projects.values()].filter(project => project.teamId === teamId);
  }

  async findById(paperId: string, teamId: string): Promise<CmamProject | null> {
    return this.projects.get(this.key(paperId, teamId)) ?? null;
  }

  async save(project: CmamProject): Promise<void> {
    this.projects.set(this.key(project.paperId, project.teamId), project);
  }

  private key(paperId: string, teamId: string): string {
    return `${teamId}:${paperId}`;
  }
}
