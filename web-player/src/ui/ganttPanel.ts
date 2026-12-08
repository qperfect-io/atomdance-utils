// Copyright (c) 2026 QPerfect SAS
// SPDX-License-Identifier: Apache-2.0

// The scene's Gantt chart as the lower half of the timeline dock: a time
// ruler, one row per lane, and the playhead across both.
//
// Click or drag to seek; clicking a bar also selects it, and the inspector
// shows its details. Bars running at the playhead are filled. Ctrl+wheel
// zooms the time axis around the pointer, Shift+wheel (or a horizontal
// wheel) pans it, and the wheel scrolls through lanes. A double-click fits
// the whole program again. While zoomed in, playback keeps the playhead in
// view. Drag the top edge to resize.

import type { Gantt } from "@qperfect/atomdance";
import type { OpRef, PlayerState } from "../player";
import { contrast, laneColor, rgbaCss, shade, withAlpha } from "../util/color";

const RULER_H = 24;
const ROW_H = 22;
const MIN_ROWS = 2;
const STORE_KEY = "atomdance.lanesHeight";

export interface GanttPanelRefs {
  /** Redraw; cheap enough to call every frame. */
  refresh: () => void;
  toggle: () => void;
  isVisible: () => boolean;
}

export function mountGanttPanel(
  parent: HTMLElement,
  state: PlayerState,
): GanttPanelRefs {
  const el = document.createElement("div");
  el.className = "lanes";
  el.innerHTML = `
    <div class="lanes-resize" role="separator" aria-orientation="horizontal" aria-label="Resize lanes"></div>
    <canvas class="lanes-ruler"></canvas>
    <div class="lanes-rows"><canvas></canvas></div>
    <div class="tooltip" hidden></div>
  `;
  parent.appendChild(el);

  const handle = el.querySelector<HTMLElement>(".lanes-resize")!;
  const rulerCv = el.querySelector<HTMLCanvasElement>(".lanes-ruler")!;
  const rowsBox = el.querySelector<HTMLElement>(".lanes-rows")!;
  const rowsCv = rowsBox.querySelector<HTMLCanvasElement>("canvas")!;
  const tip = el.querySelector<HTMLElement>(".tooltip")!;

  let visible = true;
  let gantt: Gantt = { lanes: [] };
  let laneColors: string[] = [];
  let laneTheme = state.themeId;
  // null fits the whole program; otherwise the visible [start, span].
  let range: [number, number] | null = null;
  let pointer: { x: number; y: number } | null = null;
  let hovered: OpRef | null = null;
  let rowsShown = loadRows();
  // Lane names get less room on narrow screens.
  let GUTTER_W = 148;

  const total = () => Math.max(ganttEnd(gantt), state.scene.timelineDuration, 1e-6);
  const view = (): [number, number] => range ?? [0, total()];
  const plotW = () => Math.max(1, rowsBox.clientWidth - GUTTER_W - 8);
  const toX = (t: number) => {
    const [s, w] = view();
    return GUTTER_W + ((t - s) / w) * plotW();
  };
  const toT = (x: number) => {
    const [s, w] = view();
    return s + ((x - GUTTER_W) / plotW()) * w;
  };

  const sync = () => {
    if (state.gantt === gantt && state.themeId === laneTheme) return;
    if (state.gantt !== gantt) range = null;
    gantt = state.gantt;
    laneTheme = state.themeId;
    // Lane colours come from the scene theme and keep away from the UI accent.
    laneColors = gantt.lanes.map((_, i) => laneColor(state.scene.ganttLaneColor(i)));
  };

  // Seeking and selection
  let dragging = false;
  const seekAt = (e: PointerEvent, box: HTMLElement) => {
    const x = e.clientX - box.getBoundingClientRect().left;
    if (x < GUTTER_W) return;
    state.seekTo(clamp(toT(x), 0, total()));
  };
  for (const box of [rulerCv, rowsBox]) {
    box.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      const x = e.clientX - box.getBoundingClientRect().left;
      if (box === rowsBox && x >= GUTTER_W) {
        // A touch tap has no pointermove before it, so hit-test here.
        const r = rowsCv.getBoundingClientRect();
        pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
        refresh();
        state.selectOp(hovered);
      }
      dragging = true;
      if (state.viewer.isPlaying) state.togglePlay();
      box.setPointerCapture(e.pointerId);
      seekAt(e, box);
    });
    box.addEventListener("pointermove", (e) => dragging && seekAt(e, box));
    const release = (e: PointerEvent) => {
      dragging = false;
      if (box.hasPointerCapture(e.pointerId)) box.releasePointerCapture(e.pointerId);
      refresh();
    };
    box.addEventListener("pointerup", release);
    box.addEventListener("pointercancel", release);
    box.addEventListener("dblclick", () => {
      range = null;
      refresh();
    });
  }
  rowsBox.addEventListener("pointermove", (e) => {
    const r = rowsCv.getBoundingClientRect();
    pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
    refresh();
  });
  rowsBox.addEventListener("pointerleave", () => {
    pointer = null;
    hovered = null;
    refresh();
  });
  new ResizeObserver(() => refresh()).observe(el);

  // Zoom and pan
  el.addEventListener(
    "wheel",
    (e) => {
      const x = e.clientX - el.getBoundingClientRect().left;
      if (x < GUTTER_W) return;
      const horizontal = e.shiftKey ? e.deltaY : e.deltaX;
      if (!e.ctrlKey && horizontal === 0) return; // plain wheel scrolls lanes
      e.preventDefault();
      const [s0, w0] = view();
      let s = s0;
      let w = w0;
      if (e.ctrlKey) {
        const anchor = toT(x);
        w = clamp(w0 * Math.exp(e.deltaY * 0.002), total() * 1e-4, total());
        s = anchor - ((anchor - s0) * w) / w0;
      } else {
        s += (horizontal / plotW()) * w;
      }
      range = w >= total() ? null : [clamp(s, 0, total() - w), w];
      refresh();
    },
    { passive: false },
  );

  // Resize from the top edge, in whole rows.
  handle.addEventListener("pointerdown", (e) => {
    const y0 = e.clientY;
    const rows0 = rowsShown;
    handle.setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent) => {
      rowsShown = clamp(Math.round(rows0 + (y0 - ev.clientY) / ROW_H), MIN_ROWS, maxRows());
      refresh();
    };
    const up = () => {
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", up);
      handle.removeEventListener("pointercancel", up);
      saveRows(rowsShown);
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", up);
    handle.addEventListener("pointercancel", up);
  });

  const maxRows = () =>
    Math.max(MIN_ROWS, Math.floor((window.innerHeight * 0.5 - RULER_H) / ROW_H));

  // Drawing
  const refresh = () => {
    sync();
    GUTTER_W = el.clientWidth < 600 ? 116 : 148;
    el.hidden = !visible || gantt.lanes.length === 0;
    if (el.hidden) return;

    const t = state.scene.cursor;
    if (range && state.viewer.isPlaying && (t < range[0] || t > range[0] + range[1])) {
      range = [Math.max(0, t - 0.25 * range[1]), range[1]];
    }

    const style = getComputedStyle(el);
    const tok = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback;
    const ink = tok("--text", "#e7e7ea");
    const ink2 = tok("--text-2", "#a6a7b0");
    const ink3 = tok("--text-3", "#85878f");
    const rule = tok("--border", "#2a2b31");
    const alt = tok("--row-alt", "rgba(255,255,255,0.02)");
    const accent = tok("--accent", "#4b8bff");
    const font = `12px ${tok("--font-ui", "system-ui")}`;
    const light = document.documentElement.dataset.uiTheme === "light";
    const unit = state.timeUnit();

    const rows = Math.min(gantt.lanes.length, rowsShown);
    rowsBox.style.height = `${rows * ROW_H}px`;
    const width = rowsBox.clientWidth;
    const [start, span] = view();
    const x1 = GUTTER_W + plotW();
    const xc = toX(t);
    const cursorShown = xc >= GUTTER_W && xc <= x1;

    // Ruler
    const rc = setup(rulerCv, width, RULER_H);
    rc.font = font;
    rc.textBaseline = "middle";
    rc.fillStyle = ink3;
    rc.fillText(unit, 12, RULER_H / 2);
    const step = niceStep(span / Math.max(1, plotW() / 90));
    const decimals = Math.max(0, -Math.floor(Math.log10(step) + 1e-6));
    // The playhead flag's extent, so tick labels under it are skipped.
    const flag = t.toFixed(Math.max(decimals, 2));
    const flagW = rc.measureText(flag).width + 10;
    const flagX = clamp(xc - flagW / 2, GUTTER_W, x1 - flagW);
    rc.strokeStyle = rule;
    rc.fillStyle = ink2;
    for (let tick = Math.ceil(start / step) * step; tick <= start + span + 1e-9; tick += step) {
      const x = Math.round(toX(tick)) + 0.5;
      rc.beginPath();
      rc.moveTo(x, RULER_H - 6);
      rc.lineTo(x, RULER_H);
      rc.stroke();
      const label = tick.toFixed(decimals);
      const lx = x + 4;
      const lw = rc.measureText(label).width;
      if (cursorShown && lx < flagX + flagW + 4 && lx + lw > flagX - 4) continue;
      rc.fillText(label, lx, RULER_H / 2 - 1);
    }
    rc.fillStyle = rule;
    rc.fillRect(0, RULER_H - 1, width, 1);
    if (cursorShown) {
      // A time flag on the playhead, kept inside the plot.
      rc.fillStyle = accent;
      roundRect(rc, flagX, 3, flagW, RULER_H - 9, 3);
      rc.fill();
      rc.beginPath();
      rc.moveTo(xc - 4, RULER_H - 6);
      rc.lineTo(xc + 4, RULER_H - 6);
      rc.lineTo(xc, RULER_H);
      rc.closePath();
      rc.fill();
      rc.fillStyle = "#fff";
      rc.fillText(flag, flagX + 5, 3 + (RULER_H - 9) / 2);
    }

    // Lanes
    const height = gantt.lanes.length * ROW_H;
    const c = setup(rowsCv, width, height);
    c.font = font;
    c.textBaseline = "middle";
    const sel = state.selectedOp;
    hovered = null;
    gantt.lanes.forEach((lane, i) => {
      const y = i * ROW_H;
      if (i % 2 === 1) {
        c.fillStyle = alt;
        c.fillRect(0, y, width, ROW_H);
      }
      c.save();
      c.beginPath();
      c.rect(0, y, GUTTER_W - 8, ROW_H);
      c.clip();
      c.fillStyle = laneColors[i]!;
      roundRect(c, 12, y + ROW_H / 2 - 4, 8, 8, 2);
      c.fill();
      c.fillStyle = sel?.lane === i ? ink : ink2;
      c.fillText(lane.name, 26, y + ROW_H / 2);
      c.restore();

      c.save();
      c.beginPath();
      c.rect(GUTTER_W, y, x1 - GUTTER_W, ROW_H);
      c.clip();
      lane.ops.forEach((op, j) => {
        let s = toX(op.start);
        let e = toX(op.end);
        // A 1 px gap keeps back-to-back operations apart; instant ones
        // still get a visible sliver.
        if (e - s > 4) {
          s += 0.5;
          e -= 0.5;
        } else {
          e = Math.max(e, s + 3);
        }
        if (e < GUTTER_W || s > x1) return;
        const top = y + 3;
        const h = ROW_H - 6;
        // Idle bars are a tint with a lane-colour edge; the ones running at
        // the playhead fill solid, so "now" reads at a glance.
        const colour = op.fill ? rgbaCss(op.fill) : laneColors[i]!;
        const running = op.start <= t && t < op.end;
        const selected = sel?.lane === i && sel.index === j;
        const fill = running ? colour : withAlpha(colour, light ? 0.18 : 0.24);
        c.fillStyle = fill;
        roundRect(c, s, top, e - s, h, 3);
        c.fill();
        c.strokeStyle = op.stroke ? rgbaCss(op.stroke) : colour;
        c.lineWidth = 1;
        roundRect(c, s + 0.5, top + 0.5, e - s - 1, h - 1, 3);
        c.stroke();
        // Outside the bar, so it reads on any lane colour.
        if (selected) {
          c.strokeStyle = accent;
          c.lineWidth = 2;
          roundRect(c, s - 2, top - 2, e - s + 4, h + 4, 4);
          c.stroke();
        }
        // Centre the title on the visible part, so it stays readable zoomed in.
        const vs = Math.max(s, GUTTER_W);
        const ve = Math.min(e, x1);
        const tw = c.measureText(op.title).width;
        if (tw + 8 <= ve - vs) {
          c.fillStyle = op.text ? rgbaCss(op.text) : running ? contrast(colour) : light ? shade(colour, 0.55) : ink;
          c.textAlign = "center";
          c.fillText(op.title, (vs + ve) / 2, y + ROW_H / 2);
          c.textAlign = "left";
        }
        if (pointer && pointer.x >= s && pointer.x <= e && pointer.y >= top && pointer.y <= top + h) {
          hovered = { lane: i, index: j };
        }
      });
      c.restore();
    });
    c.fillStyle = rule;
    c.fillRect(GUTTER_W - 1, 0, 1, height);
    if (cursorShown) {
      c.fillStyle = accent;
      c.fillRect(Math.round(xc) - 0.75, 0, 1.5, height);
    }
    rowsBox.style.cursor = hovered ? "pointer" : "";

    // Tooltip
    // `hovered` is assigned inside the forEach above, which TS cannot see.
    const hov = hovered as OpRef | null;
    const hit = state.op(hov);
    tip.hidden = !hit || dragging;
    if (hit && hov && pointer) {
      const d = Math.max(decimals, 2);
      tip.innerHTML = "";
      const title = document.createElement("strong");
      title.textContent = hit.title;
      const when = document.createElement("div");
      when.textContent =
        `${gantt.lanes[hov.lane]!.name} · ${hit.start.toFixed(d)}–${hit.end.toFixed(d)} ${unit}` +
        ` (${(hit.end - hit.start).toFixed(d)} ${unit})`;
      tip.append(title, when);
      if (hit.description) {
        const desc = document.createElement("div");
        desc.textContent = hit.description;
        tip.append(desc);
      }
      const box = rowsBox.getBoundingClientRect();
      const host = el.getBoundingClientRect();
      tip.style.left = `${Math.min(pointer.x + 12, host.width - tip.offsetWidth - 8)}px`;
      tip.style.bottom = `${host.bottom - (box.top + pointer.y - rowsBox.scrollTop) + 12}px`;
    }
  };

  return {
    refresh,
    toggle: () => {
      visible = !visible;
      refresh();
    },
    isVisible: () => visible,
  };
}

function loadRows(): number {
  try {
    const v = Number(window.localStorage.getItem(STORE_KEY));
    if (v >= MIN_ROWS) return v;
  } catch {
    /* storage blocked */
  }
  return 6;
}

function saveRows(rows: number) {
  try {
    window.localStorage.setItem(STORE_KEY, String(rows));
  } catch {
    /* storage blocked */
  }
}

function ganttEnd(g: Gantt): number {
  let end = 0;
  for (const lane of g.lanes) for (const op of lane.ops) end = Math.max(end, op.end);
  return end;
}

// Size a canvas for the device pixel ratio and return a context in CSS pixels.
function setup(cv: HTMLCanvasElement, w: number, h: number): CanvasRenderingContext2D {
  const dpr = window.devicePixelRatio || 1;
  cv.style.width = `${w}px`;
  cv.style.height = `${h}px`;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
  }
  const c = cv.getContext("2d")!;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, w, h);
  return c;
}

function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.roundRect(x, y, Math.max(0, w), Math.max(0, h), r);
}

// 1, 2 or 5 times a power of ten, at least `raw`.
function niceStep(raw: number): number {
  if (!(raw > 0) || !Number.isFinite(raw)) return 1;
  const p = 10 ** Math.floor(Math.log10(raw));
  const m = raw / p;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}
