# .devcontainer/Dockerfile
FROM mcr.microsoft.com/devcontainers/go:1.27-trixie

RUN curl -fsSL https://deb.nodesource.com/setup_lts.x | bash - \
    && apt-get install -y --no-install-recommends nodejs make caddy \
    && rm -rf /var/lib/apt/lists/*
