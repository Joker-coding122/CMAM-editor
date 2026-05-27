import type { CmamPaperTemplate, CmamPluginRegistry, CmamTemplateFile } from "@cmam-editor/cmam-plugin-api";
import type { CmamHookBus } from "../infrastructure/events/cmam-event-bus";
import type { CmamPaperDocument } from "../domain/paper-document";
import type { CmamProject } from "../domain/paper-project";
import type { CmamPaperTree, CmamPaperTreeNode } from "../domain/paper-tree";
import type { PaperProjectRepository } from "../domain/repositories/paper-project-repository";
import type { PaperDocumentContentRepository } from "../domain/repositories/paper-document-content-repository";
import type { PaperTreeRepository } from "../domain/repositories/paper-tree-repository";

export interface CreatePaperProjectInput {
  readonly teamId: string;
  readonly ownerUserId: string;
  readonly title: string;
  readonly templateId?: string;
}

export class CreatePaperProjectUseCase {
  private nextPaperNumber = 1;

  constructor(
    private readonly registry: CmamPluginRegistry,
    private readonly projects: PaperProjectRepository,
    private readonly trees: PaperTreeRepository,
    private readonly hooks: CmamHookBus,
    private readonly contents?: PaperDocumentContentRepository
  ) {}

  async execute(input: CreatePaperProjectInput): Promise<CmamProject> {
    const template = await this.resolveTemplate(input.templateId ?? "cmam-template-blank");
    const now = new Date();
    const paperId = this.nextPaperId(input.teamId, input.title);
    const project: CmamProject = {
      paperId,
      teamId: input.teamId,
      title: input.title,
      ownerUserId: input.ownerUserId,
      status: "active",
      templateId: template.templateId,
      createdAt: now,
      updatedAt: now,
    };
    const tree = this.createTreeFromTemplate(project.paperId, template, now);

    await this.projects.save(project);
    await this.trees.save(tree, project.teamId);
    const contents = this.contents;
    if (contents) {
      await Promise.all(
        template.files.map(file =>
          contents.save({
            teamId: project.teamId,
            paperId: project.paperId,
            path: file.path,
            content: file.content,
            updatedAt: now,
          })
        )
      );
    }
    await this.hooks.emit("project.created", {
      paperId: project.paperId,
      teamId: project.teamId,
      userId: project.ownerUserId,
      source: "p0",
      metadata: {
        templateId: template.templateId,
        competitionKind: template.competitionKind,
      },
    });

    return project;
  }

  private async resolveTemplate(templateId: string): Promise<CmamPaperTemplate> {
    const provider = this.registry.getFirst("TemplateProvider");
    if (!provider) {
      throw new Error("CMAM_TEMPLATE_PROVIDER_NOT_REGISTERED");
    }

    const template = await provider.getTemplate(templateId);
    if (!template) {
      throw new Error("CMAM_TEMPLATE_NOT_FOUND");
    }

    if (!template.files.some(file => file.isRoot && file.path === "main.tex")) {
      throw new Error("CMAM_TEMPLATE_ROOT_FILE_NOT_FOUND");
    }

    return template;
  }

  private createTreeFromTemplate(paperId: string, template: CmamPaperTemplate, now: Date): CmamPaperTree {
    const documentNodes = template.files.map((file, index) => this.createDocumentNode(paperId, file, index, now));

    return {
      paperId,
      root:
        documentNodes.length === 1
          ? documentNodes[0]!
          : {
              kind: "folder",
              nodeId: `cmam-node-${paperId}-root`,
              name: "cmam-paper-root",
              children: documentNodes.map(node => ({
                ...node,
                parentNodeId: `cmam-node-${paperId}-root`,
              })),
            },
    };
  }

  private createDocumentNode(paperId: string, file: CmamTemplateFile, index: number, now: Date): CmamPaperTreeNode {
    const document: CmamPaperDocument = {
      documentId: `cmam-doc-${paperId}-${index + 1}`,
      paperId,
      path: file.path,
      title: file.path.split("/").at(-1) ?? file.path,
      language: inferDocumentLanguage(file.path),
      isRoot: file.isRoot ?? false,
      updatedAt: now,
    };

    return {
      kind: "document",
      nodeId: `cmam-node-${paperId}-${index + 1}`,
      document,
    };
  }

  private nextPaperId(teamId: string, title: string): string {
    const suffix = String(this.nextPaperNumber++).padStart(4, "0");
    return `cmam-paper-${slugifyCmamIdPart(teamId)}-${slugifyCmamIdPart(title)}-${suffix}`;
  }
}

function inferDocumentLanguage(path: string): CmamPaperDocument["language"] {
  if (path.endsWith(".tex")) {
    return "latex";
  }
  if (path.endsWith(".bib")) {
    return "bibtex";
  }
  if (path.endsWith(".md")) {
    return "markdown";
  }
  return "plain";
}

function slugifyCmamIdPart(value: string): string {
  return (
    value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "untitled"
  );
}
