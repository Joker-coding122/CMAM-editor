export interface CmamHistoryGateway {
  noteWorkspaceOpened(paperId: string, teamId: string): Promise<void>;
}

export class StubCmamHistoryGateway implements CmamHistoryGateway {
  async noteWorkspaceOpened(): Promise<void> {}
}
