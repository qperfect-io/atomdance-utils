// Copyright (c) 2026 QPerfect SAS
// SPDX-License-Identifier: Apache-2.0

// The right dock. "Inspector" answers what is happening at the playhead:
// the operations running now, the next one, and whatever is selected (an
// operation from the lanes, an entity from the scene). "Scene" holds the
// document's details and the display settings.

import type { GanttOp } from "@qperfect/atomdance";
import { THEMES, type EntityRef, type HudParts, type OpRef, type PlayerState, type ThemeId } from "../player";
import { decimalsFor, fmtTime, keyIndex } from "../util/format";
import { laneColor, rgbaCss } from "../util/color";

export interface InspectorRefs {
  /** Rebuild the static parts (after a load, a selection or a setting change). */
  refresh: () => void;
  /** Update the live parts; called every frame. */
  tick: () => void;
  showTab: (tab: "inspector" | "scene") => void;
}

const HUD_PARTS: { key: keyof HudParts; label: string }[] = [
  { key: "clock", label: "Clock" },
  { key: "progress", label: "Progress bar" },
  { key: "minimap", label: "Minimap" },
  { key: "gantt", label: "Gantt strip" },
];

const MAX_NOW = 8;

export function mountInspector(host: HTMLElement, state: PlayerState): InspectorRefs {
  host.innerHTML = `
    <div class="tabs" role="tablist">
      <button type="button" role="tab" id="tab-inspector" aria-controls="pane-inspector" data-tab="inspector">Inspector</button>
      <button type="button" role="tab" id="tab-scene" aria-controls="pane-scene" data-tab="scene">Scene</button>
    </div>
    <div class="pane" role="tabpanel" id="pane-inspector" aria-labelledby="tab-inspector">
      <section class="section" data-sec="selection"></section>
      <section class="section">
        <h3>Running now</h3>
        <ul class="op-list" data-slot="now"></ul>
      </section>
      <section class="section">
        <h3>Next</h3>
        <ul class="op-list" data-slot="next"></ul>
      </section>
    </div>
    <div class="pane" role="tabpanel" id="pane-scene" aria-labelledby="tab-scene" hidden>
      <section class="section">
        <h3>Document</h3>
        <dl class="props" data-slot="doc"></dl>
      </section>
      <section class="section">
        <h3>Display</h3>
        <label class="field-row"><span>Theme</span>
          <select data-slot="theme">${THEMES.map((t, i) => `<option value="${i}">${t.label}</option>`).join("")}</select>
        </label>
        <div class="check-list" data-slot="display"></div>
      </section>
      <section class="section">
        <h3>Overlays</h3>
        <div class="check-list" data-slot="hud"></div>
      </section>
    </div>
  `;

  const tabs = Array.from(host.querySelectorAll<HTMLButtonElement>("[role=tab]"));
  const panes = {
    inspector: host.querySelector<HTMLElement>("#pane-inspector")!,
    scene: host.querySelector<HTMLElement>("#pane-scene")!,
  };
  const selection = host.querySelector<HTMLElement>('[data-sec="selection"]')!;
  const nowList = host.querySelector<HTMLElement>('[data-slot="now"]')!;
  const nextList = host.querySelector<HTMLElement>('[data-slot="next"]')!;
  const docList = host.querySelector<HTMLElement>('[data-slot="doc"]')!;
  const themeSel = host.querySelector<HTMLSelectElement>('[data-slot="theme"]')!;
  const display = host.querySelector<HTMLElement>('[data-slot="display"]')!;
  const hud = host.querySelector<HTMLElement>('[data-slot="hud"]')!;

  const showTab = (name: "inspector" | "scene") => {
    for (const t of tabs) {
      const on = t.dataset.tab === name;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
    }
    panes.inspector.hidden = name !== "inspector";
    panes.scene.hidden = name !== "scene";
    tick();
  };
  for (const t of tabs) {
    t.addEventListener("click", () => showTab(t.dataset.tab as "inspector" | "scene"));
    t.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      e.stopPropagation();
      const other = tabs.find((x) => x !== t)!;
      other.focus();
      showTab(other.dataset.tab as "inspector" | "scene");
    });
  }
  showTab("inspector");

  themeSel.addEventListener("change", () => state.setTheme(Number(themeSel.value) as ThemeId));

  const checkbox = (parent: HTMLElement, label: string, on: boolean, set: (v: boolean) => void): HTMLInputElement => {
    const row = document.createElement("label");
    row.className = "check-row";
    const input = document.createElement("input");
    input.type = "checkbox";
    input.checked = on;
    input.addEventListener("change", () => set(input.checked));
    const span = document.createElement("span");
    span.textContent = label;
    row.append(input, span);
    parent.appendChild(row);
    return input;
  };

  // Rows that select an operation when clicked.
  const opRow = (ref: OpRef, op: GanttOp, detail: string) => {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.type = "button";
    b.className = "op-row";
    if (state.selectedOp?.lane === ref.lane && state.selectedOp.index === ref.index) b.classList.add("selected");
    const swatch = document.createElement("i");
    swatch.className = "swatch";
    swatch.style.background = op.fill ? rgbaCss(op.fill) : laneColor(state.scene.ganttLaneColor(ref.lane));
    const lane = document.createElement("span");
    lane.className = "op-lane";
    lane.textContent = state.gantt.lanes[ref.lane]!.name;
    const title = document.createElement("span");
    title.className = "op-title";
    title.textContent = op.title;
    const meta = document.createElement("span");
    meta.className = "op-meta";
    meta.textContent = detail;
    b.append(swatch, lane, title, meta);
    b.addEventListener("click", () => state.selectOp(ref));
    li.appendChild(b);
    return li;
  };

  const empty = (text: string) => {
    const li = document.createElement("li");
    li.className = "muted";
    li.textContent = text;
    return li;
  };

  let entityPos: HTMLElement | null = null;
  let lastNowKey = "";
  let lastGantt: unknown = null;
  // Built once and updated in place, so a toggle keeps keyboard focus.
  let checks: { input: HTMLInputElement; on: () => boolean }[] | null = null;

  const renderSelection = () => {
    selection.innerHTML = "";
    entityPos = null;
    const unit = state.timeUnit();
    const d = decimalsFor(state.scene.timelineDuration);
    const op = state.op(state.selectedOp);
    const ent = state.selectedEntity;
    if (!op && !ent) {
      selection.innerHTML = `<h3>Selection</h3><p class="muted">Click an entity in the scene or a bar in the lanes.</p>`;
      return;
    }
    if (op && state.selectedOp) {
      const h = document.createElement("h3");
      h.textContent = "Operation";
      const dl = document.createElement("dl");
      dl.className = "props";
      prop(dl, "Name", op.title, true);
      prop(dl, "Lane", state.gantt.lanes[state.selectedOp.lane]!.name);
      prop(dl, "Start", fmtTime(op.start, unit, d));
      prop(dl, "End", fmtTime(op.end, unit, d));
      prop(dl, "Duration", fmtTime(op.end - op.start, unit, d));
      if (op.description) prop(dl, "Details", op.description);
      const actions = document.createElement("div");
      actions.className = "actions";
      actions.append(
        button("Go to start", () => state.seekTo(op.start)),
        button("Go to end", () => state.seekTo(op.end)),
        button("Clear", () => state.selectOp(null), "quiet"),
      );
      selection.append(h, dl, actions);
    }
    if (ent) {
      const h = document.createElement("h3");
      h.textContent = "Entity";
      const dl = document.createElement("dl");
      dl.className = "props";
      const kind = ent.kind === "trap" ? "Trap" : "Atom";
      const label = entityLabel(state, ent);
      prop(dl, "Name", label ?? `${kind} ${keyIndex(ent.id)}`, true);
      prop(dl, "Kind", kind);
      entityPos = prop(dl, "Position", "");
      const actions = document.createElement("div");
      actions.className = "actions";
      actions.append(button("Clear", () => state.selectEntity(null), "quiet"));
      selection.append(h, dl, actions);
    }
  };

  const renderDoc = () => {
    const m = state.meta();
    const unit = state.timeUnit();
    const total = state.scene.timelineDuration;
    docList.innerHTML = "";
    prop(docList, "File", state.fileName);
    prop(docList, "Title", m.title);
    prop(docList, "Author", m.author);
    prop(docList, "Created", m.createdAt?.slice(0, 10));
    prop(docList, "Duration", fmtTime(total, unit, decimalsFor(total)));
    prop(docList, "Traps", String(state.scene.trapCount));
    prop(docList, "Atoms", String(state.scene.atomCount));
    prop(docList, "AODs", String(state.scene.aodCount));
    prop(docList, "Lanes", String(state.gantt.lanes.length));
    prop(docList, "Length unit", m.lengthUnit);
    prop(docList, "Saved by", m.appVersion ? `AtomDance ${m.appVersion}` : undefined);
    prop(docList, "Format", m.formatVersion === undefined ? undefined : `v${m.formatVersion}`);
  };

  const refresh = () => {
    if (!state.hasDocument()) return;
    renderSelection();
    renderDoc();
    themeSel.value = String(state.themeId ?? ""); // blank while the document's own theme shows
    if (!checks) {
      checks = [
        { input: checkbox(display, "Loop playback", state.loop, () => state.toggleLoop()), on: () => state.loop },
        { input: checkbox(display, "Trajectories", state.showTrajectories, (v) => state.setTrajectories(v)), on: () => state.showTrajectories },
        ...HUD_PARTS.map((p) => ({
          input: checkbox(hud, p.label, state.hud()[p.key], (v) => state.setHud(p.key, v)),
          on: () => state.hud()[p.key],
        })),
      ];
    }
    for (const c of checks) c.input.checked = c.on();
    if (state.gantt !== lastGantt) {
      lastGantt = state.gantt;
      lastNowKey = "";
    }
    tick();
  };

  // The now / next lists change only when an operation starts or ends, so
  // they rebuild on that, not every frame.
  function tick() {
    if (!state.hasDocument() || panes.inspector.hidden) return;
    const t = state.scene.cursor;
    const unit = state.timeUnit();
    const d = decimalsFor(state.scene.timelineDuration);

    if (entityPos && state.selectedEntity) {
      const lu = state.meta().lengthUnit ?? "";
      try {
        const [x, y] = state.scene.position(state.selectedEntity);
        entityPos.textContent = `${x.toFixed(2)}, ${y.toFixed(2)} ${lu}`.trim();
      } catch {
        entityPos.textContent = "—"; // not alive at this time
      }
    }

    const running: { ref: OpRef; op: GanttOp }[] = [];
    let next: { ref: OpRef; op: GanttOp } | null = null;
    state.gantt.lanes.forEach((lane, i) =>
      lane.ops.forEach((op, j) => {
        if (op.start <= t && t < op.end) running.push({ ref: { lane: i, index: j }, op });
        else if (op.start > t && (!next || op.start < next.op.start)) next = { ref: { lane: i, index: j }, op };
      }),
    );
    const n = next as { ref: OpRef; op: GanttOp } | null;
    const key = running.map((r) => `${r.ref.lane}.${r.ref.index}`).join() + "|" + (n ? `${n.ref.lane}.${n.ref.index}` : "") + "|" + JSON.stringify(state.selectedOp);
    if (key === lastNowKey) {
      // Same operations; only the countdowns move.
      nowList.querySelectorAll<HTMLElement>(".op-meta").forEach((m, i) => {
        const r = running[i];
        if (r) m.textContent = `${(r.op.end - t).toFixed(d)} ${unit} left`;
      });
      const nm = nextList.querySelector<HTMLElement>(".op-meta");
      if (nm && n) nm.textContent = `in ${(n.op.start - t).toFixed(d)} ${unit}`;
      return;
    }
    lastNowKey = key;

    nowList.innerHTML = "";
    if (!state.hasGantt()) nowList.appendChild(empty("This scene has no schedule chart."));
    else if (running.length === 0) nowList.appendChild(empty("Nothing is running."));
    for (const r of running.slice(0, MAX_NOW))
      nowList.appendChild(opRow(r.ref, r.op, `${(r.op.end - t).toFixed(d)} ${unit} left`));
    if (running.length > MAX_NOW) nowList.appendChild(empty(`and ${running.length - MAX_NOW} more`));

    nextList.innerHTML = "";
    if (n) nextList.appendChild(opRow(n.ref, n.op, `in ${(n.op.start - t).toFixed(d)} ${unit}`));
    else if (state.hasGantt()) nextList.appendChild(empty("Nothing after this."));
  }

  return { refresh, tick, showTab };
}

function prop(dl: HTMLElement, key: string, value: string | undefined, strong = false): HTMLElement {
  const dt = document.createElement("dt");
  dt.textContent = key;
  const dd = document.createElement("dd");
  dd.textContent = value === undefined || value === "" ? "—" : value;
  if (strong) dd.classList.add("strong");
  dl.append(dt, dd);
  return dd;
}

function button(label: string, onClick: () => void, variant = ""): HTMLButtonElement {
  const b = document.createElement("button");
  b.type = "button";
  b.className = `button ${variant}`.trim();
  b.textContent = label;
  b.addEventListener("click", onClick);
  return b;
}

function entityLabel(state: PlayerState, entity: EntityRef): string | null {
  try {
    return state.scene.style(entity).label?.text ?? null;
  } catch {
    return null;
  }
}
