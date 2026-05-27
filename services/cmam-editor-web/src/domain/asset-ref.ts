import type { CmamProjectId } from "./paper-project";

export type CmamAssetId = string;

export interface CmamAssetRef {
  readonly assetId: CmamAssetId;
  readonly paperId: CmamProjectId;
  readonly path: string;
  readonly filename: string;
  readonly mediaType: string;
  readonly sizeBytes?: number;
  readonly source: "upload" | "team-material" | "program-result" | "stub";
}
