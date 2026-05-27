import type { CmamAuthGateway, CmamAuthUser } from "./cmam-auth-gateway";

export class DevAuthGateway implements CmamAuthGateway {
  async getCurrentUser(input: { readonly userId?: string; readonly teamId?: string }): Promise<CmamAuthUser> {
    return {
      userId: input.userId ?? "cmam-dev-user",
      teamId: input.teamId ?? "cmam-dev-team",
      displayName: "CMAM Dev User",
    };
  }
}
