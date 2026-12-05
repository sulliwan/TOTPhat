PORT ?= 8229
BIND ?= 127.0.0.1
IMAGE ?= totphat-build

# Container runtime: first available of nerdctl, podman, docker.
# Override with e.g. `make CONTAINER=docker build-container`.
CONTAINER ?= $(shell command -v nerdctl 2>/dev/null || command -v podman 2>/dev/null || command -v docker 2>/dev/null)

DIST := dist
WEB := web
LIB := lib
WASM := $(DIST)/totphat.wasm
# Prefer the toolchain's own GOROOT; fall back to the standard install location
# so the Makefile stays usable on machines without Go installed (the container
# targets don't need Go).
GOROOT ?= $(shell go env GOROOT 2>/dev/null)
ifeq ($(GOROOT),)
GOROOT := /usr/local/go
endif

.PHONY: all build serve clean build-container enter-container

all: build

# Compile the Go code to WebAssembly and package the site into dist/.
build:
	rm -rf $(DIST)
	mkdir -p $(DIST)
	cd $(LIB) && GOOS=js GOARCH=wasm go build -o ../$(WASM) .
	cp $(GOROOT)/lib/wasm/wasm_exec.js $(DIST)/
	cp -r $(WEB)/. $(DIST)/

# Serve the built site locally at http://localhost:$(PORT)
serve: build
	caddy file-server --listen $(BIND):$(PORT) --root $(DIST)

clean:
	rm -rf $(DIST)

# Build the build/test container image. Container targets are opt-in — plain
# `make` only builds the site and never touches a container runtime.
build-container:
	@if [ -z "$(CONTAINER)" ]; then \
		echo "error: no container runtime found (checked for nerdctl, podman, docker)"; \
		echo "hint: install one, or set CONTAINER=/path/to/runtime"; \
		exit 1; \
	fi
	$(CONTAINER) build -t $(IMAGE) .

# Drop into an interactive shell in the container with the project mounted at
# /workspace, so you can run other make targets (build, serve, go test, ...)
# inside it. Port $(PORT) is published to the host, and BIND is set to 0.0.0.0
# so `make serve` inside the container is reachable at http://localhost:$(PORT).
enter-container: build-container
	$(CONTAINER) run --rm -it -p $(PORT):$(PORT) -e BIND=0.0.0.0 -v "$(CURDIR)":/workspace -w /workspace $(IMAGE)