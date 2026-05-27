import { useEffect, useMemo, useState } from "react";
import { CmamEditorShell } from "../app/CmamEditorShell";
import { createCmamApiClient, type CmamEditorSession } from "../lib/cmam-api-client";
import { startCmamEmbedHost, type CmamEmbedAppliedContext } from "../lib/cmam-embed-host";
import { loadCmamShellRuntimeConfig } from "../lib/cmam-runtime-config";

export function EmbedHostPage() {
  const config = useMemo(() => loadCmamShellRuntimeConfig(), []);
  const [context, setContext] = useState<CmamEmbedAppliedContext | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return startCmamEmbedHost({
      apiUrl: config.apiUrl,
      allowedOrigins: config.allowedParentOrigins,
      onContextApplied(nextContext) {
        setError(null);
        setContext((current) => {
          if (
            current &&
            current.session.project.paperId === nextContext.session.project.paperId &&
            current.payload.teamId === nextContext.payload.teamId &&
            current.payload.userId === nextContext.payload.userId
          ) {
            return current;
          }
          return nextContext;
        });
      },
      onError(nextError) {
        setError(nextError.message);
      },
    });
  }, [config.allowedParentOrigins, config.apiUrl]);

  if (context) {
    return (
      <EmbeddedShell
        apiUrl={config.apiUrl}
        token={context.token}
        session={context.session}
      />
    );
  }

  return (
    <main className="cmam-embed-wait">
      <section>
        <p className="cmam-setup__eyebrow">cmam-editor-shell</p>
        <h1>等待 CMAMSys 初始化</h1>
        <p>{error ?? "iframe 已加载，正在等待 cmam:init。"}</p>
      </section>
    </main>
  );
}

function EmbeddedShell(props: {
  readonly apiUrl: string;
  readonly token: string;
  readonly session: CmamEditorSession;
}) {
  const api = useMemo(
    () => createCmamApiClient({ baseUrl: props.apiUrl, token: props.token }),
    [props.apiUrl, props.token]
  );
  return <CmamEditorShell api={api} initialSession={props.session} token={props.token} mode="embed" />;
}
