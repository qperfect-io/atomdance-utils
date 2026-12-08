# Contributing to atomdance-utils

This repo hosts standalone tools built on top of `atomdance-rs`. Today
that's one player binary; the workspace is set up so new utilities
(validator, format converter, batch renderer, …) can move in without
bloating the core library workspace.

The guiding principle: **each crate here is a leaf.** Tools depend on
`atomdance-scene` / `atomdance-render` / `atomdance-viewer` as normal
library dependencies, and nothing in this repo is linked by the core
library or the language wrappers. If a feature feels like it belongs
upstream — add it to `atomdance-rs` instead.

## Reporting issues and contributing

Bug reports, questions and pull requests are welcome.

- **Issues:** all AtomDance repositories share one tracker,
  <https://github.com/qperfect-io/atomdance/issues>. Include the AtomDance
  version, your OS and GPU, and a minimal script that reproduces the problem.
- **Pull requests:** open them against `main` of the repository you change.
  Development happens in a private repository, so a maintainer applies your
  change there and it ships in the next release. Your authorship is kept in
  the commit.
- **Sign-off:** every commit needs a `Signed-off-by` line (`git commit -s`). It
  certifies that you wrote the change or have the right to submit it, under the
  [Developer Certificate of Origin](https://developercertificate.org).
- **Licence:** contributions are licensed under Apache-2.0, the same as the
  project.
- **Commits:** Conventional Commits, short: `fix: handle empty schedule`.
- **Security:** report vulnerabilities privately, as described in
  [SECURITY.md](SECURITY.md).

### Maintainers: pushing to the public mirror

The public repository receives only `main` and the release tags on it. Set this
up once per clone, with the mirror as the `public` remote:

```sh
git config core.hooksPath .githooks
git config remote.public.push refs/heads/main:refs/heads/main
```

Then publish a release with `git push public main vX.Y.Z`. The `pre-push` hook
refuses any other branch, and any tag that is not on `main`.

---

## Recommended dev layout

A fresh clone of this repo builds on its own: the `atomdance-rs` crates
come from crates.io.

When you edit `atomdance-rs` and the player together, clone
`atomdance-rs` next to this repo and pass the override in
`.cargo/local-core.toml`, which swaps in the sibling crates:

```
atomdance-project/
├── atomdance-rs/        ← sibling, used with --config .cargo/local-core.toml
└── atomdance-utils/     ← this repo
```

```bash
cargo build --config .cargo/local-core.toml
cargo test --workspace --config .cargo/local-core.toml
```

The override is not loaded by default, because Cargo fails when a
`paths` entry points at a missing directory.

### Moving to a new `atomdance-rs` release

Set the new version on the three crates in `Cargo.toml`, then refresh
the lock file:

```bash
cargo update -p atomdance-scene -p atomdance-render -p atomdance-viewer
```

A release of this repo can only use an `atomdance-rs` version that is
already on crates.io, so release the core first. The web player follows
`@qperfect/atomdance` on npm the same way.

---

## Prerequisites

- A stable Rust toolchain matching the `edition` field in `Cargo.toml`
  (2024). `rustup` handles this automatically.
- A working GPU / Vulkan stack for the interactive viewer and PNG/video
  export. Linux usually wants `VK_LAYER_PATH` + `LD_LIBRARY_PATH`
  pointing at vulkan-loader and fontconfig.
- **ffmpeg on `$PATH`** for video export — the player pipes raw RGBA
  frames into `ffmpeg -c:v libx264`.
- `mdbook` only if you want to build the user guide locally.

---

## Build, test, run

From the workspace root (`atomdance-utils/`):

```bash
# Build all crates (debug build — fast; release is faster at runtime).
cargo build --workspace

# Run every test in every crate.  This is what CI runs.
cargo test --workspace

# Run the player against a scene file.
cargo run --release -p atomdance-player -- demo.adm
cargo run --release -p atomdance-player -- demo.adm --info
cargo run --release -p atomdance-player -- demo.adm --export-video out.mp4

# Build the user guide locally.
cd guide && mdbook serve
```

The player is a binary crate, so `cargo test` won't catch UI regressions.
For any non-trivial UI change, launch the player against a real `.adm`
file and exercise the File menu before pushing.

---

## What CI runs

`.gitlab-ci.yml` has three stages; anything you break blocks merging:

| Stage   | Command                                        | When            |
|---------|------------------------------------------------|-----------------|
| `test`  | `cargo test --workspace`                       | every push      |
| `build` | `cargo build --release --workspace`            | every push      |
| `pages` | `mdbook build guide` + `cargo doc --no-deps`   | tags `v*.*.*`   |

All stages build against the `atomdance-rs` release on crates.io, and
the web player against `@qperfect/atomdance` on npm. The web player is
published to npm from GitHub Actions (`.github/workflows/release.yml`)
on `v*` tags.

There is **no clippy / fmt gate in CI right now**, but still run both
locally before opening a PR:

```bash
cargo fmt --all
cargo clippy --workspace --all-targets -- -D warnings
```

---

## Coding conventions

This repo follows the same conventions as
[`atomdance-rs/CONTRIBUTING.md`](../atomdance-rs/CONTRIBUTING.md). The
highlights:

- **Rust 2024 edition.** No nightly-only syntax.
- **No `unwrap()` in library code** except where an invariant is enforced
  by construction (and then `expect("invariant: …")`). CLI `main.rs`
  gets a pass for top-level error handling via `anyhow::Result`.
- **Comments explain *why*, not *what*.** Default: no comment. Add one
  when a subtle invariant, ordering requirement, or non-obvious trade-off
  won't be clear from the code itself.
- **Doc comments on every `pub` item** — one-line summary plus a usage
  example where helpful.
- **Copyright header on every source file:**

  ```rust
  // Copyright (c) 2026 QPerfect SAS
  // SPDX-License-Identifier: Apache-2.0
  ```

- **Conventional commits** with a crate-scoped type:
  `feat(player): …`, `fix(player): …`, `docs: …`, `chore(ci): …`.
  AI-assisted work adds a
  `Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>`
  trailer.

---

## Adding a new utility crate

1. Create `crates/atomdance-<name>/` with its own `Cargo.toml` and
   `src/main.rs` (or `src/lib.rs` + `src/bin/`).
2. Add the crate to `members` in the root `Cargo.toml`.
3. Declare dependencies in `[workspace.dependencies]` and pull them in
   via `workspace = true` in the crate manifest, so all utilities pin
   the same versions of `clap`, `anyhow`, `wgpu`, etc.
4. Add a `[[bin]]` entry if the binary name differs from the crate name.
5. Cover its user-facing behaviour in a new `guide/src/<name>.md` page
   and link it from `guide/src/SUMMARY.md`.
6. Add it to the table at the top of the main `README.md`.

---

## Versioning and releases

- The workspace uses a single `[workspace.package].version`. Bump it in
  `Cargo.toml`; every utility moves together.
- **MAJOR** — CLI flag removed or renamed, output format changed in a
  breaking way.
- **MINOR** — new CLI flag, new crate added, new export format.
- **PATCH** — bug fix, doc change, non-observable refactor.
- Tagged releases (`v*.*.*`) trigger the GitLab Pages deploy — that's
  when the guide and `cargo doc` get published. Verify `mdbook build
  guide` runs clean locally before tagging.

---

## Troubleshooting

**Player opens a black window / crashes on launch.** Almost always a
graphics-stack issue. Check `VK_LAYER_PATH` and `LD_LIBRARY_PATH`.

**Video export fails with "failed to spawn ffmpeg".** Install ffmpeg and
make sure it is on `$PATH`. On Nix, `nix shell nixpkgs#ffmpeg -c
atomdance-player …` does the trick.
