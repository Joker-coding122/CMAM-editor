import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { ZodError } from "zod";
import { isAllowedOrigin, parseAllowedOrigins } from "@cmam-editor/cmam-embed-protocol";
import type { CmamEditorWebConfig } from "../../infrastructure/config/cmam-config";
import { cmamEditorWebRoutes, type CmamHttpRoute } from "./cmam-router";
import { authenticateCmamDevRequest, type CmamHttpUser } from "./middleware/cmam-dev-auth-middleware";

export interface CmamHttpControllers {
  readonly health: { getHealth(): unknown };
  readonly templates: { list(): Promise<unknown> };
  readonly projects: {
    list(input: { readonly teamId: string; readonly userId: string }): Promise<unknown>;
    create(input: { readonly teamId: string; readonly userId: string; readonly body: unknown }): Promise<unknown>;
  };
  readonly workspace: {
    open(input: { readonly paperId: string; readonly teamId: string; readonly userId: string }): Promise<unknown>;
  };
  readonly assets: {
    list(input: { readonly paperId: string; readonly teamId: string; readonly userId: string }): Promise<unknown>;
  };
  readonly documents: {
    get(input: { readonly paperId: string; readonly teamId: string; readonly path: string }): Promise<unknown>;
    update(input: {
      readonly paperId: string;
      readonly teamId: string;
      readonly userId: string;
      readonly path: string;
      readonly body: unknown;
    }): Promise<unknown>;
  };
  readonly compile: {
    request(input: {
      readonly paperId: string;
      readonly teamId: string;
      readonly userId: string;
      readonly body: unknown;
    }): Promise<unknown>;
    getJob(input: { readonly paperId: string; readonly teamId: string; readonly jobId: string }): Promise<unknown>;
    downloadArtifact(input: {
      readonly paperId: string;
      readonly teamId: string;
      readonly jobId: string;
      readonly artifactName: string;
    }): Promise<{ readonly mediaType: string; readonly bytes: Uint8Array }>;
  };
}

export interface CreateCmamHttpAppOptions {
  readonly config: Pick<CmamEditorWebConfig, "CMAM_ALLOWED_ORIGINS" | "CMAM_SERVER_HOST" | "CMAM_SERVER_PORT">;
  readonly controllers: CmamHttpControllers;
}

export interface CmamHttpApp {
  readonly handle: (request: IncomingMessage, response: ServerResponse) => Promise<void>;
  readonly listen: (options?: { readonly host?: string; readonly port?: number }) => Promise<Server>;
}

export function createCmamHttpApp(options: CreateCmamHttpAppOptions): CmamHttpApp {
  const allowedOrigins = parseAllowedOrigins(options.config.CMAM_ALLOWED_ORIGINS);

  async function handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    applyCors(request, response, allowedOrigins);

    if (request.method === "OPTIONS") {
      response.writeHead(204);
      response.end();
      return;
    }

    try {
      const url = new URL(request.url ?? "/", "http://cmam-editor.local");
      const method = request.method ?? "GET";
      const match = matchRoute(method, url.pathname);
      if (!match) {
        writeJson(response, 404, { code: "CMAM_ROUTE_NOT_FOUND" });
        return;
      }

      const user = match.route.path === "/api/cmam/health" ? undefined : authenticate(request, response);
      if (user === null) {
        return;
      }

      const body = method === "GET" || method === "DELETE" ? undefined : await readJsonBody(request);
      const result = await dispatch(options.controllers, match.route.handlerName, match.params, user, body);
      if (isArtifactResult(result)) {
        response.writeHead(200, {
          "content-type": result.mediaType,
          "content-length": String(result.bytes.byteLength),
        });
        response.end(result.bytes);
        return;
      }

      writeJson(response, match.route.method === "POST" ? 201 : 200, result);
    } catch (error) {
      writeError(response, error);
    }
  }

  return {
    handle,
    listen(listenOptions = {}) {
      const server = createServer((request, response) => {
        void handle(request, response);
      });
      const host = listenOptions.host ?? options.config.CMAM_SERVER_HOST;
      const port = listenOptions.port ?? options.config.CMAM_SERVER_PORT;
      return new Promise((resolve, reject) => {
        server.once("error", reject);
        server.listen(port, host, () => {
          server.off("error", reject);
          resolve(server);
        });
      });
    },
  };
}

function authenticate(request: IncomingMessage, response: ServerResponse): CmamHttpUser | null {
  const result = authenticateCmamDevRequest({
    authorization: firstHeader(request.headers.authorization),
    "x-cmam-dev-token": firstHeader(request.headers["x-cmam-dev-token"]),
  });
  if (result.error || !result.user) {
    writeJson(response, 401, result.error ?? { code: "INVALID_TOKEN" });
    return null;
  }
  return result.user;
}

async function dispatch(
  controllers: CmamHttpControllers,
  handlerName: string,
  params: Record<string, string>,
  user: CmamHttpUser | undefined,
  body: unknown
): Promise<unknown> {
  switch (handlerName) {
    case "getHealth":
      return controllers.health.getHealth();
    case "listTemplates":
      requireUser(user);
      return controllers.templates.list();
    case "listPaperProjects":
      requireUser(user);
      return controllers.projects.list({ teamId: user.teamId, userId: user.userId });
    case "createPaperProject":
      requireUser(user);
      return controllers.projects.create({ teamId: user.teamId, userId: user.userId, body });
    case "openPaperWorkspace":
      requireUser(user);
      return controllers.workspace.open({ paperId: params.paperId!, teamId: user.teamId, userId: user.userId });
    case "listPaperAssets":
      requireUser(user);
      return controllers.assets.list({ paperId: params.paperId!, teamId: user.teamId, userId: user.userId });
    case "getDocumentContent":
      requireUser(user);
      return controllers.documents.get({ paperId: params.paperId!, teamId: user.teamId, path: params.documentPath! });
    case "updateDocumentContent":
      requireUser(user);
      return controllers.documents.update({
        paperId: params.paperId!,
        teamId: user.teamId,
        userId: user.userId,
        path: params.documentPath!,
        body,
      });
    case "requestPaperCompile":
      requireUser(user);
      return controllers.compile.request({ paperId: params.paperId!, teamId: user.teamId, userId: user.userId, body });
    case "getCompileJob":
      requireUser(user);
      return controllers.compile.getJob({ paperId: params.paperId!, teamId: user.teamId, jobId: params.jobId! });
    case "downloadCompileArtifact":
      requireUser(user);
      return controllers.compile.downloadArtifact({
        paperId: params.paperId!,
        teamId: user.teamId,
        jobId: params.jobId!,
        artifactName: params.artifactName!,
      });
    default:
      throw new Error(`CMAM_HANDLER_NOT_FOUND:${handlerName}`);
  }
}

function requireUser(user: CmamHttpUser | undefined): asserts user is CmamHttpUser {
  if (!user) {
    throw new Error("CMAM_AUTH_REQUIRED");
  }
}

function matchRoute(method: string, pathname: string): { readonly route: CmamHttpRoute; readonly params: Record<string, string> } | undefined {
  for (const route of cmamEditorWebRoutes) {
    if (route.method !== method) {
      continue;
    }
    const params = matchPath(route.path, pathname);
    if (params) {
      return { route, params };
    }
  }
  return undefined;
}

function matchPath(pattern: string, pathname: string): Record<string, string> | undefined {
  const patternParts = pattern.split("/").filter(Boolean);
  const pathParts = pathname.split("/").filter(Boolean);
  const params: Record<string, string> = {};

  for (let index = 0; index < patternParts.length; index += 1) {
    const patternPart = patternParts[index]!;
    if (patternPart.startsWith("*")) {
      const trailingPatternParts = patternParts.slice(index + 1);
      const captureEnd = pathParts.length - trailingPatternParts.length;
      if (captureEnd < index) {
        return undefined;
      }
      for (let offset = 0; offset < trailingPatternParts.length; offset += 1) {
        if (trailingPatternParts[offset] !== pathParts[captureEnd + offset]) {
          return undefined;
        }
      }
      params[patternPart.slice(1)] = decodeURIComponent(pathParts.slice(index, captureEnd).join("/"));
      return params;
    }
    const pathPart = pathParts[index];
    if (pathPart === undefined) {
      return undefined;
    }
    if (patternPart.startsWith(":")) {
      params[patternPart.slice(1)] = decodeURIComponent(pathPart);
      continue;
    }
    if (patternPart !== pathPart) {
      return undefined;
    }
  }

  return patternParts.length === pathParts.length ? params : undefined;
}

async function readJsonBody(request: IncomingMessage): Promise<unknown> {
  const chunks: Uint8Array[] = [];
  for await (const chunk of request) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString("utf8");
  return raw.length > 0 ? JSON.parse(raw) : undefined;
}

function writeJson(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(body));
}

function writeError(response: ServerResponse, error: unknown): void {
  if (error instanceof ZodError) {
    writeJson(response, 400, { code: "CMAM_VALIDATION_ERROR", issues: error.issues });
    return;
  }
  const message = error instanceof Error ? error.message : "CMAM_UNKNOWN_ERROR";
  const code = message.split(":")[0] || "CMAM_UNKNOWN_ERROR";
  const status = statusForCode(code);
  writeJson(response, status, { code, message });
}

function statusForCode(code: string): number {
  if (code.endsWith("_NOT_FOUND") || code === "CMAM_PAPER_NOT_FOUND") {
    return 404;
  }
  if (code.includes("VALIDATION") || code.includes("REQUIRED") || code.includes("INVALID")) {
    return 400;
  }
  if (code === "CMAM_AUTH_REQUIRED") {
    return 401;
  }
  if (code.startsWith("CMAM_NOT_IMPLEMENTED")) {
    return 501;
  }
  return 500;
}

function isArtifactResult(value: unknown): value is { readonly mediaType: string; readonly bytes: Uint8Array } {
  return (
    typeof value === "object" &&
    value !== null &&
    "mediaType" in value &&
    "bytes" in value &&
    (value as { readonly bytes?: unknown }).bytes instanceof Uint8Array
  );
}

function applyCors(request: IncomingMessage, response: ServerResponse, allowedOrigins: readonly string[]): void {
  const origin = firstHeader(request.headers.origin);
  if (origin && isAllowedOrigin(origin, allowedOrigins)) {
    response.setHeader("access-control-allow-origin", origin);
    response.setHeader("vary", "origin");
  }
  response.setHeader("access-control-allow-methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
  response.setHeader("access-control-allow-headers", "authorization,content-type,x-cmam-dev-token");
}

function firstHeader(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}
