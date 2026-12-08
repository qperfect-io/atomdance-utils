# atomdance-player

Plays and exports [AtomDance](https://github.com/qperfect-io/atomdance) scene
files (`.adm` and `.adm.json`): an interactive window with a timeline, or
headless export to PNG, SVG and MP4.

## Install

```sh
cargo install atomdance-player
```

Video export needs `ffmpeg` on `$PATH`.

## Use

```sh
# Open a scene in a window, with a menu and a timeline scrubber.
atomdance-player demo.adm

# Print the scene's metadata and a timeline summary, without a window.
atomdance-player demo.adm --info

# Render the first frame; the extension picks PNG or SVG.
atomdance-player demo.adm --export-image out.png

# Render the whole timeline to MP4.
atomdance-player demo.adm --export-video out.mp4 --fps 60
```

`atomdance-player --help` lists every option. Scene files come from the
AtomDance libraries, for example `scene.save("demo.adm")` in Python.

## License

Apache-2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
