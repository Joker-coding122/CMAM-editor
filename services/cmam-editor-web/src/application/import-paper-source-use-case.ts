import type { CmamAssetRef } from "../domain/asset-ref";

export interface ImportPaperSourceInput {
  readonly paperId: string;
  readonly teamId: string;
  readonly userId: string;
}

export class ImportPaperSourceUseCase {
  async execute(_input: ImportPaperSourceInput): Promise<readonly CmamAssetRef[]> {
    throw new Error("CMAM_NOT_IMPLEMENTED_IMPORT_PAPER_SOURCE");
  }
}
