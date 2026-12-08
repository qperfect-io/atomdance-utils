// Copyright (c) 2026 QPerfect SAS
// SPDX-License-Identifier: Apache-2.0

/** Decimals that resolve about 1/1000 of `span`, between 0 and 4. */
export function decimalsFor(span: number): number {
  if (!(span > 0) || !Number.isFinite(span)) return 2;
  return Math.min(4, Math.max(0, 3 - Math.floor(Math.log10(span))));
}

/** A time in scene units: `12.40 µs`. */
export function fmtTime(t: number, unit: string, decimals: number): string {
  const v = Number.isFinite(t) ? t : 0;
  return `${v.toFixed(decimals)} ${unit}`;
}

/** Slotmap keys cross the wasm boundary as `version << 32 | index`; people read the index. */
export function keyIndex(id: number): number {
  return id % 2 ** 32;
}
