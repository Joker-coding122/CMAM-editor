import { afterEach, describe, expect, it, vi } from "vitest";
import { createCmamInitEnvelope } from "@cmam-editor/cmam-embed-protocol";
import { applyCmamEmbedMessage } from "./cmam-embed-host";
import type { CmamEditorSession } from "./cmam-api-client";

describe("cmam embed host", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("applies init context and replies ready then context-applied", async () => {
    const postMessage = vi.fn();
    const fetchImpl = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/api/cmam/papers")) {
        return jsonResponse({ project: { paperId: "paper-1" } }, 201);
      }
      if (url.endsWith("/api/cmam/papers/paper-1/workspace")) {
        return jsonResponse({ session: fixtureSession });
      }
      return jsonResponse({ code: "CMAM_ROUTE_NOT_FOUND" }, 404);
    });
    vi.stubGlobal("fetch", fetchImpl);
    const onContextApplied = vi.fn();

    await applyCmamEmbedMessage(
      {
        apiUrl: "http://127.0.0.1:4000",
        allowedOrigins: ["http://localhost:3000"],
        onContextApplied,
      },
      {
        origin: "http://localhost:3000",
        source: { postMessage } as unknown as MessageEventSource,
        data: createCmamInitEnvelope({
          userId: "u1",
          teamId: "t1",
          displayName: "Dev",
          token: "token",
          source: "cmamsys",
          templateId: "cmam-template-cumcm",
        }),
      }
    );

    expect(postMessage).toHaveBeenCalledTimes(2);
    expect(postMessage.mock.calls[0][0]).toMatchObject({ type: "cmam:ready", payload: { paperId: "paper-1" } });
    expect(postMessage.mock.calls[1][0]).toMatchObject({
      type: "cmam:context-applied",
      payload: { paperId: "paper-1", teamId: "t1", userId: "u1", rootDocPath: "main.tex" },
    });
    expect(postMessage.mock.calls[0][1]).toBe("http://localhost:3000");
    expect(onContextApplied).toHaveBeenCalledWith(
      expect.objectContaining({
        token: "token",
        session: fixtureSession,
      })
    );
  });

  it("rejects disallowed origins without applying context", async () => {
    const postMessage = vi.fn();
    const onContextApplied = vi.fn();
    const onError = vi.fn();

    await applyCmamEmbedMessage(
      {
        apiUrl: "http://127.0.0.1:4000",
        allowedOrigins: ["http://localhost:3000"],
        onContextApplied,
        onError,
      },
      {
        origin: "https://evil.example",
        source: { postMessage } as unknown as MessageEventSource,
        data: createCmamInitEnvelope({
          userId: "u1",
          teamId: "t1",
          displayName: "Dev",
          token: "token",
          source: "cmamsys",
          paperId: "paper-1",
        }),
      }
    );

    expect(onContextApplied).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ code: "ORIGIN_NOT_ALLOWED" }));
    expect(postMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "cmam:error",
        payload: expect.objectContaining({ code: "ORIGIN_NOT_ALLOWED" }),
      }),
      "https://evil.example"
    );
  });
});

const fixtureSession: CmamEditorSession = {
  sessionId: "cmam-session-paper-1-u1",
  userId: "u1",
  project: {
    paperId: "paper-1",
    teamId: "t1",
    title: "Paper",
    ownerUserId: "u1",
    status: "active",
    templateId: "cmam-template-cumcm",
    createdAt: "2026-05-27T00:00:00.000Z",
    updatedAt: "2026-05-27T00:00:00.000Z",
  },
  tree: {
    paperId: "paper-1",
    root: {
      kind: "folder",
      nodeId: "root",
      name: "paper",
      children: [
        {
          kind: "document",
          nodeId: "doc-main",
          document: {
            documentId: "main.tex",
            paperId: "paper-1",
            path: "main.tex",
            title: "main.tex",
            language: "latex",
            isRoot: true,
            updatedAt: "2026-05-27T00:00:00.000Z",
          },
        },
      ],
    },
  },
  currentUser: {
    userId: "u1",
    teamId: "t1",
    paperId: "paper-1",
    role: "owner",
    capabilities: ["read", "write", "compile"],
  },
  branding: {
    productName: "CMAMSys",
    logoText: "CMAM",
    primaryColor: "#2563eb",
  },
  compileEndpoint: "/api/cmam/papers/paper-1/compile-jobs",
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json",
    },
  });
}
