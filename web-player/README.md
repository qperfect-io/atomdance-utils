# atomdance-web-player

In-browser player for AtomDance `.adm` and `.adm.json` scene files.

A static SPA — no server, no upload. The same renderer the standalone
`atomdance-player` CLI ships, in the browser via WebGPU.

## Features

- A docked layout: menubar, scene, an inspector on the right and the timeline
  along the bottom. On narrow windows the inspector becomes a drawer.
- Open `.adm` or `.adm.json` files with the picker (`Ctrl+O`) or by dropping
  them on the window. Files are read in the browser and never uploaded.
- Transport: play / pause, step to the previous or next operation boundary
  (`,` `.`), scrub, speed presets `0.25× · 0.5× · 1× · 2× · 4×`, loop.
- **Lanes** for scenes that carry a Gantt chart: click or drag to seek, click
  a bar to select it, hover for its description, Ctrl+wheel to zoom,
  Shift+wheel to pan, double-click to fit, drag the top edge to resize, `G`
  to hide. Bars running at the playhead are filled.
- **Inspector** tab: the operations running now with the time they have
  left, the next one, and the selection: an operation (start, end, duration,
  details, jump to start or end) or an entity picked in the scene (kind,
  name, live position).
- **Scene** tab: document details (title, author, counts, duration, unit,
  format) and display settings: theme, loop, trajectories, HUD overlays.
- Scene navigation: drag to pan, wheel to zoom, `F` to fit, click to select.
- Presentation mode (`P`) hides every piece of chrome; `Esc` leaves it.
- Every action has a menu entry with its shortcut; `?` lists them all.
- Themes: dark / light / tight dark / tight light / CCD dark / CCD light. The
  interface follows the theme's brightness.
- Export PNG and SVG; record WebM (VP9 / VP8) with `MediaRecorder`. MP4 is not
  feasible client-side and is not offered.
- A launch screen while the renderer loads, and a full-screen explanation
  when WebGPU is unavailable.

## Prerequisites

- **Node.js 18+** with `npm` (or `pnpm` / `yarn`).
- `@qperfect/atomdance` (the `atomdance-web` wasm package) comes from npm
  with `npm install`. To develop against a sibling `atomdance-web`
  checkout instead, build it there (`npm run build`) and install it in
  place of the npm package:

  ```bash
  npm install --no-save ../../atomdance-web
  ```

## Develop

```bash
cd atomdance-utils/web-player
npm install
npm run dev
```

Open http://localhost:5173 and drop a `.adm` file onto the page.

## Build

```bash
npm run build
```

The static bundle lands in `dist/`. Deploy to any static host.

## Layout

```
web-player/
  index.html                — the shell: menubar, stage, dock, timeline
  public/                   — favicon, AtomDance mark, QPerfect logo (About only)
  src/
    main.ts                 — bootstrap, the command list, wiring
    commands.ts             — commands shared by menus, keys and the shortcuts dialog
    player.ts               — PlayerState (document, transport, selection, theme)
    canvas.ts               — DPR-aware ResizeObserver → JsScene.resize
    util/
      keys.ts               — focus-aware keyboard shortcuts
      drop.ts               — window-wide file drop
      format.ts             — time and entity formatting
      pngEncode.ts          — RGBA → PNG via OffscreenCanvas
      webmRecord.ts         — MediaRecorder + canvas.captureStream
    ui/
      menubar.ts            — File / Playback / View / Help menus
      transport.ts          — play, step, time, scrub, speed, loop
      ganttPanel.ts         — the lanes: ruler, bars, playhead, selection
      inspector.ts          — Inspector and Scene tabs
      aboutModal.ts         — About and Keyboard shortcuts dialogs
      emptyState.ts         — the open-a-file stage
      splash.ts             — launch screen while the renderer loads
      webgpuFallback.ts     — full-screen capability message
      toast.ts              — transient messages
      icons.ts              — the icon set
    styles.css              — tokens and components
```

## Roadmap (post-v1)

- `?scene=<url>` query parameter for direct-link playback.
- `?embed=1` chromeless mode for slides and docs `<iframe>`s.
- Side-by-side comparison view.
- Keyframe-tick hover labels (instruction names on the scrub bar).

## Trademarks

The QPerfect name and logo (`public/qperfect.svg`) are trademarks of QPerfect.
They appear only in the About dialog and are not covered by the licence of this
repository; remove or replace them in a fork.

## Relationship to other crates

- [`atomdance-web`](https://github.com/qperfect-io/atomdance-web) — wasm bindings (`@qperfect/atomdance`).
  This player is just a UI on top.
- [`crates/atomdance-player`](../crates/atomdance-player) — the native
  Rust standalone player. Same job, native target.

When updating one, consider whether the other needs the same change.
