import { describe, expect, it } from "vitest";
import { createCmamPluginRegistry } from "@cmam-editor/cmam-plugin-api";
import { createCmamAssetProvider } from "@cmam-editor/cmam-plugin-assets";
import { ListPaperAssetsUseCase } from "./list-paper-assets-use-case";

describe("ListPaperAssetsUseCase", () => {
  it("lists assets through the CMAM registry provider boundary", async () => {
    const registry = createCmamPluginRegistry();
    registry.register(createCmamAssetProvider({ backend: "stub" }));

    const assets = await new ListPaperAssetsUseCase(registry).execute({
      paperId: "cmam-paper-test",
      teamId: "cmam-team-test",
      userId: "cmam-dev-user",
    });

    expect(assets).toEqual([
      expect.objectContaining({ assetId: "cmam-asset-modeling-hand-demo" }),
      expect.objectContaining({ assetId: "cmam-asset-programmer-demo" }),
    ]);
  });

  it("fails clearly when no asset provider is registered", async () => {
    await expect(
      new ListPaperAssetsUseCase(createCmamPluginRegistry()).execute({
        paperId: "cmam-paper-test",
        teamId: "cmam-team-test",
      })
    ).rejects.toThrow("CMAM_ASSET_PROVIDER_NOT_REGISTERED");
  });
});
