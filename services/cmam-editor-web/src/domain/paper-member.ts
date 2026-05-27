import type { CmamProjectId, CmamTeamId, CmamUserId } from "./paper-project";

export type CmamPaperRole = "owner" | "maintainer" | "writer" | "viewer";

export interface CmamCollaborator {
  readonly userId: CmamUserId;
  readonly teamId: CmamTeamId;
  readonly paperId: CmamProjectId;
  readonly role: CmamPaperRole;
  readonly capabilities: readonly string[];
}
