import { afterEach, describe, expect, it } from "vitest";
import { buildCmamDevToken } from "@cmam-editor/cmam-embed-protocol";
import { createCmamEditorWebServerComposition, loadCmamEditorWebConfig } from "@cmam-editor/cmam-editor-web";
import type { Server } from "node:http";

describe("cmam-editor-server HTTP integration", () => {
  const servers: Server[] = [];

  afterEach(async () => {
    await Promise.all(
      servers.map(
        server =>
          new Promise<void>(resolve => {
            server.close(() => resolve());
          })
      )
    );
    servers.length = 0;
  });

  it("serves health, auth, templates, document content, and compile APIs", async () => {
    const composition = createCmamEditorWebServerComposition({
      config: loadCmamEditorWebConfig({
        CMAM_SERVER_HOST: "127.0.0.1",
        CMAM_ALLOWED_ORIGINS: "http://localhost:3000,http://localhost:5173",
        CMAM_COMPILE_GATEWAY: "local",
        CMAM_COMPILE_BACKEND: "local",
      }),
    });
    const server = await composition.app.listen({ host: "127.0.0.1", port: 0 });
    servers.push(server);
    const address = server.address();
    if (!address || typeof address === "string") {
      throw new Error("CMAM_TEST_SERVER_ADDRESS_UNAVAILABLE");
    }
    const baseUrl = `http://127.0.0.1:${address.port}`;
    const token = buildCmamDevToken("cmam-dev-user", "cmam-dev-team", "CMAM Dev User");

    await expectJson(fetch(`${baseUrl}/api/cmam/health`), 200, body => {
      expect(body).toMatchObject({ service: "cmam-editor-web", status: "ok" });
    });

    await expectJson(fetch(`${baseUrl}/api/cmam/templates`), 401, body => {
      expect(body).toMatchObject({ code: "INVALID_TOKEN" });
    });

    await expectJson(fetch(`${baseUrl}/api/cmam/templates`, auth(token)), 200, body => {
      expect(body.templates.length).toBeGreaterThanOrEqual(5);
    });

    let paperId = "";
    await expectJson(
      fetch(`${baseUrl}/api/cmam/papers`, {
        ...auth(token),
        method: "POST",
        body: JSON.stringify({ title: "CUMCM Server Draft", templateId: "cmam-template-cumcm" }),
      }),
      201,
      body => {
        paperId = body.project.paperId;
        expect(body.project.templateId).toBe("cmam-template-cumcm");
      }
    );

    await expectJson(fetch(`${baseUrl}/api/cmam/papers/${paperId}/documents/main.tex/content`, auth(token)), 200, body => {
      expect(body.documentContent.content).toContain("问题重述");
    });

    await expectJson(
      fetch(`${baseUrl}/api/cmam/papers/${paperId}/documents/main.tex/content`, {
        ...auth(token),
        method: "PUT",
        body: JSON.stringify({ content: "\\documentclass{article}\\begin{document}CMAM\\end{document}" }),
      }),
      200,
      body => {
        expect(body.documentContent.content).toContain("CMAM");
      }
    );

    let jobId = "";
    await expectJson(
      fetch(`${baseUrl}/api/cmam/papers/${paperId}/compile-jobs`, {
        ...auth(token),
        method: "POST",
        body: JSON.stringify({ rootDocumentId: "main.tex", engine: "pdflatex" }),
      }),
      201,
      body => {
        jobId = body.job.jobId;
        expect(["success", "failed", "timed_out"]).toContain(body.job.status);
      }
    );

    await expectJson(fetch(`${baseUrl}/api/cmam/papers/${paperId}/compile-jobs/${jobId}`, auth(token)), 200, body => {
      expect(body.job.jobId).toBe(jobId);
    });
  });
});

function auth(token: string): RequestInit {
  return {
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
  };
}

async function expectJson(
  promise: Promise<Response>,
  status: number,
  assertBody: (body: any) => void
): Promise<void> {
  const response = await promise;
  expect(response.status).toBe(status);
  assertBody(await response.json());
}
