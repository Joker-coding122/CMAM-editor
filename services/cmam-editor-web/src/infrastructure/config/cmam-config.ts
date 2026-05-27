import { z } from "zod";

const cmamEditorWebConfigSchema = z.object({
  CMAM_EDITOR_WEB_PORT: z.coerce.number().int().positive().default(3000),
  CMAM_EDITOR_WEB_HOST: z.string().default("127.0.0.1"),
  CMAM_SERVER_PORT: z.coerce.number().int().positive().default(4000),
  CMAM_SERVER_HOST: z.string().default("127.0.0.1"),
  CMAM_ALLOWED_ORIGINS: z.string().default("http://localhost:3000,http://localhost:5173"),
  CMAM_AUTH_BACKEND: z.enum(["dev", "cmam"]).default("dev"),
  CMAM_ASSETS_BACKEND: z.enum(["stub", "http"]).default("stub"),
  CMAM_MMP_BACKEND: z.enum(["stub", "http"]).default("stub"),
  CMAM_COMPILE_GATEWAY: z.enum(["local", "http"]).default("local"),
  CMAM_COMPILE_HTTP_BASE_URL: z.string().url().optional(),
  CMAM_EXPOSE_COMPILE_HTTP: z.enum(["true", "false"]).default("false").transform(value => value === "true"),
  CMAM_COMPILE_URL: z.string().url().optional(),
  CMAM_DOC_SYNC_URL: z.string().url().optional(),
  CMAM_COLLAB_URL: z.string().url().optional(),
  CMAM_ASSET_URL: z.string().url().optional(),
  CMAM_PROJECT_HISTORY_URL: z.string().url().optional(),
});

export type CmamEditorWebConfig = z.infer<typeof cmamEditorWebConfigSchema>;

export function loadCmamEditorWebConfig(env: Record<string, string | undefined> = process.env): CmamEditorWebConfig {
  return cmamEditorWebConfigSchema.parse(env);
}
