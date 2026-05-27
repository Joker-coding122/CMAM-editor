import { describe, expect, it } from "vitest";
import { createCmamAssetProvider, createHttpAssetProvider, createStubAssetProvider } from "./index";

describe("cmam asset providers", () => {
  it("returns Prompt 5 demo assets from the P0 stub", async () => {
    const provider = createStubAssetProvider();

    await expect(
      provider.listPaperAssets({
        paperId: "cmam-paper-test",
        teamId: "cmam-team-test",
      })
    ).resolves.toEqual([
      expect.objectContaining({
        assetId: "cmam-asset-modeling-hand-demo",
        source: "stub",
      }),
      expect.objectContaining({
        assetId: "cmam-asset-programmer-demo",
        source: "stub",
      }),
    ]);
    expect(provider.kind).toBe("AssetProvider");
    expect(createCmamAssetProvider({ backend: "stub" }).name).toBe("cmam-plugin-assets-stub");
  });

  it("keeps the HTTP asset provider as NotImplemented", async () => {
    await expect(
      createHttpAssetProvider().listPaperAssets({
        paperId: "cmam-paper-test",
        teamId: "cmam-team-test",
      })
    ).rejects.toThrow("CMAM_NOT_IMPLEMENTED_HTTP_ASSET_PROVIDER");
  });
});
