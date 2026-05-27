import type { CmamCollabGateway } from "./cmam-collab-gateway";
import type { CmamCollabConnection } from "../../domain/editor-session";

export class HttpCmamCollabGateway implements CmamCollabGateway {
  async getConnection(): Promise<CmamCollabConnection> {
    throw new Error("CMAM_NOT_IMPLEMENTED_HTTP_COLLAB_GATEWAY");
  }
}
