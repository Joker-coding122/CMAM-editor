import { z } from "zod";
import type { CmamCompileJob } from "../../domain/compile-job";

export const createCompileJobRequestSchema = z.object({
  teamId: z.string().min(1),
  requestedBy: z.string().min(1),
  rootDocumentId: z.string().min(1),
  engine: z.enum(["pdflatex", "xelatex", "tectonic"]).default("pdflatex"),
  timeoutMs: z.number().int().positive().default(60000),
  files: z.array(
    z.object({
      path: z.string().min(1),
      contentSha256: z.string().optional(),
      content: z.string(),
    })
  ),
  idempotencyKey: z.string().optional(),
});

export type CreateCompileJobRequestDto = z.infer<typeof createCompileJobRequestSchema>;

export function serializeCmamCompileJob(job: CmamCompileJob) {
  return {
    jobId: job.jobId,
    paperId: job.paperId,
    teamId: job.teamId,
    requestedBy: job.requestedBy,
    rootDocumentId: job.rootDocumentId,
    engine: job.engine,
    status: job.status,
    artifacts: job.artifacts,
    requestedAt: job.requestedAt.toISOString(),
    startedAt: job.startedAt?.toISOString(),
    finishedAt: job.finishedAt?.toISOString(),
    errorSummary: job.errorSummary,
    logSummary: job.logSummary,
  };
}
