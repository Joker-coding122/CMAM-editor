import type { CmamProjectId, CmamTeamId } from "../paper-project";

export interface CmamPaperDocumentContent {
  readonly teamId: CmamTeamId;
  readonly paperId: CmamProjectId;
  readonly path: string;
  readonly content: string;
  readonly updatedAt: Date;
}

export interface PaperDocumentContentRepository {
  findByPath(input: {
    readonly teamId: CmamTeamId;
    readonly paperId: CmamProjectId;
    readonly path: string;
  }): Promise<CmamPaperDocumentContent | null>;
  listByPaper(input: {
    readonly teamId: CmamTeamId;
    readonly paperId: CmamProjectId;
  }): Promise<readonly CmamPaperDocumentContent[]>;
  save(content: CmamPaperDocumentContent): Promise<void>;
}
