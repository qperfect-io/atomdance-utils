<p align="center"><img src="logo.svg" alt="AtomDance logo" width="120"></p>

# Introduction

**atomdance-utils** is a collection of standalone tools built on top of
the [atomdance](https://gitlab.com/qperfect/atomdance) scene graph. Today
it ships one crate:

| Crate | Binary | Purpose |
|-------|--------|---------|
| `atomdance-player` | `atomdance-player` | View, inspect, and export `.adm` scene files. |

The player plays a saved AtomDance scene — a base frame plus its
timeline saved as a self-contained `.adm` (or `.adm.json`) document. It
plays that one timeline directly; there is no sequence selection. It's
the simplest way to share a prepared animation without shipping the
Python or Julia script that built it.

Because the player reads the scene's timeline directly, it also opens
files authored by the AtomDance Composer — these carry a timeline but no
named sequences.

The player has three modes:

1. **Interactive viewer.** Opens a window with the scene, a File menu,
   a playback timeline scrubber, and the usual keyboard shortcuts. Every
   CLI feature is also available from the menu.
2. **Image export** (`--export-image PATH`). Renders the base frame and
   writes it to `PATH`. The format is picked from the extension —
   `.png` for rasterised output (wgpu offscreen render) or `.svg` for
   vector output.
3. **Video export** (`--export-video PATH`). Renders the entire
   timeline by ticking playback at a fixed frame rate and piping
   frames into `ffmpeg` for H.264 encoding.

## Producing `.adm` files

The player only *reads* scenes — it doesn't produce them. Use the
language wrappers to build and save:

- [Python][py] — `scene.save("demo.adm")`
- [Julia][jl] — `save_scene(scene, "demo.adm")`

Example 08 (`save_replay`) in each wrapper walks through the full
round-trip — build, save, reload, replay.

[py]: https://qperfect.io/atomdance/python
[jl]: https://qperfect.io/atomdance/julia
