import type { CmamPaperTemplate, TemplateProvider } from "@cmam-editor/cmam-plugin-api";

export const cmamBlankPaperTemplate: CmamPaperTemplate = {
  templateId: "cmam-template-blank",
  title: "Blank CMAM LaTeX Paper",
  description: "P0 blank LaTeX paper template kept in memory.",
  recommendedEngine: "pdflatex",
  competitionKind: "blank",
  files: [
    {
      path: "main.tex",
      isRoot: true,
      content: "\\documentclass{article}\n\\begin{document}\nCMAM paper draft.\n\\end{document}\n",
    },
  ],
};

export const cmamMcmPaperTemplate: CmamPaperTemplate = {
  templateId: "cmam-template-mcm",
  title: "MCM Minimal Paper",
  description: "English MCM-style minimal paper with abstract, section, and formula.",
  recommendedEngine: "pdflatex",
  competitionKind: "mcm",
  files: [
    {
      path: "main.tex",
      isRoot: true,
      content: [
        "\\documentclass[12pt]{article}",
        "\\usepackage{amsmath}",
        "\\usepackage{geometry}",
        "\\geometry{margin=1in}",
        "",
        "\\title{MCM Paper Draft}",
        "\\author{CMAMSys Team}",
        "\\date{\\today}",
        "",
        "\\begin{document}",
        "\\maketitle",
        "",
        "\\begin{abstract}",
        "This draft states the modeling objective, core assumptions, and the main result.",
        "\\end{abstract}",
        "",
        "\\section{Model Overview}",
        "Let $x$ denote the decision vector. A compact baseline model is",
        "\\[",
        "  \\min_{x \\in \\mathbb{R}^n} \\|Ax-b\\|_2^2.",
        "\\]",
        "",
        "\\section{Discussion}",
        "Describe sensitivity analysis, limitations, and recommendations here.",
        "",
        "\\end{document}",
        "",
      ].join("\n"),
    },
  ],
};

export const cmamIcmPaperTemplate: CmamPaperTemplate = {
  templateId: "cmam-template-icm",
  title: "ICM Minimal Paper",
  description: "English ICM-style minimal paper with ICM metadata and model section.",
  recommendedEngine: "pdflatex",
  competitionKind: "icm",
  files: [
    {
      path: "main.tex",
      isRoot: true,
      content: [
        "\\documentclass[12pt]{article}",
        "\\usepackage{amsmath}",
        "\\usepackage{geometry}",
        "\\geometry{margin=1in}",
        "",
        "\\title{ICM Interdisciplinary Model Draft}",
        "\\author{CMAMSys Team}",
        "\\date{\\today}",
        "",
        "\\begin{document}",
        "\\maketitle",
        "",
        "\\begin{abstract}",
        "This ICM draft summarizes the interdisciplinary context, assumptions, and policy insight.",
        "\\end{abstract}",
        "",
        "\\section{Problem Context}",
        "Introduce the system boundary, stakeholders, and measurable objectives.",
        "",
        "\\section{Model}",
        "A simple scoring function can be written as",
        "\\[",
        "  S = \\sum_{i=1}^{m} w_i r_i, \\qquad \\sum_{i=1}^{m} w_i = 1.",
        "\\]",
        "",
        "\\end{document}",
        "",
      ].join("\n"),
    },
  ],
};

export const cmamCumcmPaperTemplate: CmamPaperTemplate = {
  templateId: "cmam-template-cumcm",
  title: "CUMCM 中文最小论文",
  description: "中文数学建模最小模板，使用 ctexart 与 XeLaTeX。",
  recommendedEngine: "xelatex",
  competitionKind: "cumcm",
  files: [
    {
      path: "main.tex",
      isRoot: true,
      content: [
        "\\documentclass[UTF8]{ctexart}",
        "\\usepackage{amsmath}",
        "\\usepackage{geometry}",
        "\\geometry{a4paper, margin=2.5cm}",
        "",
        "\\title{CUMCM 数学建模论文草稿}",
        "\\author{CMAMSys 建模队}",
        "\\date{\\today}",
        "",
        "\\begin{document}",
        "\\maketitle",
        "",
        "\\begin{abstract}",
        "本文给出问题分析、模型假设、数学建模方法与主要结论的简要说明。",
        "\\end{abstract}",
        "",
        "\\section{问题重述}",
        "围绕实际背景提炼核心变量，明确评价指标与约束条件。",
        "",
        "\\section{模型建立}",
        "设决策变量为 $x$，可先构造如下最小二乘模型：",
        "\\[",
        "  \\min_{x \\in \\mathbb{R}^n} \\|Ax-b\\|_2^2.",
        "\\]",
        "",
        "\\section{结果分析}",
        "结合数值实验讨论模型稳定性、优缺点与改进方向。",
        "",
        "\\end{document}",
        "",
      ].join("\n"),
    },
  ],
};

export const cmamSchoolPaperTemplate: CmamPaperTemplate = {
  templateId: "cmam-template-school",
  title: "School Contest Minimal Paper",
  description: "Generic school contest LaTeX paper placeholder.",
  recommendedEngine: "xelatex",
  competitionKind: "school",
  files: [
    {
      path: "main.tex",
      isRoot: true,
      content: [
        "\\documentclass[12pt]{article}",
        "\\usepackage{amsmath}",
        "\\usepackage{geometry}",
        "\\geometry{margin=1in}",
        "",
        "\\title{School Modeling Contest Draft}",
        "\\author{CMAMSys Team}",
        "\\date{\\today}",
        "",
        "\\begin{document}",
        "\\maketitle",
        "",
        "\\begin{abstract}",
        "Summarize the local contest problem, modeling idea, and expected deliverables.",
        "\\end{abstract}",
        "",
        "\\section{Approach}",
        "State assumptions, data sources, and a first model baseline.",
        "\\[",
        "  y = \\beta_0 + \\beta_1 x.",
        "\\]",
        "",
        "\\end{document}",
        "",
      ].join("\n"),
    },
  ],
};

export function createCmamTemplatesProvider(): TemplateProvider {
  const templates = [
    cmamBlankPaperTemplate,
    cmamMcmPaperTemplate,
    cmamIcmPaperTemplate,
    cmamCumcmPaperTemplate,
    cmamSchoolPaperTemplate,
  ];

  return {
    kind: "TemplateProvider",
    name: "cmam-plugin-templates-stub",
    async listTemplates() {
      return templates;
    },
    async getTemplate(id) {
      return templates.find(template => template.templateId === id);
    },
  };
}
