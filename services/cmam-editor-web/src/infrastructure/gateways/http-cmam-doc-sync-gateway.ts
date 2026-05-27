import type { CmamDocSyncGateway } from "./cmam-doc-sync-gateway";

export class HttpCmamDocSyncGateway implements CmamDocSyncGateway {
  async ensureWorkspaceReady(): Promise<void> {
    throw new Error("CMAM_NOT_IMPLEMENTED_HTTP_DOC_SYNC_GATEWAY");
  }
}
