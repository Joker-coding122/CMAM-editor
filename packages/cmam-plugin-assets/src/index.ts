import type { AssetProvider, CmamPaperAsset } from "@cmam-editor/cmam-plugin-api";

export type CmamAssetsBackend = "stub" | "http";

export interface CmamAssetProviderOptions {
  readonly backend?: CmamAssetsBackend;
}

export const cmamStubPaperAssets: readonly CmamPaperAsset[] = [
  {
    assetId: "cmam-asset-modeling-hand-demo",
    title: "Modeling hand demo material",
    source: "stub",
    mediaType: "application/json",
    uri: "cmam-stub://assets/modeling-hand-demo.json",
  },
  {
    assetId: "cmam-asset-programmer-demo",
    title: "Programmer result demo",
    source: "stub",
    mediaType: "text/plain",
    uri: "cmam-stub://assets/programmer-demo.txt",
  },
];

export function createStubAssetProvider(): AssetProvider {
  return {
    kind: "AssetProvider",
    name: "cmam-plugin-assets-stub",
    async listPaperAssets() {
      return cmamStubPaperAssets;
    },
  };
}

export function createHttpAssetProvider(): AssetProvider {
  return {
    kind: "AssetProvider",
    name: "cmam-plugin-assets-http",
    async listPaperAssets() {
      // CMAMSys Assets HTTP API 尚未上线，P0 只保留切换点。
      throw new Error("CMAM_NOT_IMPLEMENTED_HTTP_ASSET_PROVIDER");
    },
  };
}

export function createCmamAssetProvider(options: CmamAssetProviderOptions = {}): AssetProvider {
  const backend = options.backend ?? readCmamEnv("CMAM_ASSETS_BACKEND") ?? "stub";
  return backend === "http" ? createHttpAssetProvider() : createStubAssetProvider();
}

function readCmamEnv(name: string): CmamAssetsBackend | undefined {
  const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
  const value = env?.[name];
  return value === "http" || value === "stub" ? value : undefined;
}
