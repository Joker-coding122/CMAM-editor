import type { CmamPaperAsset, CmamPluginRegistry } from "@cmam-editor/cmam-plugin-api";
import type { CmamProjectId, CmamTeamId, CmamUserId } from "../domain/paper-project";

export interface ListPaperAssetsInput {
  readonly paperId: CmamProjectId;
  readonly teamId: CmamTeamId;
  readonly userId?: CmamUserId;
}

export class ListPaperAssetsUseCase {
  constructor(private readonly registry: CmamPluginRegistry) {}

  async execute(input: ListPaperAssetsInput): Promise<readonly CmamPaperAsset[]> {
    const provider = this.registry.getFirst("AssetProvider");
    if (!provider) {
      throw new Error("CMAM_ASSET_PROVIDER_NOT_REGISTERED");
    }

    return provider.listPaperAssets(input);
  }
}
