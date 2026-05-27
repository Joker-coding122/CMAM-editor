export type CmamCompileArtifactName =
  | "output.pdf"
  | "output.log"
  | "output.synctex.gz"
  | "output.stdout"
  | "output.stderr"
  | string;

export interface CmamCompileArtifact {
  readonly artifactName: CmamCompileArtifactName;
  readonly mediaType: string;
  readonly downloadPath: string;
  readonly sizeBytes: number;
  readonly sha256: string;
}

export interface CmamCompileArtifactBytes {
  readonly artifact: CmamCompileArtifact;
  readonly bytes: Uint8Array;
}
