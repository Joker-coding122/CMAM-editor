import type { CmamAssetRef } from "../../domain/asset-ref";

export interface CmamAssetGateway {
  listAssets(input: { readonly paperId: string; readonly teamId: string }): Promise<readonly CmamAssetRef[]>;
}
