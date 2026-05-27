import { describe, expect, it, vi } from "vitest";
import { createCmamApiClient } from "./cmam-api-client";

describe("cmam api client", () => {
  it("adds bearer auth and encodes nested document paths by segment", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ documentContent: { content: "CMAM" } }));
    const api = createCmamApiClient({
      baseUrl: "http://127.0.0.1:4000/",
      token: "dev-token",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    await api.getDocumentContent("paper 1", "sections/intro tex.tex");

    expect(fetchImpl).toHaveBeenCalledWith(
      "http://127.0.0.1:4000/api/cmam/papers/paper%201/documents/sections/intro%20tex.tex/content",
      expect.objectContaining({
        headers: expect.objectContaining({
          authorization: "Bearer dev-token",
        }),
      })
    );
  });

  it("sends JSON content updates with auth header", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ documentContent: { content: "next" } }));
    const api = createCmamApiClient({
      baseUrl: "http://127.0.0.1:4000",
      token: "dev-token",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    await api.updateDocumentContent("paper-1", "main.tex", "next");

    expect(fetchImpl).toHaveBeenCalledWith(
      "http://127.0.0.1:4000/api/cmam/papers/paper-1/documents/main.tex/content",
      expect.objectContaining({
        method: "PUT",
        body: JSON.stringify({ content: "next" }),
        headers: expect.objectContaining({
          authorization: "Bearer dev-token",
          "content-type": "application/json",
        }),
      })
    );
  });

  it("turns HTTP failures into readable CmamApiError values", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ code: "INVALID_TOKEN" }, 401));
    const api = createCmamApiClient({
      baseUrl: "http://127.0.0.1:4000",
      token: "bad-token",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    await expect(api.listTemplates()).rejects.toMatchObject({
      name: "CmamApiError",
      status: 401,
      code: "INVALID_TOKEN",
      message: "INVALID_TOKEN",
    });
  });
});

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json",
    },
  });
}
