// Copyright (c) 2026 QPerfect SAS
// SPDX-License-Identifier: Apache-2.0

/**
 * Encode a tightly-packed RGBA buffer (top-left origin, row-major) to a
 * PNG Blob via the browser's built-in encoder.  Avoids both the
 * `preserveDrawingBuffer` pitfall on WebGPU surfaces and shipping a
 * pure-JS PNG encoder.
 */
export async function rgbaToPngBlob(
  rgba: Uint8Array,
  width: number,
  height: number,
): Promise<Blob> {
  if (rgba.length !== width * height * 4) {
    throw new Error(
      `rgbaToPngBlob: expected ${width * height * 4} bytes, got ${rgba.length}`,
    );
  }
  // ImageData wants an ArrayBuffer-backed Uint8ClampedArray; copy out of
  // the wasm buffer (which is typed as ArrayBufferLike) to satisfy it.
  const clamped = new Uint8ClampedArray(rgba);
  const offscreen = new OffscreenCanvas(width, height);
  const ctx = offscreen.getContext("2d");
  if (!ctx) throw new Error("OffscreenCanvas 2D context unavailable");
  const img = new ImageData(clamped, width, height);
  ctx.putImageData(img, 0, 0);
  return await offscreen.convertToBlob({ type: "image/png" });
}

export function downloadBlob(blob: Blob, filename: string): void {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 1000);
}
