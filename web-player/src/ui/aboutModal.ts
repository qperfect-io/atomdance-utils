// Copyright (c) 2026 QPerfect SAS
// SPDX-License-Identifier: Apache-2.0

// The About and Keyboard shortcuts dialogs. Both are native <dialog>s, so
// focus trapping, Esc and the backdrop come from the browser.

import { type Command, type Commands, displayKeys } from "../commands";
import { ICONS } from "./icons";

export interface DialogRefs {
  open: () => void;
  close: () => void;
  isOpen: () => boolean;
}

function mountDialog(parent: HTMLElement, cls: string, title: string, body: string): { refs: DialogRefs; el: HTMLDialogElement } {
  const el = document.createElement("dialog");
  el.className = `dialog ${cls}`;
  const id = `dlg-${cls}`;
  el.setAttribute("aria-labelledby", id);
  el.innerHTML = `
    <header><h2 id="${id}"></h2><button class="icon-button" type="button" aria-label="Close">${ICONS.close}</button></header>
    <div class="dialog-body">${body}</div>
  `;
  el.querySelector("h2")!.textContent = title;
  parent.appendChild(el);
  el.querySelector("header button")!.addEventListener("click", () => el.close());
  el.addEventListener("click", (e) => {
    if (e.target === el) el.close(); // a click on the backdrop
  });
  // The player's shortcuts stay quiet while a dialog has focus.
  el.addEventListener("keydown", (e) => e.key !== "Escape" && e.stopPropagation());
  return {
    el,
    refs: { open: () => el.showModal(), close: () => el.close(), isOpen: () => el.open },
  };
}

export function mountAboutModal(parent: HTMLElement, version: string): DialogRefs {
  return mountDialog(
    parent,
    "about",
    "About",
    `
      <div class="about-head">
        <img class="dark-only" src="./mark.svg" alt="" width="56" height="56" />
        <img class="light-only" src="./favicon.svg" alt="" width="56" height="56" />
        <div>
          <div class="about-name">AtomDance Player</div>
          <div class="muted">Version ${version}</div>
        </div>
      </div>
      <p>Plays, inspects and exports AtomDance <code>.adm</code> scenes in the browser, with the same renderer as the AtomDance libraries.</p>
      <div class="about-by"><span class="muted">Developed by</span><a class="qperfect-logo" href="https://qperfect.io" target="_blank" rel="noopener" aria-label="QPerfect"></a></div>
      <p class="fine">© 2026 QPerfect. The QPerfect name and logo are trademarks of QPerfect.</p>
    `,
  ).refs;
}

export function mountShortcutsModal(parent: HTMLElement, commands: Commands): DialogRefs {
  const groups = new Map<string, Command[]>();
  for (const c of commands.values()) {
    if (!c.keys?.length) continue;
    groups.set(c.group, [...(groups.get(c.group) ?? []), c]);
  }
  const body = [...groups]
    .map(
      ([g, list]) => `
      <section><h3>${g}</h3><dl class="keys">${list
        .map((c) => `<dt>${escape(c.label)}</dt><dd>${displayKeys(c).map((k) => `<kbd>${escape(k)}</kbd>`).join("")}</dd>`)
        .join("")}</dl></section>`,
    )
    .join("");
  return mountDialog(parent, "shortcuts", "Keyboard shortcuts", body).refs;
}

function escape(s: string): string {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
}
