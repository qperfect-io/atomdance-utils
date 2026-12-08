// Copyright (c) 2026 QPerfect SAS
// SPDX-License-Identifier: Apache-2.0

/**
 * Window-wide file-drop wiring.  The visual overlay is shown only while
 * a file is actually being dragged (not on hover, not by default).
 */
export function bindFileDrop(
  overlayEl: HTMLElement,
  onFile: (file: File) => void,
): () => void {
  let counter = 0;

  const setShown = (shown: boolean) => {
    overlayEl.hidden = !shown;
  };

  const isFileDrag = (e: DragEvent) =>
    e.dataTransfer ? Array.from(e.dataTransfer.types).includes("Files") : false;

  const onEnter = (e: DragEvent) => {
    if (!isFileDrag(e)) return;
    counter++;
    setShown(true);
  };
  const onOver = (e: DragEvent) => {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
  };
  const onLeave = (e: DragEvent) => {
    if (!isFileDrag(e)) return;
    counter = Math.max(0, counter - 1);
    if (counter === 0) setShown(false);
  };
  const onDrop = (e: DragEvent) => {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    counter = 0;
    setShown(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) onFile(file);
  };

  window.addEventListener("dragenter", onEnter);
  window.addEventListener("dragover", onOver);
  window.addEventListener("dragleave", onLeave);
  window.addEventListener("drop", onDrop);

  return () => {
    window.removeEventListener("dragenter", onEnter);
    window.removeEventListener("dragover", onOver);
    window.removeEventListener("dragleave", onLeave);
    window.removeEventListener("drop", onDrop);
  };
}
