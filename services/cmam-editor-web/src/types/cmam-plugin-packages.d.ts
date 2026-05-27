declare module "@cmam-editor/cmam-plugin-ai" {
  import type { IntegrationPlugin } from "@cmam-editor/cmam-plugin-api";

  export const cmamPluginAiPlaceholder: {
    readonly name: "cmam-plugin-ai";
    readonly ownership: "plugin";
    readonly prompt: "Prompt 5";
    readonly status: "placeholder";
  };
  export function createCmamAiPlaceholderPlugin(): IntegrationPlugin;
}

declare module "@cmam-editor/cmam-plugin-assets" {
  import type { AssetProvider } from "@cmam-editor/cmam-plugin-api";

  export type CmamAssetsBackend = "stub" | "http";
  export interface CmamAssetProviderOptions {
    readonly backend?: CmamAssetsBackend;
  }
  export function createStubAssetProvider(): AssetProvider;
  export function createHttpAssetProvider(): AssetProvider;
  export function createCmamAssetProvider(options?: CmamAssetProviderOptions): AssetProvider;
}

declare module "@cmam-editor/cmam-plugin-auth-cmam" {
  import type { AuthProvider } from "@cmam-editor/cmam-plugin-api";

  export type CmamAuthBackend = "dev" | "cmam";
  export interface CmamAuthProviderOptions {
    readonly backend?: CmamAuthBackend;
  }
  export function createDevAuthProvider(): AuthProvider;
  export function createCmamSsoAuthProvider(): AuthProvider;
  export function createCmamAuthProvider(options?: CmamAuthProviderOptions): AuthProvider;
}

declare module "@cmam-editor/cmam-plugin-branding-default" {
  import type { BrandingProvider } from "@cmam-editor/cmam-plugin-api";

  export function createDefaultBrandingProvider(): BrandingProvider;
}

declare module "@cmam-editor/cmam-plugin-mmp" {
  import type { CmamHookPayload, IntegrationPlugin } from "@cmam-editor/cmam-plugin-api";

  export type CmamMmpBackend = "stub" | "http";
  export interface CmamMmpIntegrationPlugin extends IntegrationPlugin {
    getRecordedHooks(): readonly CmamHookPayload[];
  }
  export interface CmamMmpIntegrationPluginOptions {
    readonly backend?: CmamMmpBackend;
    readonly stubPath?: string;
  }
  export function createCmamMmpIntegrationPlugin(
    options?: CmamMmpIntegrationPluginOptions
  ): CmamMmpIntegrationPlugin;
  export function createHttpMmpIntegrationPlugin(): CmamMmpIntegrationPlugin;
}

declare module "@cmam-editor/cmam-plugin-templates" {
  import type { CmamPaperTemplate, TemplateProvider } from "@cmam-editor/cmam-plugin-api";

  export const cmamBlankPaperTemplate: CmamPaperTemplate;
  export const cmamMcmPaperTemplate: CmamPaperTemplate;
  export const cmamIcmPaperTemplate: CmamPaperTemplate;
  export const cmamCumcmPaperTemplate: CmamPaperTemplate;
  export const cmamSchoolPaperTemplate: CmamPaperTemplate;
  export function createCmamTemplatesProvider(): TemplateProvider;
}
