# Exporting images and video

The player exposes three export formats. All three are available both
from the CLI (for scripting / CI) and from the File menu in the
interactive viewer (for ad-hoc "I want a screenshot of this" moments).

## PNG — rasterised snapshot

```bash
atomdance-player demo.adm --export-image demo.png \
    --width 1920 --height 1080
```

- Rendered on a headless wgpu device — same backend as the interactive
  viewer, just without a window.
- Captures the **base frame** when launched with `--export-image`.
  From the menu it captures the **current** frame, so you can seek with
  `←`/`→` first and then export what you see.
- Output is 8-bit RGBA. No alpha compositing is applied — the stored
  background colour is baked into every pixel.

### Resolution and quality

Width and height are pixel-exact. Anti-aliasing is handled by the
renderer; you do **not** need to supersample for decent edges on atoms
and rings. For print output, 300 DPI at A4 is roughly 2480×3508; at
that size the PNG is still comfortably small because most of the
framebuffer is solid background.

## SVG — vector snapshot

```bash
atomdance-player demo.adm --export-image demo.svg \
    --width 800 --height 600
```

- Written by `atomdance_render::export_svg`, a Rust-side SVG writer that
  emits one element per scene entity — `<circle>` for atoms and
  traps, `<rect>` / `<path>` for shapes, `<text>` for labels.
- `--width` / `--height` only control the `viewBox` aspect and the
  `<svg>` header attributes; the geometry is world-units so the output
  scales losslessly to any display size.
- Ideal for embedding in LaTeX / web pages, or hand-editing in Inkscape.

## MP4 — rendered timeline

```bash
atomdance-player demo.adm --export-video demo.mp4 \
    --width 1920 --height 1080 --fps 60
```

Requires **ffmpeg on `$PATH`**. The player ticks the timeline at a
fixed dt of `1/fps`, renders each frame to RGBA on the headless wgpu
device, and pipes raw bytes into:

```text
ffmpeg -f rawvideo -pix_fmt rgba -s <W>x<H> -r <fps> -i pipe:0 \
       -c:v libx264 -pix_fmt yuv420p -movflags +faststart  <PATH>
```

- `libx264` + `yuv420p` is broadly compatible — the result plays in
  every browser, QuickTime, VLC, PowerPoint, etc.
- `+faststart` moves the `moov` atom to the head of the file, so the
  video starts playing while the rest is still downloading. Good for
  web embeds; no cost on local playback.
- Rendering is single-pass and roughly real-time on a modern GPU — a
  4 s demo at 60 fps takes ~5 s to encode on commodity hardware.

### Customising duration and speed

```bash
# Render only the first 2 seconds of the timeline at 30 fps.
atomdance-player demo.adm --export-video short.mp4 --duration 2 --fps 30

# Render at 0.5× playback speed (timeline covers twice as many frames).
atomdance-player demo.adm --export-video slow.mp4 --speed 0.5
```

`--speed` is the same factor the interactive viewer's speed slider
uses: it stretches or compresses the rendered-time axis. `--duration`
clips or extends the render independently of `--speed` — useful for
looping short previews.

## Output filenames

All three flags (`--export-image` / `--export-video`) take an explicit
path.

When exporting from the File menu instead, filenames are **derived from
the source path**: `demo.adm` → `demo.png`, `demo.svg`, `demo.mp4`,
written next to the scene file. This keeps ad-hoc exports tidy without
pulling in a file-picker dependency. If you need a different path, use
the CLI flag.
