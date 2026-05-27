import type { CmamAssetRef } from "./asset-ref";
import type { CmamPaperDocument } from "./paper-document";
import type { CmamProjectId } from "./paper-project";

export type CmamPaperTreeNodeId = string;

export type CmamPaperTreeNode =
  | {
      readonly kind: "folder";
      readonly nodeId: CmamPaperTreeNodeId;
      readonly parentNodeId?: CmamPaperTreeNodeId;
      readonly name: string;
      readonly children: readonly CmamPaperTreeNode[];
    }
  | {
      readonly kind: "document";
      readonly nodeId: CmamPaperTreeNodeId;
      readonly parentNodeId?: CmamPaperTreeNodeId;
      readonly document: CmamPaperDocument;
    }
  | {
      readonly kind: "asset";
      readonly nodeId: CmamPaperTreeNodeId;
      readonly parentNodeId?: CmamPaperTreeNodeId;
      readonly asset: CmamAssetRef;
    };

export interface CmamPaperTree {
  readonly paperId: CmamProjectId;
  readonly root: CmamPaperTreeNode;
}
