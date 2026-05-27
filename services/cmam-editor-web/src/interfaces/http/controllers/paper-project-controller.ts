import type { CreatePaperProjectUseCase } from "../../../application/create-paper-project-use-case";
import type { ListPaperProjectsUseCase } from "../../../application/list-paper-projects-use-case";
import { createPaperProjectBodySchema, serializeProject } from "../cmam-editor-web-dto";

export interface PaperProjectControllerDeps {
  readonly createPaperProject: CreatePaperProjectUseCase;
  readonly listPaperProjects: ListPaperProjectsUseCase;
}

export class PaperProjectController {
  constructor(private readonly deps: PaperProjectControllerDeps) {}

  async list(input: { readonly teamId: string; readonly userId: string }) {
    const projects = await this.deps.listPaperProjects.execute(input);
    return { projects: projects.map(serializeProject) };
  }

  async create(input: { readonly teamId: string; readonly userId: string; readonly body: unknown }) {
    const body = createPaperProjectBodySchema.parse(input.body);
    const project = await this.deps.createPaperProject.execute({
      teamId: input.teamId,
      ownerUserId: input.userId,
      title: body.title,
      templateId: body.templateId,
    });
    return { project: serializeProject(project) };
  }
}
