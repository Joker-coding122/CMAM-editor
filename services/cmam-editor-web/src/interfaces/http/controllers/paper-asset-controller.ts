import type { ListPaperAssetsUseCase } from "../../../application/list-paper-assets-use-case";
import { serializeAsset } from "../cmam-editor-web-dto";

export class PaperAssetController {
  constructor(private readonly listPaperAssets?: ListPaperAssetsUseCase) {}

  async list(input: { readonly paperId: string; readonly teamId: string; readonly userId: string }) {
    if (!this.listPaperAssets) {
      throw new Error("CMAM_ASSET_PROVIDER_NOT_REGISTERED");
    }
    const assets = await this.listPaperAssets.execute(input);
    return { assets: assets.map(serializeAsset) };
  }

  upload(): never {
    throw new Error("CMAM_NOT_IMPLEMENTED_UPLOAD_PAPER_ASSET");
  }

  download(): never {
    throw new Error("CMAM_NOT_IMPLEMENTED_DOWNLOAD_PAPER_ASSET");
  }
}
