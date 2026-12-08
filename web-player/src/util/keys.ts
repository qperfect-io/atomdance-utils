// Copyright (c) 2026 QPerfect SAS
// SPDX-License-Identifier: Apache-2.0

/**
 * Window-level keyboard shortcuts that ignore events whose target is a
 * focused input/textarea/contenteditable.  Without this guard, browsers'
 * default Space / arrow-key behaviour fights the player (Space scrolls,
 * arrows move slider thumbs, etc).
 */
export type KeyHandler = (e: KeyboardEvent) => boolean | void;

export function bindKeys(handlers: Record<string, KeyHandler>): () => void {
  const onKey = (e: KeyboardEvent) => {
    const t = e.target as Element | null;
    if (
      t instanceof HTMLInputElement ||
      t instanceof HTMLTextAreaElement ||
      t instanceof HTMLSelectElement ||
      (t as HTMLElement | null)?.isContentEditable
    ) {
      return;
    }
    // A focused button already acts on Space / Enter; acting again here would undo it.
    if (t instanceof HTMLButtonElement && (e.key === " " || e.key === "Enter")) return;
    const key = describe(e);
    // A shifted symbol (`?`, `]`) already says Shift; match it without the prefix too.
    const h = handlers[key] ?? (e.shiftKey && e.key.length === 1 ? handlers[key.replace("Shift+", "")] : undefined);
    if (h) {
      const consumed = h(e);
      if (consumed !== false) {
        e.preventDefault();
      }
    }
  };
  window.addEventListener("keydown", onKey);
  return () => window.removeEventListener("keydown", onKey);
}

function describe(e: KeyboardEvent): string {
  const parts: string[] = [];
  if (e.ctrlKey) parts.push("Ctrl");
  if (e.metaKey) parts.push("Meta");
  if (e.altKey) parts.push("Alt");
  if (e.shiftKey) parts.push("Shift");
  parts.push(e.key);
  return parts.join("+");
}
