import type { BrandingProvider } from "@cmam-editor/cmam-plugin-api";
import type { CmamCollabGateway } from "../infrastructure/gateways/cmam-collab-gateway";
import type { CmamHistoryGateway } from "../infrastructure/gateways/cmam-history-gateway";
import type { CmamHookBus } from "../infrastructure/events/cmam-event-bus";
import type { CmamEditorSession } from "../domain/editor-session";
import type { CmamProjectId, CmamTeamId, CmamUserId } from "../domain/paper-project";
import type { PaperProjectRepository } from "../domain/repositories/paper-project-repository";
import type { PaperTreeRepository } from "../domain/repositories/paper-tree-repository";

export interface OpenPaperWorkspaceInput {
  readonly paperId: CmamProjectId;
  readonly teamId: CmamTeamId;
  readonly userId: CmamUserId;
}

export class OpenPaperWorkspaceUseCase {
  constructor(
    private readonly projects: PaperProjectRepository,
    private readonly trees: PaperTreeRepository,
    private readonly collab: CmamCollabGateway,
    private readonly history: CmamHistoryGateway,
    private readonly hooks: CmamHookBus,
    private readonly branding: BrandingProvider
  ) {}

  async execute(input: OpenPaperWorkspaceInput): Promise<CmamEditorSession> {
    const project = await this.projects.findById(input.paperId, input.teamId);
    if (!project) {
      throw new Error("CMAM_PAPER_NOT_FOUND");
    }

    const tree = await this.trees.findByPaperId(input.paperId, input.teamId);
    if (!tree) {
      throw new Error("CMAM_PAPER_TREE_NOT_FOUND");
    }

    const session: CmamEditorSession = {
      sessionId: `cmam-session-${input.paperId}-${input.userId}`,
      userId: input.userId,
      project,
      tree,
      currentUser: {
        userId: input.userId,
        teamId: input.teamId,
        paperId: input.paperId,
        role: "owner",
        capabilities: ["read", "write", "compile"],
      },
      branding: await this.branding.resolveBranding(input),
      collab: await this.collab.getConnection(input.paperId, input.teamId),
      compileEndpoint: `/api/cmam/papers/${input.paperId}/compile-jobs`,
    };

    await this.history.noteWorkspaceOpened(input.paperId, input.teamId);
    await this.hooks.emit("ui.toolbar", {
      paperId: input.paperId,
      teamId: input.teamId,
      userId: input.userId,
      source: "p0",
      metadata: {
        toolbar: "writer-latex",
      },
    });

    return session;
  }
}
