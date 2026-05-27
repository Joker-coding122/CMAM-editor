import { CMAM_DEFAULT_ALLOWED_ORIGINS, parseAllowedOrigins } from "@cmam-editor/cmam-embed-protocol";

export interface CmamShellRuntimeConfig {
  readonly apiUrl: string;
  readonly allowedParentOrigins: readonly string[];
}

export function loadCmamShellRuntimeConfig(env = import.meta.env): CmamShellRuntimeConfig {
  const apiUrl = readEnv(env, "VITE_CMAM_API_URL") ?? "http://127.0.0.1:4000";
  const configuredOrigins = parseAllowedOrigins(readEnv(env, "VITE_CMAM_ALLOWED_PARENT_ORIGINS"));

  return {
    apiUrl: apiUrl.replace(/\/+$/, ""),
    allowedParentOrigins: configuredOrigins.length > 0 ? configuredOrigins : CMAM_DEFAULT_ALLOWED_ORIGINS,
  };
}

function readEnv(env: ImportMetaEnv, key: string): string | undefined {
  const value = env[key];
  return typeof value === "string" && value.length > 0 ? value : undefined;
}
