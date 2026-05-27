# cmam-plugin-templates

Ownership: plugin.

This package is the P0 template provider plugin.

It implements `TemplateProvider` and keeps Prompt 5 templates in memory:

- `cmam-template-blank` - blank LaTeX starter, recommended engine `pdflatex`.
- `cmam-template-mcm` - English MCM minimal structure, recommended engine `pdflatex`.
- `cmam-template-icm` - English ICM minimal structure, recommended engine `pdflatex`.
- `cmam-template-cumcm` - Chinese CUMCM minimal structure with `ctexart`, recommended engine `xelatex`.
- `cmam-template-school` - generic school contest starter, recommended engine `xelatex`.

Templates are P0 in-memory fixtures only. They do not read a database and do not copy external contest template sources.
