import type { CmamAuthGateway, CmamAuthUser } from "./cmam-auth-gateway";

export class HttpCmamAuthGateway implements CmamAuthGateway {
  async getCurrentUser(): Promise<CmamAuthUser> {
    throw new Error("CMAM_NOT_IMPLEMENTED_HTTP_AUTH_GATEWAY");
  }
}
