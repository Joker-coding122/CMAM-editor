import { createCmamEditorWebP0 } from "./cmam-editor-web-p0";
import { loadCmamEditorWebConfig, type CmamEditorWebConfig } from "../config/cmam-config";
import { CmamHealthController } from "../../interfaces/http/controllers/cmam-health-controller";
import { PaperAssetController } from "../../interfaces/http/controllers/paper-asset-controller";
import { PaperCompileController } from "../../interfaces/http/controllers/paper-compile-controller";
import { PaperDocumentContentController } from "../../interfaces/http/controllers/paper-document-content-controller";
import { PaperProjectController } from "../../interfaces/http/controllers/paper-project-controller";
import { PaperTemplateController } from "../../interfaces/http/controllers/paper-template-controller";
import { PaperWorkspaceController } from "../../interfaces/http/controllers/paper-workspace-controller";
import { createCmamHttpApp } from "../../interfaces/http/create-cmam-http-app";

export interface CreateCmamEditorWebServerCompositionOptions {
  readonly config?: CmamEditorWebConfig;
}

export function createCmamEditorWebServerComposition(
  options: CreateCmamEditorWebServerCompositionOptions = {}
) {
  const config = options.config ?? loadCmamEditorWebConfig();
  const core = createCmamEditorWebP0({ config });
  const controllers = {
    health: new CmamHealthController(),
    templates: new PaperTemplateController(core.useCases.listPaperTemplates),
    projects: new PaperProjectController({
      createPaperProject: core.useCases.createPaperProject,
      listPaperProjects: core.useCases.listPaperProjects,
    }),
    workspace: new PaperWorkspaceController(core.useCases.openPaperWorkspace),
    assets: new PaperAssetController(core.useCases.listPaperAssets),
    documents: new PaperDocumentContentController(
      core.useCases.getPaperDocumentContent,
      core.useCases.updatePaperDocumentContent
    ),
    compile: new PaperCompileController(
      core.useCases.requestPaperCompile,
      core.useCases.getPaperCompileJob,
      core.useCases.downloadPaperCompileArtifact
    ),
  };
  const app = createCmamHttpApp({ config, controllers });
  const compileRuntime =
    "compileRuntime" in core.compile
      ? (core.compile as { readonly compileRuntime: unknown }).compileRuntime
      : undefined;

  return {
    ...core,
    app,
    controllers,
    compileRuntime,
  };
}
