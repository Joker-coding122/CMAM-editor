import type { CmamPluginRegistry } from "@cmam-editor/cmam-plugin-api";
import type { CmamCompileGateway, CmamCompileRequest } from "./cmam-compile-gateway";
import { HttpCmamCompileGateway } from "./http-cmam-compile-gateway";
import { LocalInProcessCmamCompileGateway, type CmamCompileRuntime } from "./local-in-process-cmam-compile-gateway";
import type { CmamCompileJob } from "../../domain/compile-job";
import type { CmamPaperTreeNode } from "../../domain/paper-tree";
import type { PaperProjectRepository } from "../../domain/repositories/paper-project-repository";
import type { PaperTreeRepository } from "../../domain/repositories/paper-tree-repository";
import type { PaperDocumentContentRepository } from "../../domain/repositories/paper-document-content-repository";

export type CmamCompileGatewayKind = "local" | "http";

export interface CreateCmamCompileGatewayOptions {
  readonly kind?: CmamCompileGatewayKind;
  readonly registry: CmamPluginRegistry;
  readonly projects: PaperProjectRepository;
  readonly trees: PaperTreeRepository;
  readonly contents: PaperDocumentContentRepository;
  readonly compileRuntime?: CmamCompileRuntime;
  readonly httpBaseUrl?: string;
}

export function createCmamCompileGateway(options: CreateCmamCompileGatewayOptions): CmamCompileGateway {
  const kind = options.kind ?? "local";
  if (kind === "local") {
    return new LocalInProcessCmamCompileGateway(options);
  }
  return new HttpCmamCompileGateway(options.httpBaseUrl, input => collectCompileFiles(options, input));
}

async function collectCompileFiles(
  options: CreateCmamCompileGatewayOptions,
  input: CmamCompileRequest
): Promise<{
  readonly rootDocumentPath: string;
  readonly engine: NonNullable<CmamCompileJob["engine"]>;
  readonly files: readonly { readonly path: string; readonly content: string }[];
}> {
  const project = await options.projects.findById(input.paperId, input.teamId);
  if (!project) {
    throw new Error("CMAM_PAPER_NOT_FOUND");
  }
  const tree = await options.trees.findByPaperId(input.paperId, input.teamId);
  if (!tree) {
    throw new Error("CMAM_PAPER_TREE_NOT_FOUND");
  }
  const documents = listDocumentNodes(tree.root);
  const requestedRoot = input.rootDocumentId ?? "main.tex";
  const rootDocumentPath =
    documents.find(node => node.document.documentId === requestedRoot)?.document.path ??
    documents.find(node => node.document.path === requestedRoot)?.document.path ??
    requestedRoot;
  const contents = await options.contents.listByPaper(input);
  const contentByPath = new Map(contents.map(content => [content.path, content.content]));
  const files = documents
    .map(node => ({ path: node.document.path, content: contentByPath.get(node.document.path) }))
    .filter((file): file is { readonly path: string; readonly content: string } => file.content !== undefined);
  if (!files.some(file => file.path === rootDocumentPath)) {
    throw new Error("CMAM_ROOT_DOCUMENT_CONTENT_NOT_FOUND");
  }
  const template = project.templateId
    ? await options.registry.getFirst("TemplateProvider")?.getTemplate(project.templateId)
    : undefined;
  return {
    rootDocumentPath,
    engine: input.engine ?? template?.recommendedEngine ?? "pdflatex",
    files,
  };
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
