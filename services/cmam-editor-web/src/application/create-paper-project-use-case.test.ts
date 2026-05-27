import { describe, expect, it } from "vitest";
import { createCmamPluginRegistry, type CmamHookBus, type CmamHookHandler, type CmamHookPayload, type CmamWorkspaceHookName } from "@cmam-editor/cmam-plugin-api";
import { createCmamTemplatesProvider } from "@cmam-editor/cmam-plugin-templates";
import { InMemoryPaperProjectRepository } from "../infrastructure/repositories/in-memory-paper-project-repository";
import { InMemoryPaperDocumentContentRepository } from "../infrastructure/repositories/in-memory-paper-document-content-repository";
import { InMemoryPaperTreeRepository } from "../infrastructure/repositories/in-memory-paper-tree-repository";
import { CreatePaperProjectUseCase } from "./create-paper-project-use-case";

class TestHookBus implements CmamHookBus {
  readonly emitted: { readonly name: CmamWorkspaceHookName; readonly payload: CmamHookPayload }[] = [];
  private readonly handlers = new Map<CmamWorkspaceHookName, CmamHookHandler[]>();

  on(name: CmamWorkspaceHookName, handler: CmamHookHandler): void {
    this.handlers.set(name, [...(this.handlers.get(name) ?? []), handler]);
  }

  async emit(name: CmamWorkspaceHookName, payload: CmamHookPayload): Promise<void> {
    this.emitted.push({ name, payload });
    for (const handler of this.handlers.get(name) ?? []) {
      await handler(payload);
    }
  }
}

describe("CreatePaperProjectUseCase", () => {
  it("creates a project and paper tree from a CUMCM template", async () => {
    const registry = createCmamPluginRegistry();
    const projects = new InMemoryPaperProjectRepository();
    const trees = new InMemoryPaperTreeRepository();
    const contents = new InMemoryPaperDocumentContentRepository();
    const hooks = new TestHookBus();
    registry.register(createCmamTemplatesProvider());

    const project = await new CreatePaperProjectUseCase(registry, projects, trees, hooks, contents).execute({
      teamId: "cmam-team-test",
      ownerUserId: "cmam-dev-user",
      title: "CUMCM Draft",
      templateId: "cmam-template-cumcm",
    });
    const tree = await trees.findByPaperId(project.paperId, project.teamId);

    expect(project).toMatchObject({
      paperId: "cmam-paper-cmam-team-test-cumcm-draft-0001",
      teamId: "cmam-team-test",
      ownerUserId: "cmam-dev-user",
      templateId: "cmam-template-cumcm",
      status: "active",
    });
    expect(await projects.findById(project.paperId, project.teamId)).toEqual(project);
    await expect(
      contents.findByPath({
        teamId: project.teamId,
        paperId: project.paperId,
        path: "main.tex",
      })
    ).resolves.toEqual(expect.objectContaining({ content: expect.stringContaining("问题重述") }));
    expect(tree?.root).toEqual(
      expect.objectContaining({
        kind: "document",
        document: expect.objectContaining({
          path: "main.tex",
          language: "latex",
          isRoot: true,
        }),
      })
    );
    expect(hooks.emitted).toEqual([
      expect.objectContaining({
        name: "project.created",
        payload: expect.objectContaining({
          paperId: project.paperId,
          source: "p0",
          metadata: expect.objectContaining({
            templateId: "cmam-template-cumcm",
            competitionKind: "cumcm",
          }),
        }),
      }),
    ]);
  });

  it("fails clearly for an unknown template id", async () => {
    const registry = createCmamPluginRegistry();
    registry.register(createCmamTemplatesProvider());

    await expect(
      new CreatePaperProjectUseCase(
        registry,
        new InMemoryPaperProjectRepository(),
        new InMemoryPaperTreeRepository(),
        new TestHookBus()
      ).execute({
        teamId: "cmam-team-test",
        ownerUserId: "cmam-dev-user",
        title: "Missing Template",
        templateId: "cmam-template-missing",
      })
    ).rejects.toThrow("CMAM_TEMPLATE_NOT_FOUND");
  });
});
