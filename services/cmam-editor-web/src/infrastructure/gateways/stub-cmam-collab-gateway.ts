import type { CmamCollabGateway } from "./cmam-collab-gateway";
import type { CmamCollabConnection } from "../../domain/editor-session";

export class StubCmamCollabGateway implements CmamCollabGateway {
  async getConnection(): Promise<CmamCollabConnection> {
    return { enabled: false };
  }
}
