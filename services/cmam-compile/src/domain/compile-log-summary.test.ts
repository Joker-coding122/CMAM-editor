import { describe, expect, it } from "vitest";
import { summarizeCmamCompileLog } from "./compile-log-summary";

describe("summarizeCmamCompileLog", () => {
  it("keeps the fallback success message when no error keywords are present", () => {
    const summary = summarizeCmamCompileLog({
      logText: "This is pdfTeX\nOutput written on output.pdf (1 page).",
      stdoutText: "",
      stderrText: "",
      fallbackMessage: "CMAM_COMPILE_SUCCESS",
    });

    expect(summary.message).toBe("CMAM_COMPILE_SUCCESS");
    expect(summary.errors).toEqual([]);
    expect(summary.logArtifactName).toBe("output.log");
  });

  it("extracts compile error keywords from log text", () => {
    const summary = summarizeCmamCompileLog({
      logText: "! Undefined control sequence.\nl.4 \\cmamBrokenCommand\n! Emergency stop.",
      stdoutText: "",
      stderrText: "Fatal error occurred, no output PDF file produced!",
      fallbackMessage: "CMAM_COMPILE_FAILED",
    });

    expect(summary.message).toBe("! Undefined control sequence.");
    expect(summary.errors).toEqual([
      "! Undefined control sequence.",
      "! Emergency stop.",
      "Fatal error occurred, no output PDF file produced!",
    ]);
  });
});
