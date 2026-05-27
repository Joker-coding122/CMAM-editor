import type { CmamAuthGateway, CmamAuthUser } from "../../../infrastructure/gateways/cmam-auth-gateway";

export class CmamAuthMiddleware {
  constructor(private readonly auth: CmamAuthGateway) {}

  resolveUser(input: { readonly userId?: string; readonly teamId?: string }): Promise<CmamAuthUser> {
    return this.auth.getCurrentUser(input);
  }
}
