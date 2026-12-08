// Copyright (c) 2026 QPerfect SAS
// SPDX-License-Identifier: Apache-2.0

// The transport row: play, step between operation boundaries, the current
// time, a scrub bar with timeline markers, speed presets and loop.

import type { Commands } from "../commands";
import { primaryKey } from "../commands";
import type { PlayerState } from "../player";
import { SPEED_PRESETS } from "../player";
import { decimalsFor, fmtTime } from "../util/format";
import { ICONS } from "./icons";

export interface TransportRefs {
  refresh: () => void;
}

export function mountTransport(
  parent: HTMLElement,
  state: PlayerState,
  commands: Commands,
): TransportRefs {
  const el = document.createElement("div");
  el.className = "transport";
  el.innerHTML = `
    <div class="transport-buttons">
      <button class="icon-button" type="button" data-cmd="playback.prev">${ICONS.prev}</button>
      <button class="play-button" type="button" data-cmd="playback.toggle">${ICONS.play}</button>
      <button class="icon-button" type="button" data-cmd="playback.next">${ICONS.next}</button>
    </div>
    <div class="time-readout"><span class="time-now">0.00</span><span class="time-sep">/</span><span class="time-total">0.00 s</span></div>
    <div class="scrub" tabindex="0" role="slider" aria-label="Playback position">
      <div class="scrub-track"><div class="scrub-fill"></div></div>
      <div class="scrub-marks"></div>
      <div class="scrub-thumb"></div>
    </div>
    <div class="speed" role="radiogroup" aria-label="Playback speed"></div>
    <button class="icon-button toggle" type="button" data-cmd="playback.loop">${ICONS.loop}</button>
  `;
  parent.appendChild(el);

  const play = el.querySelector<HTMLButtonElement>(".play-button")!;
  const loop = el.querySelector<HTMLButtonElement>('[data-cmd="playback.loop"]')!;
  const now = el.querySelector<HTMLElement>(".time-now")!;
  const totalEl = el.querySelector<HTMLElement>(".time-total")!;
  const scrub = el.querySelector<HTMLElement>(".scrub")!;
  const fill = el.querySelector<HTMLElement>(".scrub-fill")!;
  const thumb = el.querySelector<HTMLElement>(".scrub-thumb")!;
  const marks = el.querySelector<HTMLElement>(".scrub-marks")!;
  const speed = el.querySelector<HTMLElement>(".speed")!;

  // Buttons run their command and carry its shortcut in the tooltip.
  for (const b of el.querySelectorAll<HTMLButtonElement>("[data-cmd]")) {
    const c = commands.get(b.dataset.cmd!)!;
    const key = primaryKey(c);
    b.title = key ? `${c.label} (${key})` : c.label;
    b.setAttribute("aria-label", c.label);
    b.addEventListener("click", () => c.run());
  }

  for (const s of SPEED_PRESETS) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = `${s}×`;
    b.setAttribute("role", "radio");
    b.addEventListener("click", () => state.setSpeed(s));
    speed.appendChild(b);
  }

  // Pointer scrubbing pauses playback, like every media tool.
  let dragging = false;
  const seekAt = (e: PointerEvent) => {
    const r = scrub.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    state.seekTo(f * state.scene.timelineDuration);
  };
  scrub.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    dragging = true;
    if (state.viewer.isPlaying) state.togglePlay();
    scrub.setPointerCapture(e.pointerId);
    scrub.classList.add("dragging");
    seekAt(e);
  });
  scrub.addEventListener("pointermove", (e) => dragging && seekAt(e));
  const end = (e: PointerEvent) => {
    dragging = false;
    scrub.classList.remove("dragging");
    if (scrub.hasPointerCapture(e.pointerId)) scrub.releasePointerCapture(e.pointerId);
  };
  scrub.addEventListener("pointerup", end);
  scrub.addEventListener("pointercancel", end);
  scrub.addEventListener("keydown", (e) => {
    const total = state.scene.timelineDuration;
    if (e.key === "Home") state.seekTo(0);
    else if (e.key === "End") state.seekTo(total);
    else if (e.key === "PageUp" || e.key === "PageDown")
      state.seekDelta((e.key === "PageUp" ? -1 : 1) * total * 0.1);
    else return;
    e.preventDefault();
    e.stopPropagation();
  });

  let lastMarks: number[] | null = null;
  const refresh = () => {
    if (!state.hasDocument()) return;
    const total = state.scene.timelineDuration;
    const t = state.scene.cursor;
    const unit = state.timeUnit();
    const d = decimalsFor(total);
    const pct = total > 0 ? (t / total) * 100 : 0;

    fill.style.width = `${pct}%`;
    thumb.style.left = `${pct}%`;
    now.textContent = t.toFixed(d);
    totalEl.textContent = fmtTime(total, unit, d);
    scrub.setAttribute("aria-valuemin", "0");
    scrub.setAttribute("aria-valuemax", String(total));
    scrub.setAttribute("aria-valuenow", String(t));
    scrub.setAttribute("aria-valuetext", fmtTime(t, unit, d));

    const playing = state.viewer.isPlaying;
    if (play.dataset.playing !== String(playing)) {
      play.dataset.playing = String(playing);
      play.innerHTML = playing ? ICONS.pause : ICONS.play;
      play.setAttribute("aria-label", playing ? "Pause" : "Play");
    }
    loop.setAttribute("aria-pressed", String(state.loop));

    for (const b of speed.querySelectorAll<HTMLButtonElement>("button")) {
      const on = b.textContent === `${state.speed}×`;
      b.classList.toggle("active", on);
      b.setAttribute("aria-checked", String(on));
    }

    if (state.keyframes !== lastMarks) {
      lastMarks = state.keyframes;
      marks.innerHTML = "";
      if (total > 0)
        for (const k of state.keyframes) {
          const m = document.createElement("i");
          m.style.left = `${(k / total) * 100}%`;
          marks.appendChild(m);
        }
    }
  };

  return { refresh };
}
