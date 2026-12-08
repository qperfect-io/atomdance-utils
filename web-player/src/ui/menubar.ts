// Copyright (c) 2026 QPerfect SAS
// SPDX-License-Identifier: Apache-2.0

// The application menubar. Menus are lists of command ids, so every entry
// shows its live state (enabled, checked) and its shortcut.
//
// Keyboard: Enter / Space / ↓ opens a menu, ↑ ↓ move between items, ← →
// move between menus, Esc closes and returns focus. While a menu is open,
// hovering another menu title opens that one instead.

import { type Commands, isEnabled, primaryKey } from "../commands";
import { ICONS } from "./icons";

export type MenuEntry = string | "-" | { heading: string };

export interface MenuSpec {
  label: string;
  entries: MenuEntry[];
}

export interface MenuBarRefs {
  el: HTMLElement;
  close: () => void;
}

export function mountMenuBar(
  host: HTMLElement,
  commands: Commands,
  menus: MenuSpec[],
  onToggleDock: () => void,
): MenuBarRefs {
  host.innerHTML = `
    <div class="brand">
      <img class="brand-mark" src="./favicon.svg" alt="" width="22" height="22" />
      <span class="brand-name">AtomDance Player</span>
    </div>
    <nav class="menus" role="menubar" aria-label="Main menu"></nav>
    <div class="menubar-end">
      <button class="icon-button dock-toggle" type="button" aria-label="Show inspector">${ICONS.panel}</button>
    </div>
  `;
  const nav = host.querySelector<HTMLElement>(".menus")!;
  host.querySelector<HTMLButtonElement>(".dock-toggle")!.addEventListener("click", onToggleDock);

  const titles = menus.map((m, i) => {
    const wrap = document.createElement("div");
    wrap.className = "menu";
    const b = document.createElement("button");
    b.type = "button";
    b.className = "menu-title";
    b.textContent = m.label;
    b.setAttribute("role", "menuitem");
    b.setAttribute("aria-haspopup", "menu");
    b.setAttribute("aria-expanded", "false");
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      openIndex === i ? close() : open(i, false);
    });
    b.addEventListener("pointerenter", () => {
      if (openIndex !== null && openIndex !== i) open(i, false);
    });
    b.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        e.stopPropagation();
        open(i, true);
      } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        e.stopPropagation();
        titles[(i + (e.key === "ArrowRight" ? 1 : titles.length - 1)) % titles.length]!.focus();
      }
    });
    wrap.appendChild(b);
    nav.appendChild(wrap);
    return b;
  });

  let openIndex: number | null = null;
  let popup: HTMLElement | null = null;

  const items = () =>
    popup ? Array.from(popup.querySelectorAll<HTMLButtonElement>(".menu-item:not(:disabled)")) : [];

  function open(i: number, focusFirst: boolean) {
    close(false);
    openIndex = i;
    const title = titles[i]!;
    title.setAttribute("aria-expanded", "true");
    popup = renderPopup(menus[i]!.entries);
    title.parentElement!.appendChild(popup);
    if (focusFirst) items()[0]?.focus();
  }

  function close(restoreFocus = false) {
    if (openIndex === null) return;
    const title = titles[openIndex]!;
    title.setAttribute("aria-expanded", "false");
    popup?.remove();
    popup = null;
    openIndex = null;
    if (restoreFocus) title.focus();
  }

  function renderPopup(entries: MenuEntry[]): HTMLElement {
    const el = document.createElement("div");
    el.className = "menu-popup";
    el.setAttribute("role", "menu");
    for (const entry of entries) {
      if (entry === "-") {
        const sep = document.createElement("div");
        sep.className = "menu-sep";
        sep.setAttribute("role", "separator");
        el.appendChild(sep);
        continue;
      }
      if (typeof entry === "object") {
        const h = document.createElement("div");
        h.className = "menu-heading";
        h.textContent = entry.heading;
        el.appendChild(h);
        continue;
      }
      const c = commands.get(entry);
      if (!c) continue;
      const checked = c.checked?.();
      const b = document.createElement("button");
      b.type = "button";
      b.className = "menu-item";
      b.setAttribute("role", checked === undefined ? "menuitem" : "menuitemcheckbox");
      if (checked !== undefined) b.setAttribute("aria-checked", String(checked));
      b.disabled = !isEnabled(c);
      b.innerHTML = `<span class="menu-check">${checked ? ICONS.check : ""}</span><span class="menu-label"></span><kbd class="menu-key"></kbd>`;
      b.querySelector(".menu-label")!.textContent = c.label;
      b.querySelector(".menu-key")!.textContent = primaryKey(c);
      b.addEventListener("click", (e) => {
        // Hand focus back to the menu title only for keyboard use (detail 0).
        close(e.detail === 0);
        c.run();
      });
      el.appendChild(b);
    }
    el.addEventListener("keydown", (e) => {
      const list = items();
      const at = list.indexOf(document.activeElement as HTMLButtonElement);
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const d = e.key === "ArrowDown" ? 1 : list.length - 1;
        list[(at + d) % list.length]?.focus();
      } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        const n = titles.length;
        open(((openIndex ?? 0) + (e.key === "ArrowRight" ? 1 : n - 1)) % n, true);
      } else if (e.key === "Escape" || e.key === "Tab") {
        e.preventDefault();
        close(true);
      }
      // Keep the player's global shortcuts from acting on menu navigation.
      e.stopPropagation();
    });
    return el;
  }

  document.addEventListener("pointerdown", (e) => {
    if (openIndex !== null && !nav.contains(e.target as Node)) close();
  });

  return { el: host, close: () => close() };
}
