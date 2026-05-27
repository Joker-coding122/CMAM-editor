FROM --platform=$TARGETPLATFORM texlive/texlive:latest

ARG DEBIAN_FRONTEND=noninteractive

RUN apt-get update \
  && apt-get install -y --no-install-recommends \
    fonts-noto-cjk \
    fontconfig \
    ca-certificates \
  && fc-cache -f \
  && tlmgr update --self \
  && tlmgr install \
    ctex \
    xecjk \
    amsmath \
    graphics \
    booktabs \
    algorithm2e \
    listings \
    biblatex \
  && apt-get clean \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /work

CMD ["xelatex", "--version"]
