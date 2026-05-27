import type { CmamCollaborator } from "../domain/paper-member";

export interface AuthorizePaperActionInput {
  readonly collaborator: CmamCollaborator;
  readonly action: "read" | "write" | "compile" | "admin";
}

export class AuthorizePaperActionUseCase {
  execute(input: AuthorizePaperActionInput): boolean {
    return input.collaborator.capabilities.includes(input.action);
  }
}
