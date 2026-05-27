import type { CmamProjectRevision } from "../domain/project-revision";

export interface RestorePaperRevisionInput {
  readonly paperId: string;
  readonly teamId: string;
  readonly userId: string;
  readonly revisionId: string;
}

export class RestorePaperRevisionUseCase {
  async execute(_input: RestorePaperRevisionInput): Promise<CmamProjectRevision> {
    throw new Error("CMAM_NOT_IMPLEMENTED_RESTORE_PAPER_REVISION");
  }
}
