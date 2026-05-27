import type { CmamCollabConnection } from "../../domain/editor-session";

export interface CmamCollabGateway {
  getConnection(paperId: string, teamId: string): Promise<CmamCollabConnection>;
}
