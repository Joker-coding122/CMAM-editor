import { createCmamPluginRegistry, type CompileBackend } from "@cmam-editor/cmam-plugin-api";
import { createCmamAiPlaceholderPlugin } from "@cmam-editor/cmam-plugin-ai";
import { createCmamAssetProvider } from "@cmam-editor/cmam-plugin-assets";
import { createCmamAuthProvider } from "@cmam-editor/cmam-plugin-auth-cmam";
import { createDefaultBrandingProvider } from "@cmam-editor/cmam-plugin-branding-default";
import { createCmamMmpIntegrationPlugin } from "@cmam-editor/cmam-plugin-mmp";
import { createCmamTemplatesProvider } from "@cmam-editor/cmam-plugin-templates";
import { CreatePaperProjectUseCase } from "../../application/create-paper-project-use-case";
import { ListPaperAssetsUseCase } from "../../application/list-paper-assets-use-case";
import { ListPaperProjectsUseCase } from "../../application/list-paper-projects-use-case";
import { ListPaperTemplatesUseCase } from "../../application/list-paper-templates-use-case";
import { OpenPaperWorkspaceUseCase } from "../../application/open-paper-workspace-use-case";
import { RequestPaperCompileUseCase } from "../../application/request-paper-compile-use-case";
import { DownloadPaperCompileArtifactUseCase } from "../../application/download-paper-compile-artifact-use-case";
import { GetPaperCompileJobUseCase } from "../../application/get-paper-compile-job-use-case";
import { GetPaperDocumentContentUseCase } from "../../application/get-paper-document-content-use-case";
import { ListPaperDocumentContentsUseCase } from "../../application/list-paper-document-contents-use-case";
import { UpdatePaperDocumentContentUseCase } from "../../application/update-paper-document-content-use-case";
import { InMemoryCmamHookBus } from "../events/cmam-event-bus";
import { StubCmamCollabGateway } from "../gateways/stub-cmam-collab-gateway";
import { StubCmamHistoryGateway } from "../gateways/cmam-history-gateway";
import { createCmamCompileGateway } from "../gateways/create-cmam-compile-gateway";
import { InMemoryPaperProjectRepository } from "../repositories/in-memory-paper-project-repository";
import { InMemoryPaperDocumentContentRepository } from "../repositories/in-memory-paper-document-content-repository";
import { InMemoryPaperTreeRepository } from "../repositories/in-memory-paper-tree-repository";
import { loadCmamEditorWebConfig, type CmamEditorWebConfig } from "../config/cmam-config";

export interface CreateCmamEditorWebP0Options {
  readonly config?: CmamEditorWebConfig;
}

export function createCmamEditorWebP0(options: CreateCmamEditorWebP0Options = {}) {
  const config = options.config ?? loadCmamEditorWebConfig();
  const now = new Date();
  const demoContent = "\\documentclass{article}\n\\begin{document}\nCMAM paper draft.\n\\end{document}\n";
  const project = {
    paperId: "cmam-paper-demo",
    teamId: "cmam-dev-team",
    title: "CMAM P0 LaTeX Paper",
    ownerUserId: "cmam-dev-user",
    status: "active" as const,
    templateId: "cmam-template-blank",
    createdAt: now,
    updatedAt: now,
  };
  const tree = {
    paperId: project.paperId,
    root: {
      kind: "document" as const,
      nodeId: "cmam-node-main",
      document: {
        documentId: "cmam-doc-main",
        paperId: project.paperId,
        path: "main.tex",
        title: "main.tex",
        language: "latex" as const,
        isRoot: true,
        updatedAt: now,
      },
    },
  };

  const projects = new InMemoryPaperProjectRepository([project]);
  const trees = new InMemoryPaperTreeRepository([{ teamId: project.teamId, tree }]);
  const contents = new InMemoryPaperDocumentContentRepository([
    {
      teamId: project.teamId,
      paperId: project.paperId,
      path: "main.tex",
      content: demoContent,
      updatedAt: now,
    },
  ]);
  const hooks = new InMemoryCmamHookBus();
  const registry = createCmamPluginRegistry();
  const brandingProvider = createDefaultBrandingProvider();
  const mmpIntegrationPlugin = createCmamMmpIntegrationPlugin();
  const aiIntegrationPlugin = createCmamAiPlaceholderPlugin();
  const templateProvider = createCmamTemplatesProvider();
  const authProvider = createCmamAuthProvider();
  const assetProvider = createCmamAssetProvider();
  const compileBackendDescriptor: CompileBackend = {
    kind: "CompileBackend",
    name: "cmam-compile-p0-local-descriptor",
    describeCompileBackend() {
      return {
        backend: "local",
        ownerService: "cmam-compile",
        p0Status: "implemented-in-service",
        notes: "P0 compile runs in services/cmam-compile through the web compile gateway.",
      };
    },
  };

  for (const extension of [
    compileBackendDescriptor,
    templateProvider,
    mmpIntegrationPlugin,
    aiIntegrationPlugin,
    authProvider,
    assetProvider,
    brandingProvider,
  ]) {
    registry.register(extension);
  }

  for (const plugin of registry.listByKind("IntegrationPlugin")) {
    plugin.registerHooks(hooks);
  }

  const compile = createCmamCompileGateway({
    kind: config.CMAM_COMPILE_GATEWAY,
    registry,
    projects,
    trees,
    contents,
    httpBaseUrl: config.CMAM_COMPILE_HTTP_BASE_URL,
  });

  return {
    config,
    registry,
    hooks,
    projects,
    trees,
    contents,
    compile,
    useCases: {
      createPaperProject: new CreatePaperProjectUseCase(registry, projects, trees, hooks, contents),
      downloadPaperCompileArtifact: new DownloadPaperCompileArtifactUseCase(projects, compile),
      getPaperCompileJob: new GetPaperCompileJobUseCase(projects, compile),
      getPaperDocumentContent: new GetPaperDocumentContentUseCase(projects, trees, contents),
      listPaperAssets: new ListPaperAssetsUseCase(registry),
      listPaperDocumentContents: new ListPaperDocumentContentsUseCase(projects, contents),
      listPaperProjects: new ListPaperProjectsUseCase(projects),
      listPaperTemplates: new ListPaperTemplatesUseCase(registry),
      openPaperWorkspace: new OpenPaperWorkspaceUseCase(
        projects,
        trees,
        new StubCmamCollabGateway(),
        new StubCmamHistoryGateway(),
        hooks,
        brandingProvider
      ),
      requestPaperCompile: new RequestPaperCompileUseCase(
        projects,
        compile,
        hooks
      ),
      updatePaperDocumentContent: new UpdatePaperDocumentContentUseCase(projects, trees, contents, hooks),
    },
  };
}
