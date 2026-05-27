# cmam-tex

Ownership: core.

This directory defines the TeX image for CMAMSys Chinese LaTeX compilation. The image is tagged as `cmam-tex:dev` and is used by the Docker implementation of `CompileBackend`.

## Base Image Choice

The Dockerfile uses `texlive/texlive:latest` as the base image.

Reason:

- It is an independent TeX Live environment suitable for compiler containers.
- It keeps this image separate from application runtime images.
- It supports `tlmgr`, XeLaTeX, and LuaLaTeX workflows cleanly.
- Required Chinese and modeling packages can be installed or verified in one image layer.

Tectonic is not installed in this image. It remains a future option because installation method, cache policy, and parity with XeLaTeX need a separate decision.

## Installed Packages And Fonts

TeX packages covered by the image:

- `ctex`
- `xeCJK`
- `amsmath`
- `graphicx`
- `booktabs`
- `algorithm2e`
- `listings`
- `biblatex`

Fonts:

- `fonts-noto-cjk`

`fonts-noto-cjk` provides Noto CJK fonts for Chinese XeLaTeX output. Source Han Sans can be used later as an alternative if the project needs a different default CJK font family.

Engines:

- XeLaTeX
- LuaLaTeX

## Build Requirements

- Docker installed and running.
- 40GB+ free disk space recommended.
- Expected image size: roughly 5-10GB+ depending on Docker cache and TeX Live base image contents.
- Expected first build time: roughly 30-60 minutes, mostly from pulling the base image and installing packages/fonts.

## Apple Silicon

The Makefile defaults to `linux/amd64`:

```sh
PLATFORM ?= linux/amd64
```

This keeps the compile image closer to the environment expected by later service deployments. On Apple Silicon, Docker may run the image through emulation, so builds and tests can be slower.

To override the platform manually:

```sh
make build PLATFORM=linux/arm64
make test PLATFORM=linux/arm64
```

Use the override only if the selected base image and TeX packages are available for that platform and you accept possible differences from the default compile baseline.

## Local Acceptance

```sh
cd docker/tex
make build
make test
```

The test compiles `test/mcm-min.tex` with XeLaTeX inside the container and writes output to `test/out/`.

After `make test`, open:

```text
test/out/mcm-min.pdf
```

Acceptance passes when the Chinese title/abstract, formula, and table render without mojibake.

Clean generated files:

```sh
make clean
```

## Integration Notes

Current and future integration paths:

- Use this image as the compiler container behind `cmam-compile`.
- Run it through `DockerSandboxCompileBackend` with `CMAM_COMPILE_BACKEND=docker`.
- Extend the image with additional contest templates, fonts, or bibliography tools when needed.

The application server and editor shell do not call Docker directly; they always go through the compile backend abstraction.
