import type { CmamTeamId, CmamUserId } from "../../domain/paper-project";

export interface CmamAuthUser {
  readonly userId: CmamUserId;
  readonly teamId: CmamTeamId;
  readonly displayName: string;
}

export interface CmamAuthGateway {
  getCurrentUser(input: { readonly userId?: string; readonly teamId?: string }): Promise<CmamAuthUser>;
}
