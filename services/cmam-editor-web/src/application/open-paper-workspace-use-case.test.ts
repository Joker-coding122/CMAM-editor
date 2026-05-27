import { describe, expect, it } from "vitest";
import { OpenPaperWorkspaceUseCase } from "./open-paper-workspace-use-case";
import type { BrandingProvider } from "@cmam-editor/cmam-plugin-api";
import type { CmamProject } from "../domain/paper-project";
import type { CmamPaperTree } from "../domain/paper-tree";
import { InMemoryCmamHookBus, type CmamWorkspaceHookName } from "../infrastructure/events/cmam-event-bus";
import { StubCmamCollabGateway } from "../infrastructure/gateways/stub-cmam-collab-gateway";
import { StubCmamHistoryGateway } from "../infrastructure/gateways/cmam-history-gateway";
import { InMemoryPaperProjectRepository } from "../infrastructure/repositories/in-memory-paper-project-repository";
import { InMemoryPaperTreeRepository } from "../infrastructure/repositories/in-memory-paper-tree-repository";

describe("OpenPaperWorkspaceUseCase", () => {
  it("returns a P0 workspace DTO and emits the toolbar hook", async () => {
    const now = new Date("2026-05-27T00:00:00.000Z");
    const project: CmamProject = {
      paperId: "paper-a",
      teamId: "team-a",
      title: "Paper A",
      ownerUserId: "cmam-dev-user",
      status: "active",
      createdAt: now,
      updatedAt: now,
    };
    const tree: CmamPaperTree = {
      paperId: "paper-a",
      root: {
        kind: "document",
        nodeId: "node-main",
        document: {
          documentId: "doc-main",
          paperId: "paper-a",
          path: "main.tex",
          title: "main.tex",
          language: "latex",
          isRoot: true,
          updatedAt: now,
        },
      },
    };
    const hooks = new InMemoryCmamHookBus();
    const events: CmamWorkspaceHookName[] = [];
    hooks.on("ui.toolbar", payload => {
      events.push("ui.toolbar");
      expect(payload.metadata).toMatchObject({ toolbar: "writer-latex" });
    });
    const branding: BrandingProvider = {
      kind: "BrandingProvider",
      name: "cmam-test-branding",
      async resolveBranding() {
        return {
          productName: "CMAM Test",
          logoText: "CT",
          primaryColor: "#0f766e",
        };
      },
    };

    const useCase = new OpenPaperWorkspaceUseCase(
      new InMemoryPaperProjectRepository([project]),
      new InMemoryPaperTreeRepository([{ teamId: "team-a", tree }]),
      new StubCmamCollabGateway(),
      new StubCmamHistoryGateway(),
      hooks,
      branding
    );

    const workspace = await useCase.execute({
      paperId: "paper-a",
      teamId: "team-a",
      userId: "cmam-dev-user",
    });

    expect(workspace.project.paperId).toBe("paper-a");
    expect(workspace.tree.root.kind).toBe("document");
    expect(workspace.branding).toMatchObject({
      productName: "CMAM Test",
      logoText: "CT",
      primaryColor: "#0f766e",
    });
    expect(workspace.collab.enabled).toBe(false);
    expect(workspace.compileEndpoint).toBe("/api/cmam/papers/paper-a/compile-jobs");
    expect(events).toEqual(["ui.toolbar"]);
  });
});
