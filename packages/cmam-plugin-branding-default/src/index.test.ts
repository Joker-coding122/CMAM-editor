import { describe, expect, it } from "vitest";
import { createDefaultBrandingProvider } from "./index";

describe("createDefaultBrandingProvider", () => {
  it("resolves the CMAMSys P0 branding snapshot", async () => {
    const provider = createDefaultBrandingProvider();

    await expect(provider.resolveBranding({ paperId: "cmam-paper-test" })).resolves.toMatchObject({
      productName: "CMAMSys",
      logoText: "CMAM",
      primaryColor: "#2563eb",
    });
    expect(provider.kind).toBe("BrandingProvider");
  });
});
