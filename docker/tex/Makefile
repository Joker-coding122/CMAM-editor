IMAGE ?= cmam-tex:dev
PLATFORM ?= linux/amd64
TEX_FILE ?= test/mcm-min.tex
OUT_DIR ?= test/out

.PHONY: help build test clean

help:
	@echo "Targets:"
	@echo "  make build  Build $(IMAGE) for $(PLATFORM)"
	@echo "  make test   Compile $(TEX_FILE) with XeLaTeX inside $(IMAGE)"
	@echo "  make clean  Remove TeX smoke-test output"
	@echo "  make help   Show this help"

build:
	docker build --platform $(PLATFORM) -t $(IMAGE) .

test:
	mkdir -p $(OUT_DIR)
	docker run --rm --platform $(PLATFORM) \
		-v "$$(pwd)":/work \
		-w /work \
		$(IMAGE) \
		sh -lc "xelatex -interaction=nonstopmode -halt-on-error -output-directory=$(OUT_DIR) $(TEX_FILE) && xelatex -interaction=nonstopmode -halt-on-error -output-directory=$(OUT_DIR) $(TEX_FILE)"

clean:
	rm -rf $(OUT_DIR)
