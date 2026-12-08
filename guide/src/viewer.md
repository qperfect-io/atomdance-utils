# Interactive viewer

Launched by running the player without an export flag:

```bash
atomdance-player demo.adm
```

A winit window opens showing the scene's base frame, the timeline
auto-starts playing, and the timeline scrubber appears at the bottom.

## Window layout

```
┌─────────────────────────────────────────────────────────────┐
│  File  Playback  Help                                       │   ← menu bar
├─────────────────────────────────────────────────────────────┤
│                                                             │
│                                                             │
│                      scene viewport                         │
│                                                             │
│                                                             │
├─────────────────────────────────────────────────────────────┤
│  saved PNG: demo.png                               [clear]  │   ← status ribbon (only when present)
├─────────────────────────────────────────────────────────────┤
│  ⏸  1.2s / 3.8s  [████████░░░░░░░░░░░░]  Space/←→/R/Esc    │   ← timeline scrubber
└─────────────────────────────────────────────────────────────┘
```

## The File menu

| Item | What it does |
|------|--------------|
| **Scene info…** | Opens a floating window with the document's metadata (title, author, length unit, created-at, app version, format version), the base frame's trap/atom/shape counts, and the timeline duration. |
| **Export PNG** | Renders the *current* scene (whatever frame is on screen) at the configured width × height and saves it next to the source file. Runs on a worker thread; progress is shown in the status ribbon above the scrubber. |
| **Export SVG** | Same as PNG but vector output — small file, infinitely scalable, good for print/web embedding. |
| **Export MP4…** | Seeks back to `t=0` and renders the whole timeline through ffmpeg. Output filename is derived from the source path (`demo.adm` → `demo.mp4`). |
| **Quit** | Closes the window. Equivalent to `Esc`. |

Exports run in worker threads, so the UI stays responsive while the GPU
readback and ffmpeg pipeline work. The status ribbon shows
`exporting …` with a spinner, then switches to `saved PNG: path` (or an
error) when the worker finishes. Click `clear` to dismiss.

## The Playback menu

| Item | What it does |
|------|--------------|
| **Restart** | Rewinds the timeline to `t=0` and replays from the base frame. Equivalent to pressing `R`. |
| **Speed slider** | Adjusts the playback speed in the range 0.1× – 4×. Changes take effect immediately. |

## Keyboard shortcuts

These come from the underlying viewer and work regardless of which
panel has focus:

| Key | Action |
|-----|--------|
| `Space` | Play / pause |
| `←` `→` | Seek ±0.5 s |
| `↑` `↓` | Adjust playback speed |
| `,` `.` | Previous / next instruction |
| `R` | Restart (seek to `t=0`) |
| `H` | Show / hide the HUD (clock, progress bar, minimap) |
| `Esc` | Close the window |

Mouse drag pans the orthographic camera; the scroll wheel zooms.

## Help → About

Opens a small modal with the player version and the keyboard shortcut
cheat sheet — handy when you've just handed the binary to someone else.
