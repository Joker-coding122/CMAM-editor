import type { CmamProjectId, CmamUserId } from "./paper-project";

export interface CmamRevisionLabel {
  readonly labelId: string;
  readonly name: string;
  readonly createdBy: CmamUserId;
  readonly createdAt: Date;
}

export interface CmamProjectRevision {
  readonly revisionId: string;
  readonly paperId: CmamProjectId;
  readonly createdAt: Date;
  readonly label?: CmamRevisionLabel;
}
