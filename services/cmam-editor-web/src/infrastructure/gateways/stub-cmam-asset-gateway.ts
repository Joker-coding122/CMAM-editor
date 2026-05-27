import type { CmamAssetGateway } from "./cmam-asset-gateway";
import type { CmamAssetRef } from "../../domain/asset-ref";

export class StubCmamAssetGateway implements CmamAssetGateway {
  async listAssets(input: { readonly paperId: string }): Promise<readonly CmamAssetRef[]> {
    return [
      {
        assetId: `cmam-asset-${input.paperId}-figure`,
        paperId: input.paperId,
        path: "figures/placeholder.png",
        filename: "placeholder.png",
        mediaType: "image/png",
        source: "stub",
      },
    ];
  }
}
