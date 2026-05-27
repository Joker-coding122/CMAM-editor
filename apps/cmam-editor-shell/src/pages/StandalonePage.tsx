import { FormEvent, useEffect, useMemo, useState } from "react";
import { buildCmamDevToken } from "@cmam-editor/cmam-embed-protocol";
import { CmamEditorShell } from "../app/CmamEditorShell";
import {
  CmamApiError,
  createCmamApiClient,
  type CmamEditorSession,
  type CmamPaperTemplate,
} from "../lib/cmam-api-client";
import { loadCmamShellRuntimeConfig } from "../lib/cmam-runtime-config";

export function StandalonePage() {
  const config = useMemo(() => loadCmamShellRuntimeConfig(), []);
  const query = useMemo(() => new URLSearchParams(window.location.search), []);
  const userId = query.get("userId") ?? "u1";
  const teamId = query.get("teamId") ?? "t1";
  const displayName = query.get("displayName") ?? "Dev";
  const token = useMemo(() => buildCmamDevToken(userId, teamId, displayName), [displayName, teamId, userId]);
  const api = useMemo(() => createCmamApiClient({ baseUrl: config.apiUrl, token }), [config.apiUrl, token]);
  const [session, setSession] = useState<CmamEditorSession | null>(null);
  const [templates, setTemplates] = useState<readonly CmamPaperTemplate[]>([]);
  const [templateId, setTemplateId] = useState(query.get("templateId") ?? "");
  const [title, setTitle] = useState("CMAM LaTeX Draft");
  const [status, setStatus] = useState("正在连接 cmam-editor-server...");
  const [error, setError] = useState<string | null>(null);
  const paperId = query.get("paperId");

  useEffect(() => {
    let cancelled = false;

    async function boot() {
      try {
        setError(null);
        const { templates: loadedTemplates } = await api.listTemplates();
        if (cancelled) {
          return;
        }
        setTemplates(loadedTemplates);
        if (!query.get("templateId") && loadedTemplates[0]) {
          setTemplateId(loadedTemplates[0].templateId);
        }
        if (paperId) {
          const opened = await api.openWorkspace(paperId);
          if (!cancelled) {
            setSession(opened.session);
          }
        }
        setStatus(paperId ? "已打开项目" : "选择模板后创建论文项目");
      } catch (caught) {
        if (!cancelled) {
          setError(messageForError(caught));
          setStatus("连接失败");
        }
      }
    }

    void boot();
    return () => {
      cancelled = true;
    };
  }, [api, paperId, query]);

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    try {
      setError(null);
      setStatus("正在创建论文项目...");
      const { project } = await api.createPaper({
        title,
        templateId: templateId || undefined,
      });
      const { session: opened } = await api.openWorkspace(project.paperId);
      setSession(opened);
      setStatus("已创建项目");
    } catch (caught) {
      setError(messageForError(caught));
      setStatus("创建失败");
    }
  }

  if (session) {
    return <CmamEditorShell api={api} initialSession={session} token={token} mode="standalone" />;
  }

  return (
    <main className="cmam-setup">
      <section className="cmam-setup__panel">
        <div>
          <p className="cmam-setup__eyebrow">cmam-editor-shell</p>
          <h1>创建 LaTeX 论文项目</h1>
          <p className="cmam-setup__status">{status}</p>
        </div>
        <form className="cmam-setup__form" onSubmit={handleCreate}>
          <label>
            标题
            <input value={title} onChange={event => setTitle(event.target.value)} required />
          </label>
          <label>
            模板
            <select value={templateId} onChange={event => setTemplateId(event.target.value)}>
              {templates.map(template => (
                <option key={template.templateId} value={template.templateId}>
                  {template.title}
                </option>
              ))}
            </select>
          </label>
          {error ? <p className="cmam-setup__error">{error}</p> : null}
          <button type="submit" disabled={templates.length === 0}>
            新建并打开
          </button>
        </form>
      </section>
    </main>
  );
}

function messageForError(error: unknown): string {
  if (error instanceof CmamApiError) {
    return error.message;
  }
  return error instanceof Error ? error.message : "未知错误";
}
