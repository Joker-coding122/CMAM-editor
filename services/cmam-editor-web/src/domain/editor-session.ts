import type { CmamBrandingSnapshot } from "@cmam-editor/cmam-plugin-api";
import type { CmamPaperTree } from "./paper-tree";
import type { CmamCollaborator } from "./paper-member";
import type { CmamProject, CmamUserId } from "./paper-project";

export interface CmamCollabConnection {
  readonly enabled: boolean;
  readonly endpoint?: string;
}

export interface CmamEditorSession {
  readonly sessionId: string;
  readonly userId: CmamUserId;
  readonly project: CmamProject;
  readonly tree: CmamPaperTree;
  readonly currentUser: CmamCollaborator;
  readonly branding: CmamBrandingSnapshot;
  readonly collab: CmamCollabConnection;
  readonly compileEndpoint: string;
}
