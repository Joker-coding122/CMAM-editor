export type CmamExtensionKind =
  | "CompileBackend"
  | "TemplateProvider"
  | "IntegrationPlugin"
  | "AuthProvider"
  | "AssetProvider"
  | "BrandingProvider";

export interface CmamExtension {
  readonly kind: CmamExtensionKind;
  readonly name: string;
}

export interface CompileBackend extends CmamExtension {
  readonly kind: "CompileBackend";
}

export interface TemplateProvider extends CmamExtension {
  readonly kind: "TemplateProvider";
}

export interface IntegrationPlugin extends CmamExtension {
  readonly kind: "IntegrationPlugin";
}

export interface AuthProvider extends CmamExtension {
  readonly kind: "AuthProvider";
}

export interface AssetProvider extends CmamExtension {
  readonly kind: "AssetProvider";
}

export interface BrandingProvider extends CmamExtension {
  readonly kind: "BrandingProvider";
}

export type CmamRegisteredExtension =
  | CompileBackend
  | TemplateProvider
  | IntegrationPlugin
  | AuthProvider
  | AssetProvider
  | BrandingProvider;

export interface CmamPluginRegistry {
  register(extension: CmamRegisteredExtension): void;
  list(kind?: CmamExtensionKind): readonly CmamRegisteredExtension[];
}

export function createCmamPluginRegistry(): CmamPluginRegistry {
  const extensions: CmamRegisteredExtension[] = [];

  return {
    register(extension) {
      extensions.push(extension);
    },
    list(kind) {
      return kind
        ? extensions.filter(extension => extension.kind === kind)
        : [...extensions];
    },
  };
}
