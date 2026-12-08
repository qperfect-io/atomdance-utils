// Copyright (c) 2026 QPerfect SAS
// SPDX-License-Identifier: Apache-2.0

import init, { Document, Scene, Viewer, type Atom, type Shape, type Trap } from "@qperfect/atomdance";
import { version } from "../package.json";

import { type Command, bindCommandKeys, commandMap, primaryKey } from "./commands";
import { PlayerState, SPEED_PRESETS, THEMES, type ThemeId } from "./player";
import { mountMenuBar, type MenuSpec } from "./ui/menubar";
import { mountTransport } from "./ui/transport";
import { mountInspector } from "./ui/inspector";
import { mountGanttPanel } from "./ui/ganttPanel";
import { mountAboutModal, mountShortcutsModal } from "./ui/aboutModal";
import { mountEmptyState } from "./ui/emptyState";
import { showWebgpuFallback } from "./ui/webgpuFallback";
import { mountSplash } from "./ui/splash";
import { mountToasts } from "./ui/toast";
import { bindFileDrop } from "./util/drop";
import { rgbaToPngBlob, downloadBlob } from "./util/pngEncode";
import { CanvasRecorder, pickWebmMime } from "./util/webmRecord";

async function main(): Promise<void> {
  const app = document.getElementById("app")!;
  const overlay = document.getElementById("overlay")!;
  const canvas = document.getElementById("canvas") as HTMLCanvasElement;
  const stage = document.getElementById("stage")!;
  const context = document.getElementById("context")!;
  const dock = document.getElementById("dock")!;
  const timeline = document.getElementById("timeline")!;

  // UI palette before any mount, so the first paint matches the theme.
  document.documentElement.dataset.uiTheme = THEMES[0]!.ui;

  const toasts = mountToasts(overlay);
  const splash = mountSplash(overlay);
  const fail = (detail: string) => {
    splash.remove();
    app.hidden = true;
    showWebgpuFallback(overlay, detail);
  };

  // Capability check before touching wasm.
  if (!("gpu" in navigator)) return fail("navigator.gpu is undefined");
  try {
    await init();
  } catch (e) {
    return fail(String(e));
  }
  // Viewer.create requests the adapter; WebGPU that is present but broken
  // (some Linux and flagged-Firefox setups) throws here.
  const scene = new Scene();
  let viewer: Viewer;
  try {
    // The viewer sizes the canvas to its box and pans, zooms and picks on
    // pointer input.
    viewer = await Viewer.create(canvas, scene, { autoResize: true, input: true });
  } catch (e) {
    return fail(String(e));
  }
  splash.done();

  const state = new PlayerState(scene, viewer);
  try {
    if (window.localStorage.getItem("atomdance.trajectories") === "1") state.showTrajectories = true;
  } catch {
    /* storage blocked */
  }

  const fileInput = document.createElement("input");
  fileInput.type = "file";
  fileInput.accept = ".adm,.json,.adm.json,.bin";
  fileInput.hidden = true;
  overlay.appendChild(fileInput);

  const dropOverlay = document.createElement("div");
  dropOverlay.className = "drop-overlay";
  dropOverlay.hidden = true;
  dropOverlay.innerHTML = "<div>Drop the file to open it</div>";
  overlay.appendChild(dropOverlay);

  let recorder: CanvasRecorder | null = null;
  const webmMime = pickWebmMime();
  const hasDoc = () => state.hasDocument();
  const hasTimeline = () => hasDoc() && scene.hasTimeline;

  // Dock visibility: docked on wide windows, a drawer on narrow ones.
  let dockOpen = window.innerWidth >= 900;
  const setDock = (open: boolean) => {
    dockOpen = open;
    app.dataset.dock = open ? "open" : "closed";
    const toggle = document.querySelector<HTMLButtonElement>(".dock-toggle");
    toggle?.setAttribute("aria-expanded", String(open));
    toggle?.setAttribute("aria-label", open ? "Hide inspector" : "Show inspector");
  };
  setDock(dockOpen);

  // Every action, once. Menus, keys and the shortcuts dialog read this.
  const list: Command[] = [
    { id: "file.open", group: "File", label: "Open…", keys: ["Ctrl+o", "Meta+o"], run: () => fileInput.click() },
    { id: "file.png", group: "File", label: "Export PNG", run: exportPng, enabled: hasDoc },
    { id: "file.svg", group: "File", label: "Export SVG", run: exportSvg, enabled: hasDoc },
    {
      id: "file.webm",
      group: "File",
      label: webmMime ? "Record WebM" : "Record WebM (not supported here)",
      run: toggleRecord,
      enabled: () => webmMime !== null && hasDoc(),
      checked: () => recorder !== null,
    },
    { id: "playback.toggle", group: "Playback", label: "Play / pause", keys: [" "], run: () => state.togglePlay(), enabled: hasTimeline },
    { id: "playback.prev", group: "Playback", label: "Previous step", keys: [","], run: () => state.step(-1), enabled: hasTimeline },
    { id: "playback.next", group: "Playback", label: "Next step", keys: ["."], run: () => state.step(1), enabled: hasTimeline },
    { id: "playback.back", group: "Playback", label: "Back 0.5 s", keys: ["ArrowLeft"], run: () => state.seekDelta(-0.5 * state.scene.timeScale), enabled: hasTimeline },
    { id: "playback.fwd", group: "Playback", label: "Forward 0.5 s", keys: ["ArrowRight"], run: () => state.seekDelta(0.5 * state.scene.timeScale), enabled: hasTimeline },
    { id: "playback.coarseBack", group: "Playback", label: "Back 5 %", keys: ["Shift+ArrowLeft"], run: () => state.seekDelta(-0.05 * state.scene.timelineDuration), enabled: hasTimeline },
    { id: "playback.coarseFwd", group: "Playback", label: "Forward 5 %", keys: ["Shift+ArrowRight"], run: () => state.seekDelta(0.05 * state.scene.timelineDuration), enabled: hasTimeline },
    { id: "playback.restart", group: "Playback", label: "Restart", keys: ["r", "R"], run: () => state.restartFromInitial(), enabled: hasDoc },
    { id: "playback.faster", group: "Playback", label: "Faster", keys: ["ArrowUp", "]"], run: () => state.cycleSpeed(1), enabled: hasDoc },
    { id: "playback.slower", group: "Playback", label: "Slower", keys: ["ArrowDown", "["], run: () => state.cycleSpeed(-1), enabled: hasDoc },
    { id: "playback.loop", group: "Playback", label: "Loop", keys: ["l", "L"], run: () => state.toggleLoop(), checked: () => state.loop },
    ...SPEED_PRESETS.map<Command>((s) => ({
      id: `speed.${s}`,
      group: "Playback",
      label: `${s}×`,
      run: () => state.setSpeed(s),
      checked: () => state.speed === s,
      enabled: hasDoc,
    })),
    { id: "view.inspector", group: "View", label: "Inspector", keys: ["i", "I"], run: () => setDock(!dockOpen), checked: () => dockOpen, enabled: hasDoc },
    { id: "view.lanes", group: "View", label: "Lanes", keys: ["g", "G"], run: () => gantt.toggle(), checked: () => gantt.isVisible() && state.hasGantt(), enabled: () => state.hasGantt() },
    { id: "view.details", group: "View", label: "Scene details", run: () => { setDock(true); inspector.showTab("scene"); }, enabled: hasDoc },
    { id: "view.fit", group: "View", label: "Fit scene", keys: ["f", "F"], run: () => { autoFit = true; fit(); }, enabled: hasDoc },
    { id: "view.present", group: "View", label: "Presentation mode", keys: ["p", "P"], run: togglePresenting, checked: () => state.presenting, enabled: hasDoc },
    { id: "view.hud", group: "View", label: "Overlays", keys: ["h", "H"], run: () => state.toggleHud(), checked: () => { const h = state.hud(); return h.clock || h.progress || h.minimap; }, enabled: hasDoc },
    { id: "view.trajectories", group: "View", label: "Trajectories", keys: ["t", "T"], run: () => state.setTrajectories(!state.showTrajectories), checked: () => state.showTrajectories, enabled: hasDoc },
    { id: "theme.document", group: "View", label: "Document", run: () => state.setTheme(null), checked: () => state.themeId === null, enabled: hasDoc },
    ...THEMES.map<Command>((theme, i) => ({
      id: `theme.${i}`,
      group: "View",
      label: theme.label,
      run: () => state.setTheme(i as ThemeId),
      checked: () => state.themeId === i,
    })),
    { id: "help.keys", group: "Help", label: "Keyboard shortcuts", keys: ["?"], run: () => shortcuts.open() },
    { id: "help.about", group: "Help", label: "About AtomDance Player", run: () => about.open() },
    { id: "app.escape", group: "View", label: "Leave presentation / clear selection", keys: ["Escape"], run: escape },
  ];
  const commands = commandMap(list);

  const menus: MenuSpec[] = [
    { label: "File", entries: ["file.open", "-", "file.png", "file.svg", "file.webm"] },
    {
      label: "Playback",
      entries: ["playback.toggle", "playback.restart", "-", "playback.prev", "playback.next", "-", "playback.loop", { heading: "Speed" }, ...SPEED_PRESETS.map((s) => `speed.${s}`)],
    },
    {
      label: "View",
      entries: ["view.inspector", "view.lanes", "view.details", "-", "view.fit", "view.present", "-", "view.hud", "view.trajectories", { heading: "Theme" }, "theme.document", ...THEMES.map((_, i) => `theme.${i}`)],
    },
    { label: "Help", entries: ["help.keys", "-", "help.about"] },
  ];

  const menubar = mountMenuBar(document.getElementById("menubar")!, commands, menus, () => setDock(!dockOpen));
  setDock(dockOpen); // sync the toggle button now that it exists
  const empty = mountEmptyState(stage, () => fileInput.click(), primaryKey(commands.get("file.open")!));
  const transport = mountTransport(timeline, state, commands);
  const gantt = mountGanttPanel(timeline, state);
  const inspector = mountInspector(dock, state);
  const about = mountAboutModal(overlay, version);
  const shortcuts = mountShortcutsModal(overlay, commands);
  bindCommandKeys(commands);

  function togglePresenting() {
    state.togglePresenting();
    if (state.presenting) toasts.push("Presentation mode. Press P or Esc to leave.", "info");
  }

  function escape() {
    menubar.close();
    if (state.presenting) state.togglePresenting();
    else if (state.selectedOp || state.selectedEntity) {
      state.selectOp(null);
      state.selectEntity(null);
    } else if (dockOpen && window.innerWidth < 900) setDock(false);
  }

  // Context line over the stage: what is open, and where the pointer is.
  context.innerHTML = `<span class="ctx-file"></span><span class="ctx-counts"></span><span class="ctx-view">2D view</span><span class="ctx-spacer"></span><span class="ctx-coords"></span>`;
  const ctxFile = context.querySelector<HTMLElement>(".ctx-file")!;
  const ctxCounts = context.querySelector<HTMLElement>(".ctx-counts")!;
  const ctxCoords = context.querySelector<HTMLElement>(".ctx-coords")!;
  const refreshContext = () => {
    if (!hasDoc()) return;
    const title = state.meta().title;
    ctxFile.textContent = title ? `${title} · ${state.fileName}` : state.fileName;
    const n = (v: number, one: string, many: string) => `${v} ${v === 1 ? one : many}`;
    ctxCounts.textContent = [
      n(scene.trapCount, "trap", "traps"),
      n(scene.atomCount, "atom", "atoms"),
      scene.aodCount ? n(scene.aodCount, "AOD", "AODs") : "",
    ]
      .filter(Boolean)
      .join(" · ");
  };

  // Settings changes and selections rebuild the static UI.
  state.on(() => {
    app.dataset.doc = hasDoc() ? "open" : "none";
    app.dataset.present = String(state.presenting);
    app.dataset.lanes = String(state.hasGantt() && gantt.isVisible());
    empty.setVisible(!hasDoc());
    refreshContext();
    transport.refresh();
    gantt.refresh();
    inspector.refresh();
  });

  // File loading
  async function loadFile(file: File) {
    try {
      const doc = Document.fromBytes(new Uint8Array(await file.arrayBuffer()));
      state.loadDocument(doc, file.name);
      autoFit = true;
      toasts.push(`Opened ${file.name}`, "ok");
    } catch (e) {
      toasts.push(`Could not open ${file.name}. ${String(e)}`, "error");
    }
  }
  fileInput.addEventListener("change", () => {
    const f = fileInput.files?.[0];
    if (f) {
      void loadFile(f);
      fileInput.value = "";
    }
  });
  bindFileDrop(dropOverlay, (f) => void loadFile(f));

  // Exports
  async function exportPng() {
    const w = Math.max(1, canvas.width);
    const h = Math.max(1, canvas.height);
    try {
      const rgba = await viewer.renderToBuffer(w, h);
      downloadBlob(await rgbaToPngBlob(rgba, w, h), derivedName(state.fileName, "png"));
      toasts.push(`Saved ${derivedName(state.fileName, "png")}`, "ok");
    } catch (e) {
      toasts.push(`PNG export failed. ${String(e)}`, "error");
    }
  }

  function exportSvg() {
    try {
      const w = Math.max(800, canvas.clientWidth);
      const h = Math.max(450, canvas.clientHeight);
      const blob = new Blob([scene.exportSvg(w, h)], { type: "image/svg+xml" });
      downloadBlob(blob, derivedName(state.fileName, "svg"));
      toasts.push(`Saved ${derivedName(state.fileName, "svg")}`, "ok");
    } catch (e) {
      toasts.push(`SVG export failed. ${String(e)}`, "error");
    }
  }

  async function toggleRecord() {
    if (!webmMime) return;
    if (recorder) {
      try {
        const blob = await recorder.stop();
        downloadBlob(blob, derivedName(state.fileName, "webm"));
        toasts.push(`Saved ${derivedName(state.fileName, "webm")}`, "ok");
      } catch (e) {
        toasts.push(`Recording failed. ${String(e)}`, "error");
      } finally {
        recorder = null;
        app.dataset.recording = "false";
        state.notify();
      }
      return;
    }
    try {
      recorder = new CanvasRecorder(canvas, 60, webmMime);
      recorder.start();
      app.dataset.recording = "true";
      toasts.push("Recording. Choose File › Record WebM again to stop.", "info");
      state.notify();
    } catch (e) {
      recorder = null;
      toasts.push(`Could not start recording. ${String(e)}`, "error");
    }
  }

  // Keep the scene fitted to the stage as the layout changes (dock, lanes,
  // window size, presentation) until the user pans or zooms it.
  let autoFit = true;
  const fit = () =>
    guard(() => {
      viewer.fit(1.5);
      viewer.render();
    });
  let fitQueued = false;
  new ResizeObserver(() => {
    if (!autoFit || !hasDoc() || fitQueued) return;
    fitQueued = true;
    // Two frames: the viewer resizes the surface first.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      fitQueued = false;
      if (autoFit) fit();
    }));
  }).observe(canvas);

  // The `stopped` guard keeps calls from reaching wasm after a panic; once
  // the module traps, every call throws "recursive use of an object".
  let stopped = false;
  const guard = (f: () => void) => {
    if (stopped) return;
    try {
      f();
    } catch {
      stopped = true;
    }
  };
  // The viewer pans, zooms and selects on its own; the player shows the
  // world point under the pointer and stops fitting once the user moves the view.
  canvas.addEventListener("pointermove", (e) =>
    guard(() => {
      const r = canvas.getBoundingClientRect();
      const x = (e.clientX - r.left) * (canvas.width / r.width);
      const y = (e.clientY - r.top) * (canvas.height / r.height);
      const unit = state.meta().lengthUnit;
      const [wx, wy] = viewer.screenToWorld(x, y);
      ctxCoords.textContent = unit ? `x ${wx.toFixed(2)}  y ${wy.toFixed(2)} ${unit}` : "";
    }),
  );
  canvas.addEventListener("pointerleave", () => {
    ctxCoords.textContent = "";
    canvas.style.cursor = "";
  });
  viewer.on("viewChange", () => {
    autoFit = false;
  });
  viewer.on("entityClick", (entity: Atom | Trap | Shape) => {
    if (entity.kind === "shape") return; // shapes are decoration
    state.selectEntity(entity);
    // On narrow windows the dock is a drawer over the scene; let the user open it.
    if (!dockOpen && window.innerWidth >= 900) setDock(true);
    inspector.showTab("inspector");
  });
  viewer.on("backgroundClick", () => state.selectedEntity && state.selectEntity(null));
  viewer.on("entityHover", (entity: Atom | Trap | Shape) => {
    canvas.style.cursor = entity.kind === "shape" ? "" : "pointer";
  });
  viewer.on("hoverClear", () => {
    canvas.style.cursor = "";
  });

  state.applyUiTheme(THEMES[0]!.ui);

  viewer.on("frame", () => {
    state.onFrame();
    transport.refresh();
    gantt.refresh();
    inspector.tick();
  });
  // A wasm panic inside the viewer's frame loop would otherwise freeze
  // playback silently; stop and say so instead.
  window.addEventListener("error", (e) => {
    if (stopped || !(e.error instanceof WebAssembly.RuntimeError)) return;
    stopped = true;
    toasts.push(`Rendering stopped. ${String(e.error)} Reload the page to continue.`, "error");
  });
  state.notify();

  // A debug hook for devtools; not a public API.
  (window as unknown as { atomdance?: unknown }).atomdance = { state, scene, viewer };
}

function derivedName(source: string, ext: string): string {
  let stem = source || "scene";
  for (const e of [".adm.json", ".adm", ".json"]) {
    if (stem.endsWith(e)) {
      stem = stem.slice(0, -e.length);
      break;
    }
  }
  return `${stem}.${ext}`;
}

void main();
