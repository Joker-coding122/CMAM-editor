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

export type CmamWorkspaceHookName =
  | "compile.before"
  | "compile.after"
  | "save.after"
  | "project.created"
  | "ui.toolbar";

export interface CmamHookPayload {
  readonly paperId: string;
  readonly teamId: string;
  readonly userId?: string;
  readonly jobId?: string;
  readonly status?: string;
  readonly source?: "p0" | "stub" | "http";
  metadata?: Record<string, unknown>;
}

export type CmamHookHandler = (payload: CmamHookPayload) => void | Promise<void>;

export interface CmamHookBus {
  on(name: CmamWorkspaceHookName, handler: CmamHookHandler): void;
  emit(name: CmamWorkspaceHookName, payload: CmamHookPayload): Promise<void>;
}

export interface CmamBrandingContext {
  readonly paperId?: string;
  readonly teamId?: string;
  readonly userId?: string;
}

export interface CmamBrandingSnapshot {
  readonly productName: string;
  readonly logoText: string;
  readonly primaryColor: string;
  readonly menuLabel?: string;
  readonly sidebarLabel?: string;
}

export interface CmamPaperTemplate {
  readonly templateId: string;
  readonly title: string;
  readonly description?: string;
  readonly recommendedEngine?: "pdflatex" | "xelatex" | "tectonic";
  readonly competitionKind?: "mcm" | "icm" | "cumcm" | "school" | "blank";
  readonly files: readonly CmamTemplateFile[];
}

export interface CmamTemplateFile {
  readonly path: string;
  readonly content: string;
  readonly isRoot?: boolean;
}

export interface CmamAuthContext {
  readonly teamId?: string;
  readonly paperId?: string;
}

export interface CmamDevSession {
  readonly userId: string;
  readonly teamId: string;
  readonly displayName: string;
  readonly roles: readonly string[];
  readonly source: "dev" | "cmam";
}

export interface CmamAssetContext {
  readonly paperId: string;
  readonly teamId: string;
  readonly userId?: string;
}

export interface CmamPaperAsset {
  readonly assetId: string;
  readonly title: string;
  readonly source: "stub" | "http";
  readonly mediaType?: string;
  readonly uri?: string;
}

export interface CmamCompileBackendDescriptor {
  readonly backend: "local" | "docker" | "remote" | "noop";
  readonly ownerService: "cmam-compile";
  readonly p0Status: "implemented-in-service" | "placeholder";
  readonly notes: string;
}

export interface CompileBackend extends CmamExtension {
  readonly kind: "CompileBackend";
  describeCompileBackend(): CmamCompileBackendDescriptor;
}

export interface TemplateProvider extends CmamExtension {
  readonly kind: "TemplateProvider";
  listTemplates(): Promise<readonly CmamPaperTemplate[]>;
  getTemplate(id: string): Promise<CmamPaperTemplate | undefined>;
}

export interface IntegrationPlugin extends CmamExtension {
  readonly kind: "IntegrationPlugin";
  registerHooks(bus: CmamHookBus): void;
}

export interface AuthProvider extends CmamExtension {
  readonly kind: "AuthProvider";
  resolveDevSession(ctx: CmamAuthContext): Promise<CmamDevSession>;
}

export interface AssetProvider extends CmamExtension {
  readonly kind: "AssetProvider";
  listPaperAssets(ctx: CmamAssetContext): Promise<readonly CmamPaperAsset[]>;
}

export interface BrandingProvider extends CmamExtension {
  readonly kind: "BrandingProvider";
  resolveBranding(ctx: CmamBrandingContext): Promise<CmamBrandingSnapshot>;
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
  getFirst<K extends CmamExtensionKind>(kind: K): CmamExtensionByKind<K> | undefined;
  listByKind<K extends CmamExtensionKind>(kind: K): readonly CmamExtensionByKind<K>[];
}

export type CmamExtensionByKind<K extends CmamExtensionKind> = Extract<CmamRegisteredExtension, { readonly kind: K }>;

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
    getFirst<K extends CmamExtensionKind>(kind: K): CmamExtensionByKind<K> | undefined {
      return extensions.find(extension => extension.kind === kind) as CmamExtensionByKind<K> | undefined;
    },
    listByKind<K extends CmamExtensionKind>(kind: K): readonly CmamExtensionByKind<K>[] {
      return extensions.filter(extension => extension.kind === kind) as CmamExtensionByKind<K>[];
    },
  };
}
