import { describe, expect, it } from "vitest";
import { createCmamPluginRegistry } from "@cmam-editor/cmam-plugin-api";
import { createCmamTemplatesProvider } from "@cmam-editor/cmam-plugin-templates";
import { LocalInProcessCmamCompileGateway, type CmamCompileRuntime } from "./local-in-process-cmam-compile-gateway";
import { InMemoryPaperDocumentContentRepository } from "../repositories/in-memory-paper-document-content-repository";
import { InMemoryPaperProjectRepository } from "../repositories/in-memory-paper-project-repository";
import { InMemoryPaperTreeRepository } from "../repositories/in-memory-paper-tree-repository";

describe("LocalInProcessCmamCompileGateway", () => {
  it("collects paper files, resolves documentId root, infers CUMCM engine, and maps artifacts", async () => {
    const registry = createCmamPluginRegistry();
    registry.register(createCmamTemplatesProvider());
    const now = new Date();
    const projects = new InMemoryPaperProjectRepository([
      {
        paperId: "cmam-paper-gateway",
        teamId: "cmam-dev-team",
        title: "Gateway",
        ownerUserId: "cmam-dev-user",
        status: "active",
        templateId: "cmam-template-cumcm",
        createdAt: now,
        updatedAt: now,
      },
    ]);
    const trees = new InMemoryPaperTreeRepository([
      {
        teamId: "cmam-dev-team",
        tree: {
          paperId: "cmam-paper-gateway",
          root: {
            kind: "document",
            nodeId: "cmam-node-main",
            document: {
              documentId: "cmam-doc-main",
              paperId: "cmam-paper-gateway",
              path: "main.tex",
              title: "main.tex",
              language: "latex",
              isRoot: true,
              updatedAt: now,
            },
          },
        },
      },
    ]);
    const contents = new InMemoryPaperDocumentContentRepository([
      {
        teamId: "cmam-dev-team",
        paperId: "cmam-paper-gateway",
        path: "main.tex",
        content: "CMAM",
        updatedAt: now,
      },
    ]);
    let capturedInput: unknown;
    const runtime = {
      config: { defaultTimeoutMs: 60000 },
      useCases: {
        createCompileJob: {
          async execute(input: unknown) {
            capturedInput = input;
            return {
              jobId: "cmam-compile-job-test",
              paperId: "cmam-paper-gateway",
              teamId: "cmam-dev-team",
              requestedBy: "cmam-dev-user",
              rootDocumentId: "main.tex",
              engine: "xelatex",
              status: "success",
              artifacts: [
                {
                  artifactName: "output.pdf",
                  mediaType: "application/pdf",
                  downloadPath: "/v1/papers/cmam-paper-gateway/compile-jobs/cmam-compile-job-test/artifacts/output.pdf",
                  sizeBytes: 12,
                  sha256: "abc",
                },
              ],
              requestedAt: now,
              finishedAt: now,
            };
          },
        },
        getCompileJob: { execute: async () => undefined },
        downloadCompileArtifact: { execute: async () => undefined },
      },
    } as unknown as CmamCompileRuntime;

    const job = await new LocalInProcessCmamCompileGateway({
      registry,
      projects,
      trees,
      contents,
      compileRuntime: runtime,
    }).requestCompile({
      paperId: "cmam-paper-gateway",
      teamId: "cmam-dev-team",
      userId: "cmam-dev-user",
      rootDocumentId: "cmam-doc-main",
    });

    expect(capturedInput).toEqual(
      expect.objectContaining({
        rootDocumentId: "main.tex",
        engine: "xelatex",
        files: [{ path: "main.tex", content: "CMAM" }],
      })
    );
    expect(job.artifacts[0]?.downloadPath).toBe(
      "/api/cmam/papers/cmam-paper-gateway/compile-jobs/cmam-compile-job-test/artifacts/output.pdf"
    );
  });
});
