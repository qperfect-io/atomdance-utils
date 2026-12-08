// Copyright (c) 2026 QPerfect SAS
// SPDX-License-Identifier: Apache-2.0

import { ICONS } from "./icons";

export interface EmptyStateRefs {
  setVisible: (v: boolean) => void;
}

/** The stage before a file is open: one drop target, one button. */
export function mountEmptyState(parent: HTMLElement, onPickFile: () => void, openKey: string): EmptyStateRefs {
  const el = document.createElement("div");
  el.className = "empty";
  el.innerHTML = `
    <div class="empty-drop">
      <img class="empty-mark dark-only" src="./mark.svg" alt="" width="72" height="72" />
      <img class="empty-mark light-only" src="./favicon.svg" alt="" width="72" height="72" />
      <h1>Open a scene</h1>
      <p>Drop an <code>.adm</code> or <code>.adm.json</code> file here, or pick one.</p>
      <button class="button primary" type="button">${ICONS.open}<span>Open file…</span><kbd></kbd></button>
      <p class="fine">Files are read in your browser and never uploaded.</p>
    </div>
  `;
  el.querySelector("kbd")!.textContent = openKey;
  parent.appendChild(el);
  el.querySelector("button")!.addEventListener("click", onPickFile);
  return {
    setVisible: (v) => {
      el.hidden = !v;
    },
  };
}
