import { describe, expect, it } from "vitest";
import { cmamCompileRoutes } from "./cmam-compile-router";

describe("cmamCompileRoutes", () => {
  it("matches the Step 3/4 public route skeleton", () => {
    expect(cmamCompileRoutes).toEqual([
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
    ]);
  });

  it("keeps one handler per public compile route", () => {
    expect(cmamCompileRoutes.map(route => route.handlerName)).toEqual([
      "createCompileJob",
      "getCompileJob",
      "cancelCompileJob",
      "downloadCompileArtifact",
    ]);
    expect(new Set(cmamCompileRoutes.map(route => `${route.method} ${route.path}`)).size).toBe(
      cmamCompileRoutes.length
    );
  });

  it("uses versioned paper compile-job paths only", () => {
    for (const route of cmamCompileRoutes) {
      expect(route.path).toMatch(/^\/v1\/papers\/:paperId\/compile-jobs/);
    }
  });
});
