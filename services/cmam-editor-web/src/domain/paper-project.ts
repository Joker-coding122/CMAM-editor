export type CmamProjectId = string;
export type CmamTeamId = string;
export type CmamUserId = string;

export type CmamProjectStatus = "active" | "archived" | "trashed";

export interface CmamProject {
  readonly paperId: CmamProjectId;
  readonly teamId: CmamTeamId;
  readonly title: string;
  readonly ownerUserId: CmamUserId;
  readonly status: CmamProjectStatus;
  readonly templateId?: string;
  readonly competitionId?: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface CmamPaperSettings {
  readonly rootDocumentId: string;
  readonly compiler: "xelatex" | "tectonic" | "pdflatex";
  readonly spellCheckLanguage?: string;
}
