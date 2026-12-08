// Copyright (c) 2026 QPerfect SAS
// SPDX-License-Identifier: Apache-2.0

import type { Atom, Document, Gantt, GanttOp, Scene, Theme, ThemeName, Trap, Viewer } from "@qperfect/atomdance";
import { accentRgb } from "./util/color";

/** Index into `THEMES`. */
export type ThemeId = 0 | 1 | 2 | 3 | 4 | 5;

/** The bundled themes: wasm name, menu label, and the UI palette that suits it. */
export const THEMES: readonly { name: ThemeName; label: string; ui: "dark" | "light" }[] = [
  { name: "dark", label: "Dark", ui: "dark" },
  { name: "light", label: "Light", ui: "light" },
  { name: "tight_dark", label: "Tight dark", ui: "dark" },
  { name: "tight_light", label: "Tight light", ui: "light" },
  { name: "ccd_fluorescence", label: "CCD dark", ui: "dark" },
  { name: "ccd_fluorescence_on_white", label: "CCD light", ui: "light" },
];

export const SPEED_PRESETS: readonly number[] = [0.25, 0.5, 1.0, 2.0, 4.0];

export type PlayerListener = () => void;

interface DocumentMeta {
  formatVersion?: number;
  title?: string;
  author?: string;
  lengthUnit?: string;
  createdAt?: string;
  appVersion?: string;
}

export class PlayerState {
  document: Document | null = null;
  speed = 1.0;
  loop = false;
  showTrajectories = false;
  /** The theme picked in the UI; null keeps each document's own theme. */
  /** The picked theme preset; `null` keeps the document's own theme. */
  themeId: ThemeId | null = null;
  private documentTheme: Theme | null = null;
  fileName = "";
  /** Cursor in world coordinates, set by canvas pointer events. */
  cursor: { x: number; y: number } | null = null;
  /** Instruction start times of the active timeline (every segment and event start). */
  keyframes: number[] = [];
  /** The loaded scene's Gantt chart (empty when it has none). */
  gantt: Gantt = { lanes: [] };
  /** The operation picked in the lanes or the inspector. */
  selectedOp: OpRef | null = null;
  /** The entity picked in the scene. */
  selectedEntity: EntityRef | null = null;
  /** Presentation mode: every piece of chrome hidden. */
  presenting = false;

  private listeners = new Set<PlayerListener>();

  constructor(
    public readonly scene: Scene,
    public readonly viewer: Viewer,
  ) {}

  on(fn: PlayerListener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  /** Tell the UI the state changed, and redraw the scene if paused. */
  notify() {
    if (!this.viewer.isPlaying) this.viewer.render();
    for (const fn of this.listeners) fn();
  }

  meta(): DocumentMeta {
    return this.document ?? {};
  }

  hasDocument(): boolean {
    return this.document !== null;
  }

  /** True when the loaded scene carries a Gantt chart. */
  hasGantt(): boolean {
    return this.gantt.lanes.length > 0;
  }

  /** The scene's time unit label, `"s"` when it sets none. */
  timeUnit(): string {
    return this.scene.timeUnit?.[0] || "s";
  }

  op(ref: OpRef | null): GanttOp | null {
    return ref ? (this.gantt.lanes[ref.lane]?.ops[ref.index] ?? null) : null;
  }

  // Selection

  selectOp(ref: OpRef | null) {
    this.selectedOp = ref;
    this.notify();
  }

  selectEntity(ref: EntityRef | null) {
    this.scene.clearSelection();
    if (ref) this.scene.select(ref);
    this.selectedEntity = ref;
    this.notify();
  }

  /**
   * Operation boundaries (starts and ends) plus instruction starts, sorted
   * and deduplicated: the stops of the previous / next step buttons.
   */
  stops(): number[] {
    const all = [0, this.scene.timelineDuration, ...this.keyframes];
    for (const lane of this.gantt.lanes) for (const o of lane.ops) all.push(o.start, o.end);
    all.sort((a, b) => a - b);
    return all.filter((t, i) => i === 0 || t - all[i - 1]! > 1e-9);
  }

  /** Seek to the previous (-1) or next (+1) stop. */
  step(dir: 1 | -1) {
    if (!this.scene.hasTimeline) return;
    if (this.viewer.isPlaying) this.viewer.pause();
    const t = this.scene.cursor;
    const stops = this.stops();
    const eps = 1e-6;
    const target =
      dir > 0
        ? stops.find((s) => s > t + eps)
        : [...stops].reverse().find((s) => s < t - eps);
    this.seekTo(target ?? (dir > 0 ? this.scene.timelineDuration : 0));
  }

  // Loading

  loadDocument(doc: Document, fileName: string) {
    console.info("[player] load:", fileName);
    this.document = doc;
    this.fileName = fileName;
    this.reload();
    this.gantt = this.scene.gantt;
    // fitToContent has tripped renderer assertions on degenerate scenes
    // in the past; isolate it so a panic here is tied to this step.
    console.info("[player] fit camera to content");
    this.viewer.fit(1.5);
    if (this.scene.hasTimeline) this.viewer.resume();
    this.notify();
  }

  /** Reload the document into the scene and play from the start. */
  restartFromInitial() {
    if (!this.document) return;
    this.reload();
    this.scene.seek(0);
    if (this.scene.hasTimeline) this.viewer.resume();
    this.notify();
  }

  /**
   * Put the document back into the scene. Loading replaces the scene's theme
   * and clears its selection, so the picked theme is applied again and the
   * player's selection cleared to match.
   */
  private reload() {
    // The wasm scene is shared across loads, so a panic in any of the
    // steps below is unrecoverable for this session.  We log a clear
    // breadcrumb at each boundary so the actual panic message (printed
    // to console.error by console_error_panic_hook) can be tied to a
    // step in the load.
    console.info("[player] load document into scene");
    this.document!.loadInto(this.scene);
    this.documentTheme = this.scene.theme;
    if (this.themeId !== null) this.scene.setTheme(THEMES[this.themeId]!.name);
    this.selectedOp = null;
    this.selectedEntity = null;
    console.info("[player] apply trajectories");
    this.applyTrajectories();
    this.keyframes = Array.from(this.scene.instructionStarts);
    this.viewer.setSpeed(this.speed);
  }

  // Transport

  togglePlay() {
    if (!this.scene.hasTimeline) return;
    if (this.viewer.isPlaying) {
      this.viewer.pause();
    } else {
      this.viewer.resume();
    }
    this.notify();
  }

  /** Seek by `dt` scene time units, clamped to the timeline. */
  seekDelta(dt: number) {
    if (!this.scene.hasTimeline) return;
    const total = this.scene.timelineDuration;
    const next = clamp(this.scene.cursor + dt, 0, total);
    this.scene.seek(next);
    this.notify();
  }

  seekTo(t: number) {
    if (!this.scene.hasTimeline) return;
    this.scene.seek(t);
    this.notify();
  }

  cycleSpeed(delta: 1 | -1) {
    const cur = SPEED_PRESETS.indexOf(this.speed);
    const idx = cur === -1 ? SPEED_PRESETS.indexOf(1.0) : cur;
    const next = clamp(idx + delta, 0, SPEED_PRESETS.length - 1);
    this.setSpeed(SPEED_PRESETS[next] ?? 1.0);
  }

  setSpeed(s: number) {
    this.speed = s;
    this.viewer.setSpeed(s);
    this.notify();
  }

  // Theming

  /** Pick a theme preset, or `null` to go back to the document's own theme. */
  setTheme(id: ThemeId | null) {
    this.themeId = id;
    if (id === null) {
      if (this.documentTheme) this.scene.setTheme(this.documentTheme);
      this.applyUiTheme(THEMES[0]!.ui);
    } else {
      this.scene.setTheme(THEMES[id]!.name);
      this.applyUiTheme(THEMES[id]!.ui);
    }
    this.notify();
  }

  /** Switch the UI palette; the selection ring follows its accent colour. */
  applyUiTheme(ui: "dark" | "light") {
    document.documentElement.dataset.uiTheme = ui;
    const a = accentRgb();
    if (a) this.scene.setSelectionStyle({ color: [a[0] / 255, a[1] / 255, a[2] / 255, 1], ringWidth: 0.08, expansion: 0.12 }); // widths in world units
  }

  // HUD (drawn by the renderer, saved with the document)

  hud(): HudParts {
    const h = this.scene.hud;
    return { clock: !!h.clock, progress: !!h.progress, minimap: !!h.minimap, gantt: !!h.gantt };
  }

  setHud(part: keyof HudParts, on: boolean) {
    if (part === "clock") this.scene.setHudClock(on, { corner: "topLeft" });
    else if (part === "progress") this.scene.setHudProgress(on, { top: false });
    else if (part === "gantt") this.scene.setHudGantt(on, { top: false });
    else this.scene.setHudMinimap(on, { corner: "bottomRight" });
    this.notify();
  }

  /**
   * Hide every HUD part if any is shown, else show them all. The Gantt strip
   * is left alone: the Gantt panel already shows the chart.
   */
  toggleHud() {
    const h = this.hud();
    const on = !(h.clock || h.progress || h.minimap);
    for (const part of ["clock", "progress", "minimap"] as const) this.setHud(part, on);
  }

  togglePresenting() {
    this.presenting = !this.presenting;
    this.notify();
  }

  toggleLoop() {
    this.loop = !this.loop;
    this.notify();
  }

  setTrajectories(on: boolean) {
    this.showTrajectories = on;
    try {
      window.localStorage.setItem("atomdance.trajectories", on ? "1" : "0");
    } catch {
      /* private mode */
    }
    this.applyTrajectories();
    this.notify();
  }

  /** Restore trajectory state after reloading the document. */
  private applyTrajectories() {
    this.scene.clearTrajectories();
    this.scene.enableTrajectories(this.showTrajectories);
  }

  /** Called after each frame drawn while playing; handles loop-on-finish. */
  onFrame() {
    if (!this.loop) return;
    if (!this.scene.hasTimeline) return;
    const t = this.scene.cursor;
    const total = this.scene.timelineDuration;
    if (total > 0 && t >= total - 1e-3 && !this.viewer.isPlaying) {
      this.scene.seek(0);
      this.viewer.resume();
    }
  }
}

export interface OpRef {
  lane: number;
  index: number;
}

/** A selectable entity. */
export type EntityRef = Atom | Trap;

export interface HudParts {
  clock: boolean;
  progress: boolean;
  minimap: boolean;
  gantt: boolean;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}
