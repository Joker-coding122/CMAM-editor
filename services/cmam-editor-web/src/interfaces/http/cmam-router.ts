export interface CmamHttpRoute {
  readonly method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  readonly path: string;
  readonly handlerName: string;
}

export const cmamEditorWebRoutes: readonly CmamHttpRoute[] = [
  { method: "GET", path: "/api/cmam/health", handlerName: "getHealth" },
  { method: "GET", path: "/api/cmam/templates", handlerName: "listTemplates" },
  { method: "GET", path: "/api/cmam/papers", handlerName: "listPaperProjects" },
  { method: "POST", path: "/api/cmam/papers", handlerName: "createPaperProject" },
  { method: "GET", path: "/api/cmam/papers/:paperId/workspace", handlerName: "openPaperWorkspace" },
  { method: "GET", path: "/api/cmam/papers/:paperId/assets", handlerName: "listPaperAssets" },
  { method: "GET", path: "/api/cmam/papers/:paperId/documents/*documentPath/content", handlerName: "getDocumentContent" },
  { method: "PUT", path: "/api/cmam/papers/:paperId/documents/*documentPath/content", handlerName: "updateDocumentContent" },
  { method: "POST", path: "/api/cmam/papers/:paperId/compile-jobs", handlerName: "requestPaperCompile" },
  { method: "GET", path: "/api/cmam/papers/:paperId/compile-jobs/:jobId", handlerName: "getCompileJob" },
  { method: "GET", path: "/api/cmam/papers/:paperId/compile-jobs/:jobId/artifacts/:artifactName", handlerName: "downloadCompileArtifact" },
];
