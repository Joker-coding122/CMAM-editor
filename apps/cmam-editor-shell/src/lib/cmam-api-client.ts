export type CmamProjectStatus = "active" | "archived" | "trashed";
export type CmamCompileStatus = "queued" | "running" | "success" | "failed" | "cancelled" | "timed_out";
export type CmamCompileEngine = "pdflatex" | "xelatex" | "tectonic";

export interface CmamPaperTemplate {
  readonly templateId: string;
  readonly title: string;
  readonly description?: string;
  readonly recommendedEngine?: CmamCompileEngine;
  readonly competitionKind?: "mcm" | "icm" | "cumcm" | "school" | "blank";
}

export interface CmamProject {
  readonly paperId: string;
  readonly teamId: string;
  readonly title: string;
  readonly ownerUserId: string;
  readonly status: CmamProjectStatus;
  readonly templateId?: string;
  readonly competitionId?: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CmamPaperDocument {
  readonly documentId: string;
  readonly paperId: string;
  readonly path: string;
  readonly title: string;
  readonly language: "latex" | "bibtex" | "markdown" | "plain";
  readonly isRoot: boolean;
  readonly updatedAt: string;
}

export type CmamPaperTreeNode =
  | {
      readonly kind: "folder";
      readonly nodeId: string;
      readonly parentNodeId?: string;
      readonly name: string;
      readonly children: readonly CmamPaperTreeNode[];
    }
  | {
      readonly kind: "document";
      readonly nodeId: string;
      readonly parentNodeId?: string;
      readonly document: CmamPaperDocument;
    }
  | {
      readonly kind: "asset";
      readonly nodeId: string;
      readonly parentNodeId?: string;
      readonly asset: {
        readonly assetId: string;
        readonly title: string;
        readonly mediaType?: string;
        readonly uri?: string;
      };
    };

export interface CmamPaperTree {
  readonly paperId: string;
  readonly root: CmamPaperTreeNode;
}

export interface CmamBrandingSnapshot {
  readonly productName: string;
  readonly logoText: string;
  readonly primaryColor: string;
  readonly menuLabel?: string;
  readonly sidebarLabel?: string;
}

export interface CmamEditorSession {
  readonly sessionId: string;
  readonly userId: string;
  readonly project: CmamProject;
  readonly tree: CmamPaperTree;
  readonly currentUser: {
    readonly userId: string;
    readonly teamId: string;
    readonly paperId: string;
    readonly role: string;
    readonly capabilities: readonly string[];
  };
  readonly branding: CmamBrandingSnapshot;
  readonly compileEndpoint: string;
}

export interface CmamPaperDocumentContent {
  readonly teamId: string;
  readonly paperId: string;
  readonly path: string;
  readonly content: string;
  readonly updatedAt: string;
}

export interface CmamCompileLogSummary {
  readonly message: string;
  readonly warnings: readonly string[];
  readonly errors: readonly string[];
  readonly logArtifactName?: string;
}

export interface CmamCompileArtifact {
  readonly artifactName: string;
  readonly mediaType: string;
  readonly downloadPath: string;
  readonly sizeBytes?: number;
  readonly sha256?: string;
}

export interface CmamCompileJob {
  readonly jobId: string;
  readonly paperId: string;
  readonly teamId: string;
  readonly requestedBy: string;
  readonly rootDocumentId: string;
  readonly engine?: CmamCompileEngine;
  readonly status: CmamCompileStatus;
  readonly artifacts: readonly CmamCompileArtifact[];
  readonly requestedAt: string;
  readonly startedAt?: string;
  readonly finishedAt?: string;
  readonly errorSummary?: string;
  readonly logSummary?: CmamCompileLogSummary;
}

export class CmamApiError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = "CmamApiError";
    this.status = status;
    this.code = code;
  }
}

export interface CmamApiClient {
  listTemplates(): Promise<{ readonly templates: readonly CmamPaperTemplate[] }>;
  createPaper(input: { readonly title: string; readonly templateId?: string }): Promise<{ readonly project: CmamProject }>;
  openWorkspace(paperId: string): Promise<{ readonly session: CmamEditorSession }>;
  getDocumentContent(paperId: string, path: string): Promise<{ readonly documentContent: CmamPaperDocumentContent }>;
  updateDocumentContent(
    paperId: string,
    path: string,
    content: string
  ): Promise<{ readonly documentContent: CmamPaperDocumentContent }>;
  requestCompile(
    paperId: string,
    body?: { readonly rootDocumentId?: string; readonly engine?: CmamCompileEngine }
  ): Promise<{ readonly job: CmamCompileJob }>;
  getCompileJob(paperId: string, jobId: string): Promise<{ readonly job: CmamCompileJob }>;
  downloadArtifact(paperId: string, jobId: string, artifactName: string): Promise<Blob>;
}

export function createCmamApiClient(options: {
  readonly baseUrl: string;
  readonly token: string;
  readonly fetchImpl?: typeof fetch;
}): CmamApiClient {
  const fetchImpl = options.fetchImpl ?? fetch;
  const baseUrl = options.baseUrl.replace(/\/+$/, "");

  async function requestJson<T>(path: string, init: RequestInit = {}): Promise<T> {
    const response = await fetchImpl(`${baseUrl}${path}`, {
      ...init,
      headers: {
        authorization: `Bearer ${options.token}`,
        ...(init.body ? { "content-type": "application/json" } : {}),
        ...init.headers,
      },
    });
    if (!response.ok) {
      throw await toApiError(response);
    }
    return (await response.json()) as T;
  }

  async function requestBlob(path: string): Promise<Blob> {
    const response = await fetchImpl(`${baseUrl}${path}`, {
      headers: {
        authorization: `Bearer ${options.token}`,
      },
    });
    if (!response.ok) {
      throw await toApiError(response);
    }
    return response.blob();
  }

  return {
    listTemplates() {
      return requestJson("/api/cmam/templates");
    },
    createPaper(input) {
      return requestJson("/api/cmam/papers", {
        method: "POST",
        body: JSON.stringify(input),
      });
    },
    async openWorkspace(paperId) {
      const response = await requestJson<{ readonly session?: CmamEditorSession } | CmamEditorSession>(
        `/api/cmam/papers/${encodeURIComponent(paperId)}/workspace`
      );
      if ("session" in response && response.session) {
        return { session: response.session };
      }
      return { session: response as CmamEditorSession };
    },
    getDocumentContent(paperId, path) {
      return requestJson(`/api/cmam/papers/${encodeURIComponent(paperId)}/documents/${encodeDocumentPath(path)}/content`);
    },
    updateDocumentContent(paperId, path, content) {
      return requestJson(`/api/cmam/papers/${encodeURIComponent(paperId)}/documents/${encodeDocumentPath(path)}/content`, {
        method: "PUT",
        body: JSON.stringify({ content }),
      });
    },
    requestCompile(paperId, body = {}) {
      return requestJson(`/api/cmam/papers/${encodeURIComponent(paperId)}/compile-jobs`, {
        method: "POST",
        body: JSON.stringify(body),
      });
    },
    getCompileJob(paperId, jobId) {
      return requestJson(
        `/api/cmam/papers/${encodeURIComponent(paperId)}/compile-jobs/${encodeURIComponent(jobId)}`
      );
    },
    downloadArtifact(paperId, jobId, artifactName) {
      return requestBlob(
        `/api/cmam/papers/${encodeURIComponent(paperId)}/compile-jobs/${encodeURIComponent(
          jobId
        )}/artifacts/${encodeURIComponent(artifactName)}`
      );
    },
  };
}

export function encodeDocumentPath(path: string): string {
  return path
    .split("/")
    .filter(part => part.length > 0)
    .map(part => encodeURIComponent(part))
    .join("/");
}

async function toApiError(response: Response): Promise<CmamApiError> {
  const fallback = defaultMessageForStatus(response.status);
  try {
    const body = (await response.json()) as { readonly code?: string; readonly message?: string };
    return new CmamApiError(response.status, body.message ?? body.code ?? fallback, body.code);
  } catch {
    return new CmamApiError(response.status, fallback);
  }
}

function defaultMessageForStatus(status: number): string {
  if (status === 401) {
    return "认证已失效，请重新打开编辑器。";
  }
  if (status === 404) {
    return "没有找到对应的论文、文档或编译产物。";
  }
  if (status >= 500) {
    return "cmam-editor-server 暂时不可用，请稍后重试。";
  }
  return `请求失败 (${status})`;
}
