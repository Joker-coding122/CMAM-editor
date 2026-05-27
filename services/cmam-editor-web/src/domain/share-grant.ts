import type { CmamProjectId, CmamTeamId, CmamUserId } from "./paper-project";

export type CmamShareGrantMode = "read" | "write";

export interface CmamShareGrant {
  readonly grantId: string;
  readonly paperId: CmamProjectId;
  readonly teamId: CmamTeamId;
  readonly createdBy: CmamUserId;
  readonly mode: CmamShareGrantMode;
  readonly recipientEmail?: string;
  readonly expiresAt?: Date;
}
