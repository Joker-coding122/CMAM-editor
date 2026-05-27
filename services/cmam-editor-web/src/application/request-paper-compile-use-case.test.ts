import { describe, expect, it } from "vitest";
import { RequestPaperCompileUseCase } from "./request-paper-compile-use-case";
import type { CmamProject } from "../domain/paper-project";
import { InMemoryCmamHookBus, type CmamWorkspaceHookName } from "../infrastructure/events/cmam-event-bus";
import { StubCmamCompileGateway } from "../infrastructure/gateways/stub-cmam-compile-gateway";
import { InMemoryPaperProjectRepository } from "../infrastructure/repositories/in-memory-paper-project-repository";

describe("RequestPaperCompileUseCase", () => {
  it("returns a stub PDF artifact and emits compile hooks in order", async () => {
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
    const hooks = new InMemoryCmamHookBus();
    const events: CmamWorkspaceHookName[] = [];
    hooks.on("compile.before", () => {
      events.push("compile.before");
    });
    hooks.on("compile.after", payload => {
      events.push("compile.after");
      expect(payload.status).toBe("success");
      expect(payload.jobId).toContain("cmam-compile-paper-a");
    });

    const useCase = new RequestPaperCompileUseCase(
      new InMemoryPaperProjectRepository([project]),
      new StubCmamCompileGateway(),
      hooks
    );

    const job = await useCase.execute({
      paperId: "paper-a",
      teamId: "team-a",
      userId: "cmam-dev-user",
      rootDocumentId: "doc-main",
    });

    expect(job.status).toBe("success");
    expect(job.artifacts).toContainEqual(
      expect.objectContaining({
        artifactName: "output.pdf",
        mediaType: "application/pdf",
      })
    );
    expect(events).toEqual(["compile.before", "compile.after"]);
  });
});
