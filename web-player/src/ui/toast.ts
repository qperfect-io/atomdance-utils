// Copyright (c) 2026 QPerfect SAS
// SPDX-License-Identifier: Apache-2.0

import { ICONS } from "./icons";

export type ToastKind = "info" | "ok" | "warn" | "error";

export interface ToastRefs {
  push: (msg: string, kind?: ToastKind, sticky?: boolean) => void;
}

const ICON: Record<ToastKind, string> = {
  info: ICONS.info,
  ok: ICONS.ok,
  warn: ICONS.warn,
  error: ICONS.error,
};

export function mountToasts(parent: HTMLElement): ToastRefs {
  const host = document.createElement("div");
  host.className = "toasts";
  host.setAttribute("role", "status");
  host.setAttribute("aria-live", "polite");
  parent.appendChild(host);

  const push = (msg: string, kind: ToastKind = "info", sticky = false) => {
    const el = document.createElement("div");
    el.className = `toast ${kind}`;
    el.innerHTML = ICON[kind];
    const text = document.createElement("span");
    text.textContent = msg;
    el.appendChild(text);
    if (sticky || kind === "error") {
      const btn = document.createElement("button");
      btn.className = "icon-button";
      btn.type = "button";
      btn.setAttribute("aria-label", "Dismiss");
      btn.innerHTML = ICONS.close;
      btn.addEventListener("click", () => el.remove());
      el.appendChild(btn);
    } else {
      setTimeout(() => el.remove(), 3500);
    }
    host.appendChild(el);
  };
  return { push };
}
