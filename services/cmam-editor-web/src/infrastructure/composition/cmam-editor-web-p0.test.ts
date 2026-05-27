import { mkdtemp, readFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createCmamEditorWebP0 } from "./cmam-editor-web-p0";

describe("createCmamEditorWebP0", () => {
  let previousMmpStubPath: string | undefined;

  beforeEach(() => {
    previousMmpStubPath = process.env.CMAM_MMP_STUB_PATH;
  });

  afterEach(() => {
    if (previousMmpStubPath === undefined) {
      delete process.env.CMAM_MMP_STUB_PATH;
    } else {
      process.env.CMAM_MMP_STUB_PATH = previousMmpStubPath;
    }
  });

  it("registers P0 plugins and keeps the list-open-compile flow", async () => {
    const dir = await mkdtemp(join(tmpdir(), "cmam-web-mmp-"));
    const mmpStubPath = join(dir, "events.jsonl");
    process.env.CMAM_MMP_STUB_PATH = mmpStubPath;
    const app = createCmamEditorWebP0();

    expect(new Set(app.registry.list().map(extension => extension.kind))).toEqual(
      new Set([
        "CompileBackend",
        "TemplateProvider",
        "IntegrationPlugin",
        "AuthProvider",
        "AssetProvider",
        "BrandingProvider",
      ])
    );
    expect(app.registry.listByKind("IntegrationPlugin")).toHaveLength(2);
    expect(app.registry.getFirst("CompileBackend")?.name).toBe("cmam-compile-p0-local-descriptor");
    expect(app.registry.getFirst("TemplateProvider")?.name).toBe("cmam-plugin-templates-stub");
    expect(app.registry.getFirst("IntegrationPlugin")?.name).toBe("cmam-plugin-mmp-stub");
    expect(app.registry.getFirst("AuthProvider")?.name).toBe("cmam-plugin-auth-dev");
    expect(app.registry.getFirst("AssetProvider")?.name).toBe("cmam-plugin-assets-stub");
    expect(app.registry.getFirst("BrandingProvider")?.name).toBe("cmam-plugin-branding-default");

    const templates = await app.useCases.listPaperTemplates.execute();
    expect(templates.length).toBeGreaterThanOrEqual(5);
    expect(templates).toEqual(
      expect.arrayContaining([expect.objectContaining({ templateId: "cmam-template-cumcm" })])
    );

    const createdProject = await app.useCases.createPaperProject.execute({
      teamId: "cmam-dev-team",
      ownerUserId: "cmam-dev-user",
      title: "CUMCM Prompt 5 Draft",
      templateId: "cmam-template-cumcm",
    });
    expect(createdProject.templateId).toBe("cmam-template-cumcm");

    const createdTree = await app.trees.findByPaperId(createdProject.paperId, createdProject.teamId);
    expect(createdTree?.root).toEqual(
      expect.objectContaining({
        kind: "document",
        document: expect.objectContaining({
          path: "main.tex",
          isRoot: true,
        }),
      })
    );
    await expect(
      app.contents.findByPath({
        teamId: createdProject.teamId,
        paperId: createdProject.paperId,
        path: "main.tex",
      })
    ).resolves.toEqual(expect.objectContaining({ content: expect.stringContaining("问题重述") }));

    const assets = await app.useCases.listPaperAssets.execute({
      paperId: createdProject.paperId,
      teamId: createdProject.teamId,
      userId: "cmam-dev-user",
    });
    expect(assets.length).toBeGreaterThanOrEqual(2);

    const projects = await app.useCases.listPaperProjects.execute({
      teamId: "cmam-dev-team",
      userId: "cmam-dev-user",
    });
    expect(projects).toHaveLength(2);

    const workspace = await app.useCases.openPaperWorkspace.execute({
      paperId: projects[0]!.paperId,
      teamId: projects[0]!.teamId,
      userId: "cmam-dev-user",
    });
    expect(workspace.tree.root.kind).toBe("document");
    expect(workspace.branding).toMatchObject({
      productName: "CMAMSys",
      logoText: "CMAM",
      primaryColor: "#2563eb",
    });

    const job = await app.useCases.requestPaperCompile.execute({
      paperId: workspace.project.paperId,
      teamId: workspace.project.teamId,
      userId: "cmam-dev-user",
      rootDocumentId: "cmam-doc-main",
    });
    expect(["success", "failed", "timed_out"]).toContain(job.status);
    expect(job.rootDocumentId).toBe("main.tex");
    const mmpPlugin = app.registry.getFirst("IntegrationPlugin");
    const recordedHooks =
      mmpPlugin && "getRecordedHooks" in mmpPlugin
        ? (mmpPlugin as { getRecordedHooks(): readonly unknown[] }).getRecordedHooks()
        : [];
    expect(recordedHooks).toEqual([
      expect.objectContaining({
        metadata: expect.objectContaining({ plugin: "cmam-plugin-mmp-stub" }),
      }),
      expect.objectContaining({
        metadata: expect.objectContaining({ plugin: "cmam-plugin-mmp-stub" }),
      }),
    ]);

    const mmpLines = (await readFile(mmpStubPath, "utf8")).trim().split("\n");
    expect(mmpLines.map(line => JSON.parse(line))).toEqual([
      expect.objectContaining({
        hook: "compile.before",
        paperId: workspace.project.paperId,
        source: "stub",
      }),
      expect.objectContaining({
        hook: "compile.after",
        status: job.status,
        source: "stub",
      }),
    ]);
  });
});
