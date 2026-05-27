import { z } from "zod";
import type { CmamPaperAsset, CmamPaperTemplate } from "@cmam-editor/cmam-plugin-api";
import type { CmamCompileJob } from "../../domain/compile-job";
import type { CmamPaperDocumentContent } from "../../domain/repositories/paper-document-content-repository";
import type { CmamEditorSession } from "../../domain/editor-session";
import type { CmamProject } from "../../domain/paper-project";

export const createPaperProjectBodySchema = z.object({
  title: z.string().min(1),
  templateId: z.string().min(1).optional(),
});

export const requestPaperCompileBodySchema = z.object({
  rootDocumentId: z.string().min(1).optional(),
  engine: z.enum(["pdflatex", "xelatex", "tectonic"]).optional(),
});

export const updateDocumentContentBodySchema = z.object({
  content: z.string(),
});

export function serializeProject(project: CmamProject) {
  return {
    ...project,
    createdAt: project.createdAt.toISOString(),
    updatedAt: project.updatedAt.toISOString(),
  };
}

export function serializeSession(session: CmamEditorSession) {
  return session;
}

export function serializeCompileJob(job: CmamCompileJob) {
  return {
    ...job,
    requestedAt: job.requestedAt.toISOString(),
    startedAt: job.startedAt?.toISOString(),
    finishedAt: job.finishedAt?.toISOString(),
  };
}

export function serializeTemplate(template: CmamPaperTemplate) {
  return template;
}

export function serializeAsset(asset: CmamPaperAsset) {
  return asset;
}

export function serializeDocumentContent(content: CmamPaperDocumentContent) {
  return {
    ...content,
    updatedAt: content.updatedAt.toISOString(),
  };
}
