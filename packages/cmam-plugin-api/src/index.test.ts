import { describe, expect, it } from "vitest";
import {
  createCmamPluginRegistry,
  type AssetProvider,
  type AuthProvider,
  type BrandingProvider,
  type CompileBackend,
  type IntegrationPlugin,
  type TemplateProvider,
} from "./index";

describe("createCmamPluginRegistry", () => {
  it("registers the six CMAM extension kinds with typed helpers", async () => {
    const registry = createCmamPluginRegistry();
    const compileBackend: CompileBackend = {
      kind: "CompileBackend",
      name: "cmam-compile-p0-descriptor",
      describeCompileBackend: () => ({
        backend: "local",
        ownerService: "cmam-compile",
        p0Status: "implemented-in-service",
        notes: "P0 local process backend lives inside cmam-compile.",
      }),
    };
    const templateProvider: TemplateProvider = {
      kind: "TemplateProvider",
      name: "cmam-plugin-templates-stub",
      listTemplates: async () => [],
      getTemplate: async () => undefined,
    };
    const integrationPlugin: IntegrationPlugin = {
      kind: "IntegrationPlugin",
      name: "cmam-plugin-mmp-stub",
      registerHooks: () => undefined,
    };
    const authProvider: AuthProvider = {
      kind: "AuthProvider",
      name: "cmam-plugin-auth-dev",
      resolveDevSession: async () => ({
        userId: "cmam-dev-user",
        teamId: "cmam-dev-team",
        displayName: "CMAM Dev User",
        roles: ["owner"],
        source: "dev",
      }),
    };
    const assetProvider: AssetProvider = {
      kind: "AssetProvider",
      name: "cmam-plugin-assets-stub",
      listPaperAssets: async () => [],
    };
    const brandingProvider: BrandingProvider = {
      kind: "BrandingProvider",
      name: "cmam-plugin-branding-default",
      resolveBranding: async () => ({
        productName: "CMAMSys",
        logoText: "CMAM",
        primaryColor: "#2563eb",
      }),
    };

    for (const extension of [
      compileBackend,
      templateProvider,
      integrationPlugin,
      authProvider,
      assetProvider,
      brandingProvider,
    ]) {
      registry.register(extension);
    }

    expect(registry.list()).toHaveLength(6);
    expect(registry.list("CompileBackend")).toEqual([
      expect.objectContaining({ name: "cmam-compile-p0-descriptor" }),
    ]);
    expect(registry.listByKind("TemplateProvider")[0]?.kind).toBe("TemplateProvider");
    expect(registry.getFirst("BrandingProvider")?.name).toBe("cmam-plugin-branding-default");
    await expect(registry.getFirst("TemplateProvider")?.listTemplates()).resolves.toEqual([]);
  });
});
