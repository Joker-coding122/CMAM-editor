import { z } from "zod";

const cmamEditorServerConfigSchema = z.object({
  CMAM_SERVER_PORT: z.coerce.number().int().positive().default(4000),
  CMAM_SERVER_HOST: z.string().default("127.0.0.1"),
});

export type CmamEditorServerConfig = z.infer<typeof cmamEditorServerConfigSchema>;

export function loadCmamEditorServerConfig(env: Record<string, string | undefined> = {}): CmamEditorServerConfig {
  return cmamEditorServerConfigSchema.parse(env);
}
