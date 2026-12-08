// Copyright (c) 2026 QPerfect SAS
// SPDX-License-Identifier: Apache-2.0

// Every user action is a command. The menus, the keyboard bindings and the
// shortcuts dialog all read this one list, so a key shown in a menu is always
// the key that works.

import { bindKeys } from "./util/keys";

export interface Command {
  id: string;
  label: string;
  /** Shortcuts dialog section. */
  group: "File" | "Playback" | "View" | "Help";
  /** Key combos as `bindKeys` names them (`"Shift+ArrowLeft"`, `"Ctrl+o"`). */
  keys?: string[];
  run: () => void;
  enabled?: () => boolean;
  checked?: () => boolean;
}

export type Commands = Map<string, Command>;

export function commandMap(list: Command[]): Commands {
  return new Map(list.map((c) => [c.id, c]));
}

export function isEnabled(c: Command): boolean {
  return c.enabled ? c.enabled() : true;
}

/** Bind every command's keys; a disabled command swallows nothing. */
export function bindCommandKeys(commands: Commands): () => void {
  const handlers: Record<string, () => boolean | void> = {};
  for (const c of commands.values()) {
    for (const k of c.keys ?? []) {
      handlers[k] = () => {
        if (!isEnabled(c)) return false;
        c.run();
      };
    }
  }
  return bindKeys(handlers);
}

const MAC = /Mac|iPhone|iPad/.test(navigator.platform);

const KEY_NAMES: Record<string, string> = {
  " ": "Space",
  ArrowLeft: "←",
  ArrowRight: "→",
  ArrowUp: "↑",
  ArrowDown: "↓",
  Escape: "Esc",
};

/** A key combo as people read it: `Shift+ArrowLeft` → `⇧←` / `Shift+←`. */
export function formatKey(combo: string): string {
  const parts = combo.split("+").filter((p, i, a) => p !== "" || i === a.length - 1);
  // `Shift+?` and similar: the shifted character already implies Shift.
  const key = parts.pop() || "+";
  const mods = parts.filter((m) => !(m === "Shift" && key.length === 1 && !/[a-z]/i.test(key)));
  const name = KEY_NAMES[key] ?? (key.length === 1 ? key.toUpperCase() : key);
  if (MAC) {
    const sym: Record<string, string> = { Ctrl: "⌘", Meta: "⌘", Alt: "⌥", Shift: "⇧" };
    return mods.map((m) => sym[m] ?? m).join("") + name;
  }
  return [...mods, name].join("+");
}

/** A command's keys as this platform shows them: Meta only on macOS, no duplicates. */
export function displayKeys(c: Command): string[] {
  const keys = (c.keys ?? []).filter((k) => MAC || !k.startsWith("Meta+"));
  return [...new Set(keys.map(formatKey))];
}

/** The first key of a command, formatted, or "" when it has none. */
export function primaryKey(c: Command): string {
  const k = c.keys?.[0];
  return k ? formatKey(k) : "";
}
