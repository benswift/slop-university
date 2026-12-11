SHELL := /usr/bin/env bash
.SHELLFLAGS := -eo pipefail -c

# The core package this brand layer sits on (the sibling checkout by default;
# override CORE if the @local symlink points elsewhere).
CORE ?= $(HOME)/projects/university-typst-template/0.1.0
CORE_DEPS := $(CORE)/lib.typ $(CORE)/charts.typ $(CORE)/typst.toml \
             $(shell find $(CORE)/assets $(CORE)/vendor -type f 2>/dev/null)

# Package sources the smoke document imports. Changes here (or in the core)
# invalidate the PDFs.
PACKAGE_DEPS := lib.typ typst.toml $(wildcard logos/*) $(CORE_DEPS)

PDFS := smoke.pdf smoke-dark.pdf

.PHONY: test clean

# Compile the smoke document in both themes; fail on any warning.
test: $(PDFS)

smoke.pdf: smoke.typ $(PACKAGE_DEPS)
	typst compile --diagnostic-format=short $< $@ 2>&1 | tee build.log
	! grep -qE 'warning:' build.log
	rm -f build.log

smoke-dark.pdf: smoke.typ $(PACKAGE_DEPS)
	typst compile --input theme=dark --diagnostic-format=short $< $@ 2>&1 | tee build.log
	! grep -qE 'warning:' build.log
	rm -f build.log

clean:
	rm -f $(PDFS) build.log
