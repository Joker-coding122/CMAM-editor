import type { AuthProvider } from "@cmam-editor/cmam-plugin-api";

export type CmamAuthBackend = "dev" | "cmam";

export interface CmamAuthProviderOptions {
  readonly backend?: CmamAuthBackend;
}

export function createDevAuthProvider(): AuthProvider {
  const env = readCmamEnvRecord();

  return {
    kind: "AuthProvider",
    name: "cmam-plugin-auth-dev",
    async resolveDevSession(ctx) {
      return {
        userId: env.CMAM_DEV_USER_ID ?? "cmam-dev-user",
        teamId: ctx.teamId ?? env.CMAM_DEV_TEAM_ID ?? "cmam-dev-team",
        displayName: env.CMAM_DEV_DISPLAY_NAME ?? "CMAM Dev User",
        roles: ["owner", "writer"],
        source: "dev",
      };
    },
  };
}

export function createCmamSsoAuthProvider(): AuthProvider {
  return {
    kind: "AuthProvider",
    name: "cmam-plugin-auth-cmam-sso",
    async resolveDevSession() {
      // CMAMSys Auth/SSO API 尚未上线，P0 只保留切换点。
      throw new Error("CMAM_NOT_IMPLEMENTED_CMAM_SSO_AUTH_PROVIDER");
    },
  };
}

export function createCmamAuthProvider(options: CmamAuthProviderOptions = {}): AuthProvider {
  const backend = options.backend ?? readCmamEnv("CMAM_AUTH_BACKEND") ?? "dev";
  return backend === "cmam" ? createCmamSsoAuthProvider() : createDevAuthProvider();
}

function readCmamEnv(name: string): CmamAuthBackend | undefined {
  const env = readCmamEnvRecord();
  const value = env?.[name];
  return value === "cmam" || value === "dev" ? value : undefined;
}

function readCmamEnvRecord(): Record<string, string | undefined> {
  return (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {};
}
