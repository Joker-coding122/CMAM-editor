import { createCmamEditorWebServerComposition, loadCmamEditorWebConfig } from "@cmam-editor/cmam-editor-web";
import { loadCmamEditorServerConfig } from "./config";

const serverConfig = loadCmamEditorServerConfig(process.env);
const webConfig = loadCmamEditorWebConfig({
  ...process.env,
  CMAM_SERVER_HOST: serverConfig.CMAM_SERVER_HOST,
  CMAM_SERVER_PORT: String(serverConfig.CMAM_SERVER_PORT),
});

const composition = createCmamEditorWebServerComposition({ config: webConfig });
const server = await composition.app.listen({
  host: serverConfig.CMAM_SERVER_HOST,
  port: serverConfig.CMAM_SERVER_PORT,
});

const shutdown = () => {
  server.close(() => {
    process.exit(0);
  });
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

console.log(
  `cmam-editor-server listening on http://${serverConfig.CMAM_SERVER_HOST}:${serverConfig.CMAM_SERVER_PORT}`
);
