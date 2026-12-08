# Changelog

All notable changes to atomdance-utils are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/), and the project adheres to
[Semantic Versioning](https://semver.org/). Versions cover the whole repo: the
`atomdance-player` CLI and the `@qperfect/atomdance-player` browser app,
released together.

## [1.0.1] - 2026-12-08

### Changed
- Built on atomdance-rs v1.0.1 and `@qperfect/atomdance` 1.0.1. Both players
  are published from GitHub Actions with Trusted Publishing.

## [1.0.0] - 2026-12-08

### Changed
- First stable release.
- AtomDance is open source under the Apache-2.0 licence.
- The web player is renamed `@qperfect/atomdance-player` (was
  `@atomdance/web-player`) and is published to npm.
- The `atomdance-player` CLI is published on crates.io and installs with
  `cargo install atomdance-player`.
- Built on atomdance-rs v1.0.0 from crates.io and `@qperfect/atomdance` 1.0.0
  from npm.

## [0.16.0] - 2026-12-03

### Changed
- web-player: the core `Viewer` sizes the canvas and handles pointer and
  wheel input (its `autoResize` and `input` options), replacing the player's
  own canvas controller and input forwarding.
- web-player: a new layout. The scene sits between a menubar, an inspector
  dock on the right and a timeline dock along the bottom (transport above the
  lanes), replacing the floating bars and the Scene info drawer.
- web-player: the inspector shows the operations running now, the next one,
  and the selected operation or entity; the Scene tab holds the document's
  details, the theme, loop, trajectories and HUD overlays.
- web-player: every action has a menu entry showing its shortcut, and `?`
  opens the list of shortcuts. New keys: `Ctrl+O` open, `,` `.` previous and
  next step, `F` fit, `P` presentation mode, `L` loop, `T` trajectories. `I`
  now shows or hides the inspector.
- web-player: built on the rebuilt `@atomdance/core` API; playback runs on its
  `Viewer`.
- player: built on atomdance-rs `7467a31`, so the window gets the redesigned
  viewer (context line, inspector, transport over the lanes). The menubar keeps
  the exports, the HUD parts and the theme. File > Document info shows the
  document's metadata only, since counts and duration are in the inspector's
  Scene tab. Help > About points to `?` for the shortcuts instead of listing
  them.

### Added
- web-player: click a lane bar or a scene entity to select it; drag the scene
  to pan and wheel to zoom; resize the lanes from their top edge.
- web-player: presentation mode hides every piece of chrome.
- web-player: a launch screen with the AtomDance mark while the renderer
  loads, and an About dialog.

### Removed
- player: the "export speed" slider in the Playback menu. It never reached the
  menu exports; use `--speed` for CLI exports.

### Fixed
- web-player: opens a file by its content, so a JSON scene named `.adm` or
  `SCENE.JSON` loads instead of failing.
- `atomdance-player` exports (`--export-video`, `--export-image` and the File
  menu) render CCD documents as CCD images instead of schematic, anti-alias
  schematic frames like the Composer, and round an odd video width or height
  down to even instead of failing in ffmpeg. The player now exports through
  `atomdance_render::export_video` and `render_png`.
- web-player: `,` `.` stop at every instruction start and operation
  boundary, like the native viewer, and the scrub bar marks every instruction,
  so documents without compiled steps get stops too. `←` `→` move half a
  second of playback, following the scene's time scale, and `Shift+←`
  `Shift+→` 5 % of the timeline, as in the native viewer.
- web-player: a theme picked in View › Theme stays on when restarting with
  `R` or opening another document, and View › Theme › Document goes back to
  the document's own theme. Restarting clears the selection and keeps the
  lanes' zoom. The selection ring and the lane colours follow the light or
  dark UI accent.
- player: opens a file by its content, so a JSON scene named `.adm` or
  `SCENE.JSON` loads instead of failing with a postcard error.
- player: the window opens CCD documents in the CCD view instead of
  schematic. The Theme menu, which lists schematic themes, is hidden for
  them.
- player: the HUD menu and the theme list come from atomdance-viewer and
  atomdance-scene, shared with the Composer.

## [0.15.1] - 2026-11-26

### Changed
- Built on atomdance-rs v0.22.0: the player opens document format v8 files and
  draws gates that name atoms.

## [0.15.0] - 2026-11-20

### Added
- atomdance-player: a 3D view. `--3d` opens in it and `V` switches between 2D
  and 3D: atoms, traps, shapes and labels at their real height, navigated
  like Blender (middle drag orbits, Shift + middle drag pans, the wheel
  zooms; numpad 1/3/7 views, 5 perspective/orthographic, 0 scene camera).

### Changed
- atomdance-player: built on atomdance-rs v0.21.0, with its viewer changes (a
  play/pause button, a scrubber that fits the window, a slightly larger UI).

## [0.14.0] - 2026-11-08

### Added
- atomdance-player: scenes with a Gantt chart show it in a panel under the
  view (click to seek, hover for details, `G` to hide).
- atomdance-player: `--gantt [WINDOW]` and a View menu toggle draw the chart
  into exports; `--info` lists its lanes.
- web-player: scenes with a Gantt chart show it in a panel above the transport
  bar (click or drag to seek, hover for details, Ctrl+wheel to zoom,
  Shift+wheel to pan, double-click to fit, `G` or the Playback menu to hide).
  "Gantt strip" in Overlays draws it into the canvas and exports.

### Changed
- Built on atomdance-rs v0.19.1 and atomdance-web v0.12.0: both players open
  documents in format v6.

## [0.13.0] - 2026-11-07

### Added
- atomdance-player: a View menu toggles the clock, progress bar and minimap,
  with their placement options, and switches the theme. Changes survive
  Restart and show in exports.

### Changed
- Built on atomdance-rs v0.18.1: click or drag the timeline bar to seek,
  Left/Right step by playback time, times show the scene's unit, and
  instruction steps play the motion in between.

## [0.12.1] - 2026-11-06

### Fixed
- web-player: the lockfile matches atomdance-web 0.11.0, so the npm package
  publishes.

## [0.12.0] - 2026-11-06

### Added
- `atomdance-player --clock --progress --minimap` turn on the HUD in the viewer
  and in exported images and videos. In the viewer, `H` shows or hides it.
- web-player: Playback ▸ Overlays toggles the clock, progress bar and minimap;
  `H` shows or hides them all.

### Changed
- Built on atomdance-rs v0.18.0 (wgpu 30, egui 0.37), so v0.16 to v0.18
  documents play with their HUD, roles, loss/herald and gate animation.
  Timeline segment times are exact on long programs.

## [0.11.1] - 2026-09-25

### Fixed

- The web player builds again: it called atomdance-web's old playback names
  (`seekTimeline`, `pauseTimeline`, `resumeTimeline`, `setTimelineSpeed`,
  `isTimelinePlaying`), removed in atomdance-web 0.10.0, so the v0.11.0 npm
  package was never published. It also read `timelineProgress` as seconds; that
  value is now a 0–1 fraction, so the scrub bar and seek steps use `cursor`.
- CI builds the web player on every MR and on devel/main (against the
  same-named atomdance-web branch), not only when publishing a release.

## [0.11.0] - 2026-09-25

### Changed

- Updated to atomdance-rs v0.15.0. Documents with AOD smart pickups now play
  and export quickly (a seek no longer grows with the cube of the number of
  pickup cycles), diagonal AOD sweeps play as one straight move, and the
  earlier releases bring selective barriers, an authored base keyed by live
  entity ids (a removed entity no longer returns when a document is reloaded)
  and Vulkan drivers found on NixOS. The pin was eight releases behind
  (v0.12.0).

## [0.10.0] - 2026-07-14

### Changed

- Updated to atomdance-rs v0.12.0, whose scene is now a pure function of its
  cursor. The player drives the timeline with `seek`/`advance` and sets playback
  speed on the viewer; the video exporter seeks each frame. The `@atomdance/core`
  WASM API the web-player consumes is unchanged.

## [0.9.2] - 2026-06-25

### Changed

- Pinned atomdance-rs to v0.10.0 (first-class scene objects, AOD-as-shape, the
  gate timeline lane, and the composer UI redesign).

## [0.9.1] - 2026-06-14

### Added

- `@atomdance/web-player`: in-browser player for `.adm` movies (Vite SPA),
  published to the GitLab npm registry on release tags.

### Changed

- Built against atomdance-rs v0.9.0 (the Timeline-as-Tracks schedule redesign);
  the player adapts to the `SceneSnapshot` → `Frame` rename.

## [0.8.0] - 2026-04-25

### Added

- `atomdance-player` CLI: interactive viewer plus PNG/SVG/MP4 export for `.adm`
  movie files.
