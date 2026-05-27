import type { CmamCollaborator } from "../domain/paper-member";

export interface ManagePaperMembersInput {
  readonly paperId: string;
  readonly teamId: string;
  readonly actorUserId: string;
}

export class ManagePaperMembersUseCase {
  async execute(_input: ManagePaperMembersInput): Promise<readonly CmamCollaborator[]> {
    throw new Error("CMAM_NOT_IMPLEMENTED_MANAGE_PAPER_MEMBERS");
  }
}
