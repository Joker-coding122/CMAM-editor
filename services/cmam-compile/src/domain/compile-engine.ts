export type CmamEngineKind = "pdflatex" | "xelatex" | "tectonic";

export const CMAM_DEFAULT_ENGINE: CmamEngineKind = "pdflatex";

export function isCmamEngineKind(value: string): value is CmamEngineKind {
  return value === "pdflatex" || value === "xelatex" || value === "tectonic";
}
