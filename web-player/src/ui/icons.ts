// Copyright (c) 2026 QPerfect SAS
// SPDX-License-Identifier: Apache-2.0

// One icon set: 16px grid, 1.5px round strokes, currentColor. Filled glyphs
// (play, pause) are the only exception, matching media-player convention.

const stroke = (d: string) =>
  `<svg class="icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const fill = (d: string) =>
  `<svg class="icon" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">${d}</svg>`;

export const ICONS = {
  play: fill('<path d="M5 3.2v9.6a.6.6 0 0 0 .9.5l7.6-4.8a.6.6 0 0 0 0-1L5.9 2.7a.6.6 0 0 0-.9.5z"/>'),
  pause: fill('<rect x="4" y="3" width="3" height="10" rx=".6"/><rect x="9" y="3" width="3" height="10" rx=".6"/>'),
  prev: stroke('<path d="M4 3.5v9M12 3.5 6.5 8l5.5 4.5z"/>'),
  next: stroke('<path d="M12 3.5v9M4 3.5 9.5 8 4 12.5z"/>'),
  loop: stroke('<path d="M3 7V6a2 2 0 0 1 2-2h7.5M10.5 2 12.5 4l-2 2M13 9v1a2 2 0 0 1-2 2H3.5M5.5 14l-2-2 2-2"/>'),
  check: stroke('<path d="m3.5 8.5 3 3 6-7"/>'),
  close: stroke('<path d="m4 4 8 8M12 4l-8 8"/>'),
  open: stroke('<path d="M2.5 4.5v7a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1V6.5a1 1 0 0 0-1-1H8L6.5 3.5h-3a1 1 0 0 0-1 1z"/>'),
  panel: stroke('<rect x="2" y="3" width="12" height="10" rx="1.5"/><path d="M10 3v10"/>'),
  info: stroke('<circle cx="8" cy="8" r="6"/><path d="M8 7.5v3.5M8 5h.01"/>'),
  warn: stroke('<path d="M8 2.5 14 13H2z"/><path d="M8 6.5v3M8 11.2h.01"/>'),
  error: stroke('<circle cx="8" cy="8" r="6"/><path d="m6 6 4 4M10 6l-4 4"/>'),
  ok: stroke('<circle cx="8" cy="8" r="6"/><path d="m5.5 8.2 1.8 1.8 3.2-3.6"/>'),
} as const;
