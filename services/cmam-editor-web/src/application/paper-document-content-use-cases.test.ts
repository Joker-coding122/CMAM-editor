import { describe, expect, it } from "vitest";
import { createCmamPluginRegistry, type CmamHookBus, type CmamHookHandler, type CmamHookPayload, type CmamWorkspaceHookName } from "@cmam-editor/cmam-plugin-api";
import { createCmamTemplatesProvider } from "@cmam-editor/cmam-plugin-templates";
import { CreatePaperProjectUseCase } from "./create-paper-project-use-case";
import { GetPaperDocumentContentUseCase } from "./get-paper-document-content-use-case";
import { ListPaperDocumentContentsUseCase } from "./list-paper-document-contents-use-case";
import { UpdatePaperDocumentContentUseCase } from "./update-paper-document-content-use-case";
import { InMemoryPaperDocumentContentRepository } from "../infrastructure/repositories/in-memory-paper-document-content-repository";
import { InMemoryPaperProjectRepository } from "../infrastructure/repositories/in-memory-paper-project-repository";
import { InMemoryPaperTreeRepository } from "../infrastructure/repositories/in-memory-paper-tree-repository";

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

describe("paper document content use cases", () => {
  it("persists template content, reads it, updates it, and lists compile files", async () => {
    const registry = createCmamPluginRegistry();
    registry.register(createCmamTemplatesProvider());
    const projects = new InMemoryPaperProjectRepository();
    const trees = new InMemoryPaperTreeRepository();
    const contents = new InMemoryPaperDocumentContentRepository();
    const hooks = new TestHookBus();

    const project = await new CreatePaperProjectUseCase(registry, projects, trees, hooks, contents).execute({
      teamId: "cmam-dev-team",
      ownerUserId: "cmam-dev-user",
      title: "CUMCM Content",
      templateId: "cmam-template-cumcm",
    });

    const initial = await new GetPaperDocumentContentUseCase(projects, trees, contents).execute({
      teamId: project.teamId,
      paperId: project.paperId,
      path: "main.tex",
    });
    expect(initial.content).toContain("问题重述");

    const updated = await new UpdatePaperDocumentContentUseCase(projects, trees, contents, hooks).execute({
      teamId: project.teamId,
      paperId: project.paperId,
      userId: "cmam-dev-user",
      path: "main.tex",
      content: "CMAM updated content",
    });
    expect(updated.content).toBe("CMAM updated content");

    const files = await new ListPaperDocumentContentsUseCase(projects, contents).execute({
      teamId: project.teamId,
      paperId: project.paperId,
    });
    expect(files).toEqual([expect.objectContaining({ path: "main.tex", content: "CMAM updated content" })]);
    expect(hooks.emitted).toEqual(
      expect.arrayContaining([expect.objectContaining({ name: "save.after" })])
    );
  });
});
