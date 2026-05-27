export interface CmamCompileRouteDefinition {
  readonly method: "GET" | "POST";
  readonly path: string;
  readonly handlerName:
    | "createCompileJob"
    | "getCompileJob"
    | "cancelCompileJob"
    | "downloadCompileArtifact";
}

export const cmamCompileRoutes: readonly CmamCompileRouteDefinition[] = [
  {
    method: "POST",
    path: "/v1/papers/:paperId/compile-jobs",
    handlerName: "createCompileJob",
  },
  {
    method: "GET",
    path: "/v1/papers/:paperId/compile-jobs/:jobId",
    handlerName: "getCompileJob",
  },
  {
    method: "POST",
    path: "/v1/papers/:paperId/compile-jobs/:jobId/cancel",
    handlerName: "cancelCompileJob",
  },
  {
    method: "GET",
    path: "/v1/papers/:paperId/compile-jobs/:jobId/artifacts/:artifactName",
    handlerName: "downloadCompileArtifact",
  },
];
