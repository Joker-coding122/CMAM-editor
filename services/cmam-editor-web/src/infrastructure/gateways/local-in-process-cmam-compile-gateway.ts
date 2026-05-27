import { createCmamCompileP0, type CmamCompileJob as RuntimeCompileJob } from "@cmam-editor/cmam-compile";
import type { CmamPluginRegistry } from "@cmam-editor/cmam-plugin-api";
import type { CmamCompileArtifactDownload, CmamCompileGateway, CmamCompileRequest } from "./cmam-compile-gateway";
import type { CmamCompileJob } from "../../domain/compile-job";
import type { CmamPaperTreeNode } from "../../domain/paper-tree";
import type { PaperProjectRepository } from "../../domain/repositories/paper-project-repository";
import type { PaperTreeRepository } from "../../domain/repositories/paper-tree-repository";
import type { PaperDocumentContentRepository } from "../../domain/repositories/paper-document-content-repository";

export type CmamCompileRuntime = ReturnType<typeof createCmamCompileP0>;

export interface LocalInProcessCmamCompileGatewayDeps {
  readonly registry: CmamPluginRegistry;
  readonly projects: PaperProjectRepository;
  readonly trees: PaperTreeRepository;
  readonly contents: PaperDocumentContentRepository;
  readonly compileRuntime?: CmamCompileRuntime;
}

export class LocalInProcessCmamCompileGateway implements CmamCompileGateway {
  readonly compileRuntime: CmamCompileRuntime;

  constructor(private readonly deps: LocalInProcessCmamCompileGatewayDeps) {
    this.compileRuntime = deps.compileRuntime ?? createCmamCompileP0();
  }

  async requestCompile(input: CmamCompileRequest): Promise<CmamCompileJob> {
    const prepared = await this.prepareCompileInput(input);
    const job = await this.compileRuntime.useCases.createCompileJob.execute({
      paperId: input.paperId,
      teamId: input.teamId,
      requestedBy: input.userId,
      rootDocumentId: prepared.rootDocumentPath,
      engine: prepared.engine,
      timeoutMs: this.compileRuntime.config.defaultTimeoutMs,
      files: prepared.files,
    });
    return this.toWebJob(job);
  }

  async getCompileJob(input: { readonly paperId: string; readonly jobId: string }): Promise<CmamCompileJob> {
    const job = await this.compileRuntime.useCases.getCompileJob.execute(input);
    return this.toWebJob(job);
  }

  async downloadArtifact(input: {
    readonly paperId: string;
    readonly jobId: string;
    readonly artifactName: string;
  }): Promise<CmamCompileArtifactDownload> {
    const artifact = await this.compileRuntime.useCases.downloadCompileArtifact.execute(input);
    return {
      artifactName: artifact.artifact.artifactName,
      mediaType: artifact.artifact.mediaType,
      bytes: artifact.bytes,
    };
  }

  private async prepareCompileInput(input: CmamCompileRequest): Promise<{
    readonly rootDocumentPath: string;
    readonly engine: NonNullable<CmamCompileJob["engine"]>;
    readonly files: readonly { readonly path: string; readonly content: string }[];
  }> {
    const project = await this.deps.projects.findById(input.paperId, input.teamId);
    if (!project) {
      throw new Error("CMAM_PAPER_NOT_FOUND");
    }

    const tree = await this.deps.trees.findByPaperId(input.paperId, input.teamId);
    if (!tree) {
      throw new Error("CMAM_PAPER_TREE_NOT_FOUND");
    }

    const documentNodes = listDocumentNodes(tree.root);
    const requestedRoot = input.rootDocumentId ?? "main.tex";
    const rootDocumentPath =
      documentNodes.find(node => node.document.documentId === requestedRoot)?.document.path ??
      documentNodes.find(node => node.document.path === requestedRoot)?.document.path ??
      requestedRoot;
    const rootExists = documentNodes.some(node => node.document.path === rootDocumentPath);
    if (!rootExists) {
      throw new Error("CMAM_ROOT_DOCUMENT_NOT_FOUND");
    }

    const contents = await this.deps.contents.listByPaper({
      teamId: input.teamId,
      paperId: input.paperId,
    });
    const contentByPath = new Map(contents.map(content => [content.path, content.content]));
    const files = documentNodes
      .map(node => ({
        path: node.document.path,
        content: contentByPath.get(node.document.path),
      }))
      .filter((file): file is { readonly path: string; readonly content: string } => file.content !== undefined);

    if (!files.some(file => file.path === rootDocumentPath)) {
      throw new Error("CMAM_ROOT_DOCUMENT_CONTENT_NOT_FOUND");
    }

    return {
      rootDocumentPath,
      engine: input.engine ?? (await this.resolveTemplateEngine(project.templateId)),
      files,
    };
  }

  private async resolveTemplateEngine(templateId: string | undefined): Promise<NonNullable<CmamCompileJob["engine"]>> {
    if (!templateId) {
      return "pdflatex";
    }
    const template = await this.deps.registry.getFirst("TemplateProvider")?.getTemplate(templateId);
    return template?.recommendedEngine ?? "pdflatex";
  }

  private toWebJob(job: RuntimeCompileJob): CmamCompileJob {
    return {
      jobId: job.jobId,
      paperId: job.paperId,
      teamId: job.teamId,
      requestedBy: job.requestedBy,
      rootDocumentId: job.rootDocumentId,
      engine: job.engine,
      status: job.status,
      artifacts: job.artifacts.map(artifact => ({
        artifactName: artifact.artifactName,
        mediaType: artifact.mediaType,
        downloadPath: `/api/cmam/papers/${job.paperId}/compile-jobs/${job.jobId}/artifacts/${encodeURIComponent(
          artifact.artifactName
        )}`,
        sizeBytes: artifact.sizeBytes,
        sha256: artifact.sha256,
      })),
      requestedAt: job.requestedAt,
      startedAt: job.startedAt,
      finishedAt: job.finishedAt,
      errorSummary: job.errorSummary,
      logSummary: job.logSummary,
    };
  }
}

type DocumentNode = Extract<CmamPaperTreeNode, { readonly kind: "document" }>;

function listDocumentNodes(node: CmamPaperTreeNode): readonly DocumentNode[] {
  if (node.kind === "document") {
    return [node];
  }
  if (node.kind === "folder") {
    return node.children.flatMap(child => listDocumentNodes(child));
  }
  return [];
}
