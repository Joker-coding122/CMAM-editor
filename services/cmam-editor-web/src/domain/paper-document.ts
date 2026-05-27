import type { CmamProjectId } from "./paper-project";

export type CmamPaperDocumentId = string;

export interface CmamPaperDocument {
  readonly documentId: CmamPaperDocumentId;
  readonly paperId: CmamProjectId;
  readonly path: string;
  readonly title: string;
  readonly language: "latex" | "bibtex" | "markdown" | "plain";
  readonly isRoot: boolean;
  readonly updatedAt: Date;
}
