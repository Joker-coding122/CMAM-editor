import { describe, expect, it } from "vitest";
import { ListPaperProjectsUseCase } from "./list-paper-projects-use-case";
import type { CmamProject } from "../domain/paper-project";
import { InMemoryPaperProjectRepository } from "../infrastructure/repositories/in-memory-paper-project-repository";

function makeProject(paperId: string, teamId: string): CmamProject {
  const now = new Date("2026-05-27T00:00:00.000Z");
  return {
    paperId,
    teamId,
    title: `${paperId} title`,
    ownerUserId: "cmam-dev-user",
    status: "active",
    createdAt: now,
    updatedAt: now,
  };
}

describe("ListPaperProjectsUseCase", () => {
  it("returns only papers for the requested CMAM team", async () => {
    const useCase = new ListPaperProjectsUseCase(
      new InMemoryPaperProjectRepository([
        makeProject("paper-a", "team-a"),
        makeProject("paper-b", "team-b"),
        makeProject("paper-c", "team-a"),
      ])
    );

    const projects = await useCase.execute({
      teamId: "team-a",
      userId: "cmam-dev-user",
    });

    expect(projects.map(project => project.paperId)).toEqual(["paper-a", "paper-c"]);
    expect(projects[0]).toMatchObject({
      paperId: "paper-a",
      teamId: "team-a",
      status: "active",
    });
    expect(projects[0]?.createdAt).toBeInstanceOf(Date);
    expect(projects[0]?.updatedAt).toBeInstanceOf(Date);
  });
});
