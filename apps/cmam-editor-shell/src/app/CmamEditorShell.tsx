import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { EditorView } from "@codemirror/view";
import { latex } from "codemirror-lang-latex";
import type {
  CmamApiClient,
  CmamCompileJob,
  CmamEditorSession,
  CmamPaperDocument,
  CmamPaperTreeNode,
} from "../lib/cmam-api-client";
import { findRootDocument, listPaperDocuments } from "../lib/cmam-paper-tree";

export interface CmamEditorShellProps {
  readonly api: CmamApiClient;
  readonly initialSession: CmamEditorSession;
  readonly token: string;
  readonly mode: "standalone" | "embed";
}

type ShellStatus = "idle" | "loading" | "saving" | "compiling" | "success" | "failed";
type OutputTab = "pdf" | "log";

export function CmamEditorShell(props: CmamEditorShellProps) {
  const [session] = useState(props.initialSession);
  const documents = useMemo(() => listPaperDocuments(session.tree.root), [session.tree.root]);
  const rootDocument = useMemo(() => findRootDocument(session.tree.root), [session.tree.root]);
  const [activeDocument, setActiveDocument] = useState<CmamPaperDocument | undefined>(rootDocument ?? documents[0]);
  const [content, setContent] = useState("");
  const [savedContent, setSavedContent] = useState("");
  const [status, setStatus] = useState<ShellStatus>("idle");
  const [statusText, setStatusText] = useState("已打开 workspace");
  const [outputTab, setOutputTab] = useState<OutputTab>("pdf");
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [logText, setLogText] = useState("尚未编译。");
  const loadIdRef = useRef(0);
  const dirty = content !== savedContent;

  const saveActiveDocument = useCallback(async () => {
    if (!activeDocument || content === savedContent) {
      return;
    }
    setStatus("saving");
    setStatusText("正在保存...");
    try {
      const { documentContent } = await props.api.updateDocumentContent(
        session.project.paperId,
        activeDocument.path,
        content
      );
      setSavedContent(documentContent.content);
      setStatus("idle");
      setStatusText(`已保存 ${activeDocument.path}`);
    } catch (error) {
      setStatus("failed");
      setStatusText(messageForError(error));
      throw error;
    }
  }, [activeDocument, content, props.api, savedContent, session.project.paperId]);

  useEffect(() => {
    if (!activeDocument) {
      return;
    }
    const loadId = loadIdRef.current + 1;
    loadIdRef.current = loadId;
    setStatus("loading");
    setStatusText(`正在打开 ${activeDocument.path}...`);
    props.api
      .getDocumentContent(session.project.paperId, activeDocument.path)
      .then(({ documentContent }) => {
        if (loadIdRef.current !== loadId) {
          return;
        }
        setContent(documentContent.content);
        setSavedContent(documentContent.content);
        setStatus("idle");
        setStatusText(`正在编辑 ${activeDocument.path}`);
      })
      .catch(error => {
        if (loadIdRef.current !== loadId) {
          return;
        }
        setStatus("failed");
        setStatusText(messageForError(error));
      });
  }, [activeDocument, props.api, session.project.paperId]);

  useEffect(() => {
    if (!dirty || status === "loading") {
      return;
    }
    const timer = window.setTimeout(() => {
      void saveActiveDocument().catch(() => undefined);
    }, 800);
    return () => window.clearTimeout(timer);
  }, [dirty, saveActiveDocument, status]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void saveActiveDocument().catch(() => undefined);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [saveActiveDocument]);

  useEffect(() => {
    return () => {
      if (pdfUrl) {
        URL.revokeObjectURL(pdfUrl);
      }
    };
  }, [pdfUrl]);

  async function selectDocument(document: CmamPaperDocument) {
    if (document.path === activeDocument?.path) {
      return;
    }
    try {
      await saveActiveDocument();
      setActiveDocument(document);
    } catch {
      setOutputTab("log");
    }
  }

  async function compile() {
    if (!rootDocument) {
      setStatus("failed");
      setStatusText("没有找到可编译的根文档。");
      return;
    }
    try {
      await saveActiveDocument();
      setStatus("compiling");
      setStatusText("正在编译...");
      const { job } = await props.api.requestCompile(session.project.paperId, {
        rootDocumentId: rootDocument.documentId,
      });
      await applyCompileResult(job);
    } catch (error) {
      setStatus("failed");
      setStatusText(messageForError(error));
      setOutputTab("log");
      setLogText(`编译请求失败：${messageForError(error)}`);
    }
  }

  async function applyCompileResult(job: CmamCompileJob) {
    const pdfArtifact = job.artifacts.find(artifact => artifact.artifactName === "output.pdf");
    if (job.status === "success" && pdfArtifact) {
      const pdfBlob = await props.api.downloadArtifact(session.project.paperId, job.jobId, pdfArtifact.artifactName);
      if (pdfUrl) {
        URL.revokeObjectURL(pdfUrl);
      }
      setPdfUrl(URL.createObjectURL(pdfBlob));
      setOutputTab("pdf");
      setStatus("success");
      setStatusText("编译成功");
      setLogText(formatJobSummary(job));
      return;
    }

    const logArtifact =
      job.artifacts.find(artifact => artifact.artifactName === "output.log") ??
      job.artifacts.find(artifact => artifact.artifactName === job.logSummary?.logArtifactName);
    const nextLog = logArtifact
      ? await (await props.api.downloadArtifact(session.project.paperId, job.jobId, logArtifact.artifactName)).text()
      : formatJobSummary(job);
    setLogText(`未生成 PDF。可能是未安装 TeX 或 LaTeX 编译失败。\n\n${nextLog}`);
    setOutputTab("log");
    setStatus("failed");
    setStatusText(job.errorSummary ?? job.logSummary?.message ?? "编译失败，已显示日志");
  }

  return (
    <main className="cmam-shell">
      <header className="cmam-topbar">
        <div className="cmam-brand" style={{ borderColor: session.branding.primaryColor }}>
          <span>{session.branding.logoText}</span>
          <strong>{session.branding.productName}</strong>
        </div>
        <div className="cmam-meta">
          <span>{props.mode}</span>
          <span>paper {session.project.paperId}</span>
          <span>team {session.project.teamId}</span>
          {session.project.templateId ? <span>{session.project.templateId}</span> : null}
        </div>
        <div className="cmam-actions">
          <span className={`cmam-status cmam-status--${status}`}>{dirty ? "未保存" : statusText}</span>
          <button type="button" onClick={() => void saveActiveDocument().catch(() => undefined)} disabled={!dirty}>
            保存
          </button>
          <button type="button" onClick={() => void compile()} disabled={status === "compiling" || status === "saving"}>
            {status === "compiling" ? "编译中" : "编译"}
          </button>
        </div>
      </header>
      <section className="cmam-workbench">
        <aside className="cmam-sidebar">
          <div className="cmam-pane-title">{session.branding.sidebarLabel ?? "Paper Workspace"}</div>
          <PaperTree node={session.tree.root} activePath={activeDocument?.path} onSelect={document => void selectDocument(document)} />
        </aside>
        <section className="cmam-editor-pane">
          <div className="cmam-editor-tab">{activeDocument?.path ?? "No document"}</div>
          <CodeMirror
            value={content}
            height="100%"
            extensions={[latex(), EditorView.lineWrapping]}
            theme="dark"
            basicSetup={{
              foldGutter: true,
              lineNumbers: true,
              highlightActiveLine: true,
            }}
            editable={Boolean(activeDocument)}
            onChange={setContent}
          />
        </section>
        <aside className="cmam-output">
          <div className="cmam-output-tabs">
            <button type="button" className={outputTab === "pdf" ? "is-active" : ""} onClick={() => setOutputTab("pdf")}>
              PDF
            </button>
            <button type="button" className={outputTab === "log" ? "is-active" : ""} onClick={() => setOutputTab("log")}>
              Log
            </button>
          </div>
          {outputTab === "pdf" ? (
            pdfUrl ? (
              <iframe title="cmam compile pdf" src={pdfUrl} className="cmam-pdf" />
            ) : (
              <div className="cmam-empty-output">编译成功后 PDF 会显示在这里。</div>
            )
          ) : (
            <pre className="cmam-log">{logText}</pre>
          )}
        </aside>
      </section>
    </main>
  );
}

function PaperTree(props: {
  readonly node: CmamPaperTreeNode;
  readonly activePath?: string;
  readonly onSelect: (document: CmamPaperDocument) => void;
}) {
  if (props.node.kind === "folder") {
    return (
      <details className="cmam-tree-folder" open>
        <summary>{props.node.name}</summary>
        <div>
          {props.node.children.map(child => (
            <PaperTree key={child.nodeId} node={child} activePath={props.activePath} onSelect={props.onSelect} />
          ))}
        </div>
      </details>
    );
  }
  if (props.node.kind === "asset") {
    return <div className="cmam-tree-asset">{props.node.asset.title}</div>;
  }
  if (props.node.kind === "document") {
    const node = props.node;
    return (
      <button
        type="button"
        className={`cmam-tree-document ${props.activePath === node.document.path ? "is-active" : ""}`}
        onClick={() => props.onSelect(node.document)}
      >
        <span>{node.document.title}</span>
        {node.document.isRoot ? <small>root</small> : null}
      </button>
    );
  }

  return null;
}

function formatJobSummary(job: CmamCompileJob): string {
  const lines = [
    `status: ${job.status}`,
    job.errorSummary ? `error: ${job.errorSummary}` : undefined,
    job.logSummary?.message,
    ...(job.logSummary?.errors ?? []),
    ...(job.logSummary?.warnings ?? []),
  ].filter(Boolean);
  return lines.join("\n");
}

function messageForError(error: unknown): string {
  return error instanceof Error ? error.message : "未知错误";
}
