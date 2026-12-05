# AGENTS.md

Guidance for AI agents working in this repository.

## Project Overview

TOTPhat is a **vanilla HTML + CSS + JavaScript** project. There is no frontend
framework or bundler — plain web technologies only.

- **Cryptography:** provided by a Go library compiled to WebAssembly (WASM).
  Go is the toolchain for this part of the codebase.
- **Local storage:** all client-side persistence uses **IndexedDB** directly
  from JavaScript. No backend or server-side storage.

## Environment: Devcontainer

You are running inside a **devcontainer**, not on the host machine.

- If a tool is missing (e.g. Go, wasm tooling, a linter, a formatter, a
  package manager), **add it to `.devcontainer/Dockerfile`** rather than
  installing it ad-hoc into the container. The container image should be the
  single source of truth for available tooling.
- Any tools available to install in the container are acceptable — there is no
  restriction on which packages you add.

## Hard Rules

- **Never modify `README.md`.** It is off-limits to agents, even for trivial
  edits or typo fixes.
- **Never touch anything on the host computer.** Do not read, write, or
  execute anything outside the devcontainer filesystem. All work happens
  inside the container.