// Copyright (c) 2026 QPerfect SAS
// SPDX-License-Identifier: Apache-2.0

// Colour helpers shared by the lanes and the inspector. CSS colours here are
// `rgba(r, g, b, a)` strings with 0..255 channels.

import type { GanttColor } from "@qperfect/atomdance";

// Colours come back from wasm as [r, g, b, a] in 0..1, never as a number.
export function rgbaCss(c: GanttColor): string {
  if (typeof c === "string") return c;
  const [r = 1, g = 1, b = 1, a = 1] = c as number[];
  return `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${a})`;
}

export function rgbOf(c: string): [number, number, number] {
  const m = c.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)/);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [128, 128, 128];
}

/** The current UI theme's `--accent` as 0..255 channels, or null if unset. */
export function accentRgb(): [number, number, number] | null {
  const hex = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim();
  const a = hex.match(/[0-9a-f]{2}/gi)?.map((h) => parseInt(h, 16));
  return a && a.length >= 3 ? [a[0]!, a[1]!, a[2]!] : null;
}

// Blue belongs to the playhead and selection; a lane colour close to the
// accent is swapped for teal so a running bar never reads as selected.
export function awayFromAccent(c: string): string {
  const a = accentRgb();
  if (!a) return c;
  const [r, g, b] = rgbOf(c);
  const d = Math.hypot(r - a[0], g - a[1], b - a[2]);
  return d < 90 ? "rgba(45, 190, 200, 1)" : c;
}

/** A lane's default colour, kept away from the accent. Explicit op fills use `rgbaCss` as is. */
export function laneColor(c: GanttColor): string {
  return awayFromAccent(rgbaCss(c));
}

export function withAlpha(c: string, a: number): string {
  const [r, g, b] = rgbOf(c);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

// The colour darkened towards black, for text on a light tint.
export function shade(c: string, k: number): string {
  const [r, g, b] = rgbOf(c);
  return `rgb(${Math.round(r * k)}, ${Math.round(g * k)}, ${Math.round(b * k)})`;
}

// Black or white, whichever reads on `fill`.
export function contrast(fill: string): string {
  if (!/rgba?\(/.test(fill)) return "#000";
  const [r, g, b] = rgbOf(fill).map((v) => v / 255) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.5 ? "#000" : "#fff";
}
