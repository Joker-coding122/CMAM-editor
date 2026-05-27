import type { CmamPaperDocument, CmamPaperTreeNode } from "./cmam-api-client";

export function listPaperDocuments(node: CmamPaperTreeNode): readonly CmamPaperDocument[] {
  if (node.kind === "document") {
    return [node.document];
  }
  if (node.kind === "folder") {
    return node.children.flatMap(child => listPaperDocuments(child));
  }
  return [];
}

export function findRootDocument(node: CmamPaperTreeNode): CmamPaperDocument | undefined {
  const documents = listPaperDocuments(node);
  return documents.find(document => document.isRoot) ?? documents[0];
}
