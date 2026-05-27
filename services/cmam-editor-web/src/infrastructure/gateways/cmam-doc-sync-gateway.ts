export interface CmamDocSyncGateway {
  ensureWorkspaceReady(input: { readonly paperId: string; readonly teamId: string }): Promise<void>;
}
