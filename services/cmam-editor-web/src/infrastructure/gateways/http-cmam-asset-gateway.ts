import type { CmamAssetGateway } from "./cmam-asset-gateway";
import type { CmamAssetRef } from "../../domain/asset-ref";

export class HttpCmamAssetGateway implements CmamAssetGateway {
  async listAssets(): Promise<readonly CmamAssetRef[]> {
    throw new Error("CMAM_NOT_IMPLEMENTED_HTTP_ASSET_GATEWAY");
  }
}
