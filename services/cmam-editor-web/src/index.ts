export const cmamEditorWebService = {
  name: "cmam-editor-web",
  ownership: "core",
} as const;

export { createCmamEditorWebP0 } from "./infrastructure/composition/cmam-editor-web-p0";
export { createCmamEditorWebServerComposition } from "./infrastructure/composition/cmam-editor-web-server-composition";
export { loadCmamEditorWebConfig } from "./infrastructure/config/cmam-config";
export { InMemoryCmamHookBus } from "./infrastructure/events/cmam-event-bus";
export { createCmamHttpApp } from "./interfaces/http/create-cmam-http-app";
export { cmamEditorWebRoutes } from "./interfaces/http/cmam-router";
export { CreatePaperProjectUseCase } from "./application/create-paper-project-use-case";
export { DownloadPaperCompileArtifactUseCase } from "./application/download-paper-compile-artifact-use-case";
export { GetPaperCompileJobUseCase } from "./application/get-paper-compile-job-use-case";
export { GetPaperDocumentContentUseCase } from "./application/get-paper-document-content-use-case";
export { ListPaperAssetsUseCase } from "./application/list-paper-assets-use-case";
export { ListPaperDocumentContentsUseCase } from "./application/list-paper-document-contents-use-case";
export { ListPaperProjectsUseCase } from "./application/list-paper-projects-use-case";
export { ListPaperTemplatesUseCase } from "./application/list-paper-templates-use-case";
export { OpenPaperWorkspaceUseCase } from "./application/open-paper-workspace-use-case";
export { RequestPaperCompileUseCase } from "./application/request-paper-compile-use-case";
export { UpdatePaperDocumentContentUseCase } from "./application/update-paper-document-content-use-case";
export type { CmamProject } from "./domain/paper-project";
export type { CmamEditorSession } from "./domain/editor-session";
export type { CmamCompileJob } from "./domain/compile-job";
export type { CmamEditorWebConfig } from "./infrastructure/config/cmam-config";
