// Copyright (c) 2026 QPerfect SAS
// SPDX-License-Identifier: Apache-2.0

//! Standalone viewer + exporter for AtomDance `.adm` scene files.
//!
//! # Usage
//!
//! The player can run in three modes, selected by command-line flags:
//!
//! 1. **Interactive viewer** (default) — open a window and play the scene's
//!    timeline in the AtomDance viewer (transport, lanes, inspector), under a
//!    menubar with exports, the HUD and the theme.
//! 2. **Image export** (`--export-image PATH`) — render the base frame and
//!    exit. Format chosen by extension (`.png` or `.svg`).
//! 3. **Video export** (`--export-video PATH`) — render the full timeline to
//!    MP4 via ffmpeg and exit.
//!
//! The saved styles, camera, and background are preserved verbatim — no theme
//! is re-applied at load time.

use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex};
use std::time::Duration;

use anyhow::{anyhow, bail, Context, Result};
use atomdance_render::{export_svg, SvgOptions};
use atomdance_scene::{
    Document, DrawMode, Frame, HudClock, HudGantt, HudMinimap, HudProgress, Scene, Theme,
};
use atomdance_viewer::{egui, hud_menu, Viewer, ViewerConfig};
use clap::Parser;

#[derive(Parser, Debug)]
#[command(
    name = "atomdance-player",
    version,
    about = "Play and export AtomDance .adm scene files",
    long_about = None,
)]
struct Args {
    /// Path to a `.adm` (binary) or `.adm.json` (JSON) scene file.
    file: PathBuf,

    /// Playback speed multiplier (1.0 = realtime, 0.5 = half-speed, …).
    #[arg(long, default_value_t = 1.0)]
    speed: f32,

    /// Render the base frame to PATH and exit.  Format is chosen by
    /// extension: `.png` (raster) or `.svg` (vector).
    #[arg(long, value_name = "PATH", conflicts_with = "export_video")]
    export_image: Option<PathBuf>,

    /// Render the entire timeline to PATH (MP4) and exit.  Requires
    /// ffmpeg on $PATH.
    #[arg(long, value_name = "PATH")]
    export_video: Option<PathBuf>,

    /// Width of the output frame / window in pixels.
    #[arg(short = 'W', long, default_value_t = 1280)]
    width: u32,

    /// Height of the output frame / window in pixels.
    #[arg(short = 'H', long, default_value_t = 720)]
    height: u32,

    /// Frames per second for video export.
    #[arg(long, default_value_t = 60)]
    fps: u32,

    /// Override the rendered duration (seconds).  Defaults to the
    /// timeline's natural duration.
    #[arg(long)]
    duration: Option<f32>,

    /// Print scene metadata + timeline summary and exit (no viewer).
    #[arg(long)]
    info: bool,

    /// Show the elapsed-time clock (top-left), in the viewer and in exports.
    #[arg(long)]
    clock: bool,

    /// Show a progress bar along the bottom edge.
    #[arg(long)]
    progress: bool,

    /// Show a minimap of the scene (bottom-right) with the camera view outlined.
    #[arg(long)]
    minimap: bool,

    /// Draw the scene's Gantt chart as a strip along the bottom edge, for
    /// exports. With a value, show that span of scene time around the cursor
    /// instead of the whole program. The window shows the chart in its own
    /// panel either way.
    #[arg(long, value_name = "WINDOW", num_args = 0..=1)]
    gantt: Option<Option<f32>>,

    /// Open the window in its 3D view (atoms and traps at their real height,
    /// Blender-style navigation). `V` in the window switches between 2D and 3D
    /// either way.
    #[arg(long = "3d")]
    view_3d: bool,
}

fn main() -> Result<()> {
    let args = Args::parse();
    let mut document = load_document(&args.file)
        .with_context(|| format!("loading scene from {}", args.file.display()))?;
    if args.clock || args.progress || args.minimap || args.gantt.is_some() {
        add_hud(&mut document, &args);
    }

    if args.info {
        print_info(&document);
        return Ok(());
    }

    if let Some(path) = &args.export_image {
        return export_image_to(&document, path, args.width, args.height);
    }
    if let Some(path) = &args.export_video {
        return export_video_to(
            &document, path, args.width, args.height, args.fps, args.speed, args.duration,
        );
    }

    run_viewer(document, args.file, args.speed, args.width, args.height, args.view_3d)
}

// Loading

// The format comes from the content, not the extension, so `SCENE.JSON` or a
// JSON file named `.adm` loads too.
fn load_document(path: &Path) -> Result<Document> {
    Document::from_bytes(&std::fs::read(path)?).map_err(Into::into)
}

// Turn on the HUD parts the flags ask for, keeping any the document already
// configures. Done on the base frame, so restarting playback keeps them.
fn add_hud(doc: &mut Document, args: &Args) {
    edit_base(doc, |scene| {
        let mut hud = scene.hud().clone();
        if args.clock && hud.clock.is_none() {
            hud.clock = Some(HudClock::default());
        }
        if args.progress && hud.progress.is_none() {
            hud.progress = Some(HudProgress::default());
        }
        if args.minimap && hud.minimap.is_none() {
            hud.minimap = Some(HudMinimap::default());
        }
        if let Some(window) = args.gantt {
            hud.gantt = Some(HudGantt { window, ..hud.gantt.clone().unwrap_or_default() });
        }
        scene.set_hud(hud);
    });
}

// Apply `f` to the document's base frame, which restarts and MP4 exports
// replay from.
fn edit_base(doc: &mut Document, f: impl FnOnce(&mut Scene)) {
    let mut scene = Scene::new();
    scene.restore(&doc.frame);
    f(&mut scene);
    doc.frame = scene.snapshot();
}

// --info

fn print_info(doc: &Document) {
    let md = doc.metadata();
    println!("format_version : {}", md.format_version);
    println!("title          : {}", md.title.as_deref().unwrap_or("-"));
    println!("author         : {}", md.author.as_deref().unwrap_or("-"));
    println!("length_unit    : {}", md.length_unit.as_deref().unwrap_or("-"));
    println!("created_at     : {}", md.created_at.as_deref().unwrap_or("-"));
    println!("app_version    : {}", md.app_version.as_deref().unwrap_or("-"));

    let mut scene = Scene::new();
    scene.restore(&doc.frame);
    println!(
        "frame          : {} traps, {} atoms, {} shapes",
        scene.trap_count(),
        scene.atom_count(),
        scene.shape_count(),
    );

    let duration = doc.timeline.as_ref().map_or(0.0, |t| t.total_duration);
    println!("timeline       : {duration:.2}s");
    let gantt = scene.gantt();
    if !gantt.is_empty() {
        println!("gantt          : {} lanes, {} ops, ends at {:.2}", gantt.lanes.len(), gantt.ops().count(), gantt.end());
    }
}

// Interactive viewer

struct PlayerState {
    document: Document,
    source_path: PathBuf,
    show_info: bool,
    show_about: bool,
    export_status: Option<String>,
    export_in_progress: bool,
    video_width: u32,
    video_height: u32,
    video_fps: u32,
    quit_requested: bool,
}

impl PlayerState {
    /// Reset the scene to the document's base frame and (re)start its timeline.
    fn restart(&self, scene: &mut Scene) {
        scene.load_document(self.document.clone());
    }
}

fn run_viewer(
    document: Document,
    source_path: PathBuf,
    speed: f32,
    width: u32,
    height: u32,
    view_3d: bool,
) -> Result<()> {
    let state: Arc<Mutex<PlayerState>> = Arc::new(Mutex::new(PlayerState {
        document,
        source_path,
        show_info: false,
        show_about: false,
        export_status: None,
        export_in_progress: false,
        video_width: width,
        video_height: height,
        video_fps: 60,
        quit_requested: false,
    }));
    let scene = Scene::from_document(state.lock().unwrap().document.clone());
    // CCD documents open in the CCD view.
    let draw_mode = scene.draw_mode().clone();

    let (title, bg) = {
        let s = state.lock().unwrap();
        (
            s.document
                .metadata()
                .title
                .clone()
                .unwrap_or_else(|| "atomdance-player".to_string()),
            *scene.background(),
        )
    };
    let hook_state = state.clone();
    let config = ViewerConfig {
        title,
        width,
        height,
        background: [bg.r as f64, bg.g as f64, bg.b as f64, bg.a as f64],
        ui_hook: Some(Arc::new(move |ctx, scene| {
            let mut s = hook_state.lock().unwrap();
            draw_ui(&mut s, &hook_state, ctx, scene);
        })),
        view_3d,
        ..ViewerConfig::default()
    };

    let shared_scene = Arc::new(Mutex::new(scene));
    let viewer = Viewer::open_full(shared_scene.clone(), config, draw_mode);
    viewer.set_speed(speed);   // the viewer owns the clock; apply the CLI speed

    // The viewer ticks the scene from its own render thread using real
    // wall-clock dt. This loop just watches for File > Quit and idles
    // otherwise; ticking here too would double-advance the timeline.
    let idle = Duration::from_secs_f32(1.0 / 60.0);
    while viewer.is_open() {
        if state.lock().unwrap().quit_requested {
            break;
        }
        std::thread::sleep(idle);
    }
    Ok(())
}

// UI

// `owner` is the Arc behind `state`; export workers lock it once the frame
// has released the lock.
fn draw_ui(state: &mut PlayerState, owner: &Arc<Mutex<PlayerState>>, ctx: &egui::Context, scene: &mut Scene) {
    ctx.root_ui(|root| egui::Panel::top("player_menu").show(root, |ui| {
        egui::MenuBar::new().ui(ui, |ui| {
            ui.menu_button("File", |ui| {
                if ui.button("Document info…").clicked() {
                    state.show_info = true;
                    ui.close();
                }
                ui.separator();
                let busy = state.export_in_progress;
                if ui.add_enabled(!busy, egui::Button::new("Export PNG")).clicked() {
                    let path = derived_path(&state.source_path, "png");
                    start_image_export(state, owner, scene, path);
                    ui.close();
                }
                if ui.add_enabled(!busy, egui::Button::new("Export SVG")).clicked() {
                    let path = derived_path(&state.source_path, "svg");
                    start_image_export(state, owner, scene, path);
                    ui.close();
                }
                if ui.add_enabled(!busy, egui::Button::new("Export MP4…")).clicked() {
                    let path = derived_path(&state.source_path, "mp4");
                    start_video_export(state, owner, path);
                    ui.close();
                }
                ui.separator();
                if ui.button("Quit").clicked() {
                    state.quit_requested = true;
                    ui.close();
                }
            });

            // Play, step and speed live in the viewer's transport.
            ui.menu_button("Playback", |ui| {
                if ui.add(egui::Button::new("Restart").shortcut_text("R")).clicked() {
                    state.restart(scene);
                    ui.close();
                }
            });

            ui.menu_button("View", |ui| view_menu(state, ui, scene));

            ui.menu_button("Help", |ui| {
                if ui.button("About").clicked() {
                    state.show_about = true;
                    ui.close();
                }
            });
        });
    }));

    if state.show_info {
        let mut open = true;
        egui::Window::new("Document info")
            .open(&mut open)
            .resizable(false)
            .collapsible(false)
            .show(ctx, |ui| {
                info_ui(state, ui);
            });
        state.show_info = open;
    }

    if state.show_about {
        let mut open = true;
        egui::Window::new("About")
            .open(&mut open)
            .resizable(false)
            .collapsible(false)
            .show(ctx, |ui| {
                ui.label(egui::RichText::new("AtomDance Player").strong());
                ui.label(concat!("Version ", env!("CARGO_PKG_VERSION")));
                ui.add_space(6.0);
                ui.label("Plays and exports AtomDance .adm scenes.");
                ui.label("Press ? for the keyboard shortcuts.");
                ui.add_space(6.0);
                ui.horizontal(|ui| {
                    ui.label("Developed by");
                    ui.hyperlink_to("QPerfect", "https://qperfect.io");
                });
            });
        state.show_about = open;
    }

    if let Some(msg) = state.export_status.clone() {
        ctx.root_ui(|root| egui::Panel::bottom("player_status").show(root, |ui| {
            ui.horizontal(|ui| {
                ui.label(&msg);
                if state.export_in_progress {
                    ui.spinner();
                } else if ui.small_button("clear").clicked() {
                    state.export_status = None;
                }
            });
        }));
    }
}

// View settings. Each change goes to the live scene and to the document's base
// frame, so it survives Restart and shows in exports.
fn view_menu(state: &mut PlayerState, ui: &mut egui::Ui, scene: &mut Scene) {
    let mut hud = scene.hud().clone();
    if hud_menu(ui, &mut hud) {
        scene.set_hud(hud.clone());
        edit_base(&mut state.document, |s| s.set_hud(hud));
    }
    // The viewer draws in the mode it opened with, so a CCD document gets no
    // theme menu and a schematic one only the schematic presets: crossing
    // over would change the colours but not the drawing.
    if *scene.draw_mode() != DrawMode::Default {
        return;
    }
    ui.separator();
    ui.menu_button("Theme", |ui| {
        let presets = Theme::PRESETS.iter().filter(|p| (p.make)().draw_mode() == DrawMode::Default);
        for preset in presets {
            if ui.button(preset.label).clicked() {
                // `set_theme` keeps the styles the scene sets explicitly.
                scene.set_theme((preset.make)());
                edit_base(&mut state.document, |s| s.set_theme((preset.make)()));
                ui.close();
            }
        }
    });
}

// The document's metadata. Counts and duration are in the viewer's Scene tab.
fn info_ui(state: &PlayerState, ui: &mut egui::Ui) {
    let md = state.document.metadata();
    egui::Grid::new("scene_info_grid")
        .num_columns(2)
        .striped(true)
        .show(ui, |ui| {
            let row = |ui: &mut egui::Ui, k: &str, v: &str| {
                ui.label(k);
                ui.monospace(v);
                ui.end_row();
            };
            row(ui, "title", md.title.as_deref().unwrap_or("-"));
            row(ui, "author", md.author.as_deref().unwrap_or("-"));
            row(ui, "length unit", md.length_unit.as_deref().unwrap_or("-"));
            row(ui, "created at", md.created_at.as_deref().unwrap_or("-"));
            row(ui, "app version", md.app_version.as_deref().unwrap_or("-"));
            row(ui, "format version", &md.format_version.to_string());
            row(ui, "file", &state.source_path.display().to_string());
        });
}

// Menu-driven exports — spawn a worker thread so the UI stays responsive
// during GPU readback / ffmpeg encode.

fn start_image_export(state: &mut PlayerState, owner: &Arc<Mutex<PlayerState>>, scene: &Scene, path: PathBuf) {
    let snapshot = scene.snapshot();
    let (w, h) = (state.video_width, state.video_height);
    state.export_in_progress = true;
    state.export_status = Some(format!("exporting {}…", path.display()));
    let owner = owner.clone();
    std::thread::spawn(move || {
        let result = write_frame_image(&snapshot, &path, w, h);
        finish_export(&owner, result, &path);
    });
}

fn start_video_export(state: &mut PlayerState, owner: &Arc<Mutex<PlayerState>>, path: PathBuf) {
    // Render from the base frame + full timeline so the file always spans the
    // whole animation; live scene state would start wherever the user has
    // scrubbed to.
    let document = state.document.clone();
    let (w, h) = (state.video_width, state.video_height);
    let fps = state.video_fps;
    state.export_in_progress = true;
    state.export_status = Some(format!("exporting {}…", path.display()));
    let owner = owner.clone();
    std::thread::spawn(move || {
        let result = export_video_to(&document, &path, w, h, fps, 1.0, None);
        finish_export(&owner, result, &path);
    });
}

fn finish_export(owner: &Mutex<PlayerState>, result: Result<()>, path: &Path) {
    let kind = path.extension().and_then(|e| e.to_str()).unwrap_or("file").to_ascii_uppercase();
    if let Ok(mut s) = owner.lock() {
        s.export_in_progress = false;
        s.export_status = Some(match &result {
            Ok(_) => format!("saved {kind}: {}", path.display()),
            Err(e) => format!("{kind} export failed: {e}"),
        });
    }
}

fn derived_path(source: &Path, new_ext: &str) -> PathBuf {
    // Strip the double extension `.adm.json` before the single-dot
    // cases, otherwise `foo.adm.json` would end up as `foo.adm.<ext>`.
    let mut stem = source
        .file_name()
        .and_then(|f| f.to_str())
        .unwrap_or("scene")
        .to_string();
    for ext in [".adm.json", ".adm", ".json"] {
        if stem.ends_with(ext) {
            stem.truncate(stem.len() - ext.len());
            break;
        }
    }
    let parent = source.parent().unwrap_or(Path::new("."));
    parent.join(format!("{stem}.{new_ext}"))
}

// Rendering helpers — shared by the CLI and the UI export threads.

fn export_image_to(doc: &Document, path: &Path, width: u32, height: u32) -> Result<()> {
    write_frame_image(&doc.frame, path, width, height)
}

// Picks PNG or SVG from the extension; no extension means PNG.
fn write_frame_image(frame: &Frame, path: &Path, width: u32, height: u32) -> Result<()> {
    let mut scene = Scene::new();
    scene.restore(frame);

    let ext = path
        .extension()
        .and_then(|e| e.to_str())
        .map(|e| e.to_ascii_lowercase());
    match ext.as_deref() {
        Some("svg") => write_svg(&scene, path, width, height),
        Some("png") | None => write_png(&scene, path, width, height),
        Some(other) => bail!("unsupported image extension {other:?} — use .png or .svg"),
    }
}

fn export_video_to(
    doc: &Document,
    path: &Path,
    width: u32,
    height: u32,
    fps: u32,
    speed: f32,
    duration_override: Option<f32>,
) -> Result<()> {
    let mut scene = Scene::from_document(doc.clone());
    let total = duration_override.unwrap_or_else(|| scene.timeline_duration());
    if total <= 0.0 {
        bail!("nothing to render: timeline duration is zero");
    }
    atomdance_render::export_video(&mut scene, path, width, height, fps, total, speed, |_, _| {})
        .map_err(|e| anyhow!(e))?;
    let (w, h) = atomdance_render::even_size(width, height);
    println!("Wrote {} ({w}×{h} @ {fps}fps, {total:.2}s)", path.display());
    Ok(())
}

fn write_svg(scene: &Scene, path: &Path, width: u32, height: u32) -> Result<()> {
    let opts = SvgOptions {
        width: width as f32,
        height: height as f32,
        background: *scene.background(),
    };
    let svg = export_svg(scene, &opts);
    std::fs::write(path, svg)?;
    println!("Wrote {} ({width}×{height} SVG)", path.display());
    Ok(())
}

fn write_png(scene: &Scene, path: &Path, width: u32, height: u32) -> Result<()> {
    atomdance_render::render_png(scene, path, width, height).map_err(|e| anyhow!(e))?;
    println!("Wrote {} ({width}×{height} PNG)", path.display());
    Ok(())
}

#[cfg(test)]
mod hud_flag_tests {
    use super::*;
    use atomdance_scene::Hud;

    #[test]
    fn flags_add_hud_parts_to_the_base_frame() {
        let mut doc = Document::new(Scene::new().snapshot());
        let args = Args::parse_from(["atomdance-player", "x.adm", "--clock", "--minimap"]);
        add_hud(&mut doc, &args);
        let mut scene = Scene::new();
        scene.restore(&doc.frame);
        assert!(scene.hud().clock.is_some() && scene.hud().minimap.is_some());
        assert!(scene.hud().progress.is_none());
    }

    #[test]
    fn view_edits_reach_the_base_frame() {
        let mut doc = Document::new(Scene::new().snapshot());
        edit_base(&mut doc, |s| {
            s.set_hud(Hud { progress: Some(HudProgress::default()), ..Default::default() });
            s.set_theme(Theme::light());
        });
        let scene = Scene::from_document(doc);
        assert!(scene.hud().progress.is_some());
        assert_eq!(*scene.background(), Theme::light().background);
    }

    #[test]
    fn documents_load_by_content_not_extension() {
        let dir = std::env::temp_dir().join(format!("atomdance-player-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let doc = Document::new(Scene::new().snapshot());
        let json = dir.join("scene.adm");
        std::fs::write(&json, doc.to_json().unwrap()).unwrap();
        let upper = dir.join("SCENE.JSON");
        std::fs::write(&upper, doc.to_json().unwrap()).unwrap();
        let bin = dir.join("scene.json");
        std::fs::write(&bin, doc.to_postcard().unwrap()).unwrap();
        for path in [&json, &upper, &bin] {
            assert!(load_document(path).is_ok(), "{}", path.display());
        }
        std::fs::remove_dir_all(&dir).unwrap();
    }
}
