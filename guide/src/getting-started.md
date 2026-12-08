# Getting started

## Install

The player is a standard Cargo workspace. Build from source (there is
no published binary yet):

```bash
git clone https://github.com/qperfect-io/atomdance-utils.git
cd atomdance-utils

# Build in release mode.  The first build clones atomdance-rs from
# GitLab automatically (it's declared as a git dependency); subsequent
# builds use Cargo's cache.  Debug builds work but playback is slower
# and video export in particular benefits a lot from -O.
cargo build --release -p atomdance-player
```

The binary lands at `target/release/atomdance-player`.

### Local development against `atomdance-rs`

If you're editing `atomdance-rs` at the same time as the player, clone
it next to this repo:

```bash
git clone https://github.com/qperfect-io/atomdance-rs.git ../atomdance-rs
```

Cargo automatically uses the sibling checkout (via the `paths` entries
in `.cargo/config.toml`) and ignores the git dep. Changes in the
sibling appear on the next `cargo build` with no publish step — like
Julia's `Pkg.develop`. Remove the sibling to go back to the git dep.

### Runtime dependencies

- **GPU / Vulkan stack** for PNG and MP4 export (uses wgpu in headless
  mode) and for the interactive viewer. On Linux you may need
  `VK_LAYER_PATH` and `LD_LIBRARY_PATH` set.
- **`ffmpeg`** for video export. The player invokes it as a subprocess
  and pipes raw RGBA frames into stdin — no linking required.

## Your first scene file

Produce a `.adm` file with one of the wrappers (Python shown here; Julia
is analogous):

```python
from atomdance import Scene, Sequence

scene = Scene()
tw = scene.add_tweezer(-2.0, 0.0)
atoms = [scene.add_atom(i * 2.0, 0.0) for i in range(5)]

seq = Sequence(max_velocity=8.0)
for atom in atoms:
    x, y, _ = atom.position
    seq.teleport_tweezer(tw, x, y)
    seq.pickup(tw, atom)
    seq.move_tweezer(tw, 0.0, 0.0)
    seq.drop(tw)
    seq.barrier()

scene.append(seq)              # compile the sequence onto the scene's timeline

doc = scene.to_document()      # base frame + timeline, one animation per file
doc.title = "Atom gather demo"
doc.save("demo.adm")
```

`scene.save("demo.adm")` is the one-liner shortcut when you don't need to
set metadata.

Now play it:

```bash
atomdance-player demo.adm
```

You should see a window with five atoms in a row and a tweezer off to
the left, the title bar reading "Atom gather demo", and a timeline
scrubber at the bottom. Close the window or press `Esc` to exit.

## CLI reference

```text
atomdance-player [OPTIONS] <FILE>

Arguments:
  <FILE>   Path to a `.adm` (binary) or `.adm.json` (JSON) scene file.

Options:
      --speed <FACTOR>         Playback speed multiplier (default: 1.0)
      --export-image <PATH>    Render the base frame and exit (.png or .svg)
      --export-video <PATH>    Render the full timeline to MP4 and exit
  -W, --width <PX>             Output / window width  (default: 1280)
  -H, --height <PX>            Output / window height (default: 720)
      --fps <FPS>              Video framerate (default: 60)
      --duration <SECONDS>     Override the rendered duration (defaults to
                               the timeline's natural length)
      --info                   Print metadata + scene summary and exit
      --clock                  Show the elapsed-time clock (top-left)
      --progress               Show a progress bar along the bottom edge
      --minimap                Show a minimap with the camera view (bottom-right)
      --3d                     Open in the 3D view (V switches 2D / 3D)
  -h, --help                   Print help
  -V, --version                Print version
```
