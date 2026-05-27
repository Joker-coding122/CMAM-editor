export interface CmamCompileLogSummary {
  readonly message: string;
  readonly warnings: readonly string[];
  readonly errors: readonly string[];
  readonly logArtifactName?: string;
}

export function summarizeCmamCompileLog(input: {
  readonly logText: string;
  readonly stdoutText: string;
  readonly stderrText: string;
  readonly fallbackMessage: string;
}): CmamCompileLogSummary {
  const combined = [input.logText, input.stdoutText, input.stderrText]
    .filter(Boolean)
    .join("\n");
  const lines = combined.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const errors = lines.filter(line =>
    /fatal|error|undefined control sequence|emergency stop/i.test(line)
  );
  const warnings = lines.filter(line => /warning/i.test(line));

  return {
    message: errors[0] ?? input.fallbackMessage,
    warnings: warnings.slice(0, 20),
    errors: errors.slice(0, 20),
    logArtifactName: "output.log",
  };
}
