import type { AuthorizePaperActionUseCase } from "../../../application/authorize-paper-action-use-case";
import type { CmamCollaborator } from "../../../domain/paper-member";

export class PaperAccessMiddleware {
  constructor(private readonly authorizePaperAction: AuthorizePaperActionUseCase) {}

  can(input: { readonly collaborator: CmamCollaborator; readonly action: "read" | "write" | "compile" | "admin" }): boolean {
    return this.authorizePaperAction.execute(input);
  }
}
