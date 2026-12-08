<p align="center">
  <img src="logo.svg" alt="AtomDance logo" width="120">
</p>

# atomdance-utils

Standalone tools built on top of the [atomdance-rs][rs] scene graph.

Ships two players for `.adm` scene files — one native, one in-browser:

| Tool | Kind | What it does |
|------|------|--------------|
| `atomdance-player` | Rust CLI/GUI | View, inspect, and export `.adm` scenes — interactive viewer with a full menu, image export (PNG/SVG), and video export (MP4 via ffmpeg). |
| [`@qperfect/atomdance-player`](web-player/) | Web SPA | The same playback in the browser via WebGPU — open, scrub, theme, and export PNG/SVG/WebM. Published to npm on release tags. |

This is where tooling that doesn't belong in the core library lives. The
goal is that each crate under `crates/` is a self-contained CLI or GUI
utility that depends on `atomdance-scene`/`render`/`viewer` as ordinary
libraries, without bloating the core workspace.

## Repo layout

```
atomdance-utils/
├── Cargo.toml                   workspace manifest (atomdance-rs from crates.io)
├── .cargo/local-core.toml       optional override: build against a sibling atomdance-rs
├── crates/
│   └── atomdance-player/        native scene player + exporter
├── web-player/                  in-browser player (TypeScript + Vite)
├── guide/                       mdBook user guide (built on release tags)
├── .github/workflows/           npm release of the web player
└── .gitlab-ci.yml               test + build + Pages
```

`atomdance-rs` comes from crates.io, so a fresh clone builds with no
extra setup. To iterate on `atomdance-rs` alongside the player, clone it
next to this repo and build with `--config .cargo/local-core.toml`:

```bash
git clone https://github.com/qperfect-io/atomdance-rs.git ../atomdance-rs
cargo build --release -p atomdance-player --config .cargo/local-core.toml
```

## Quick start

```bash
# Build the player (release; faster playback + smaller frame export latency).
cargo build --release -p atomdance-player

# Play a scene interactively — opens a window with a File menu and the
# timeline scrubber.
./target/release/atomdance-player path/to/demo.adm

# Print metadata + timeline summary, no window.
./target/release/atomdance-player demo.adm --info

# Render the base frame to PNG (format chosen by extension; .svg works too).
./target/release/atomdance-player demo.adm --export-image out.png

# Render the whole timeline to MP4 (requires ffmpeg on $PATH).
./target/release/atomdance-player demo.adm --export-video out.mp4 --fps 60
```

See [`guide/src/`][guide] (or the deployed [GitLab Pages][pages]) for the
full user guide.

## Producing `.adm` files

The [`atomdance-python`][py] and [`atomdance-julia`][jl] wrappers both save a
scene straight to disk — `scene.save(path)` in Python, `save_scene(scene, path)`
in Julia. The extension picks the format: `.adm` for compact postcard,
`.adm.json` for human-readable JSON. See example 08 in either wrapper for a
walkthrough.

## Contributing

See [`CONTRIBUTING.md`](CONTRIBUTING.md).

## License

Apache-2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE).

## Issues

All AtomDance repositories share one issue tracker:
<https://github.com/qperfect-io/atomdance/issues>.

## Citing

If you use AtomDance in your work, please cite it; see
[CITATION.cff](CITATION.cff).

[rs]: ../atomdance-rs
[py]: ../atomdance-python
[jl]: ../atomdance-julia
[guide]: guide/src/
[pages]: https://qperfect.io/atomdance/utils
