import type { BrandingProvider } from "@cmam-editor/cmam-plugin-api";

export function createDefaultBrandingProvider(): BrandingProvider {
  return {
    kind: "BrandingProvider",
    name: "cmam-plugin-branding-default",
    async resolveBranding() {
      return {
        productName: "CMAMSys",
        logoText: "CMAM",
        primaryColor: "#2563eb",
        menuLabel: "CMAM Editor",
        sidebarLabel: "Paper Workspace",
      };
    },
  };
}
