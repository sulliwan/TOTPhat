# Dockerfile — build & test container for TOTPhat.
#
# Mirrors the base image and toolchain from .devcontainer/Dockerfile so that
# building and testing in this container matches the development environment.
FROM mcr.microsoft.com/devcontainers/go:1.27-trixie

# Tooling required to build and test the project:
#   nodejs (LTS) — JavaScript tooling and tests
#   make         — runs the project Makefile
#   caddy        — serves the built site (`make serve`)
RUN curl -fsSL https://deb.nodesource.com/setup_lts.x | bash - \
    && apt-get install -y --no-install-recommends nodejs make caddy \
    && rm -rf /var/lib/apt/lists/*

# Project source is bind-mounted here at runtime (see `make enter-container`),
# so the image stays a pure, reusable toolchain with no baked-in source.
WORKDIR /workspace

# Default to an interactive shell.
CMD ["/bin/bash"]
