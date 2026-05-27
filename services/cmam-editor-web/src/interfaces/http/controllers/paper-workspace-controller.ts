import type { OpenPaperWorkspaceUseCase } from "../../../application/open-paper-workspace-use-case";

export class PaperWorkspaceController {
  constructor(private readonly openPaperWorkspace: OpenPaperWorkspaceUseCase) {}

  open(input: { readonly paperId: string; readonly teamId: string; readonly userId: string }) {
    return this.openPaperWorkspace.execute(input);
  }
}
