// Copyright (c) 2026 QPerfect SAS
// SPDX-License-Identifier: Apache-2.0

/**
 * Browser-native canvas recording via `MediaRecorder` and
 * `canvas.captureStream`.  Output is WebM (VP9 if available, else VP8).
 * MP4 is not feasible client-side; do not market this output as MP4.
 */
const CANDIDATE_MIMES = [
  "video/webm;codecs=vp9",
  "video/webm;codecs=vp8",
  "video/webm",
];

export function pickWebmMime(): string | null {
  if (typeof MediaRecorder === "undefined") return null;
  for (const mime of CANDIDATE_MIMES) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return null;
}

export class CanvasRecorder {
  private chunks: Blob[] = [];
  private recorder: MediaRecorder;
  private resolved!: (blob: Blob) => void;
  private rejected!: (e: unknown) => void;
  private done: Promise<Blob>;
  public readonly mime: string;

  constructor(canvas: HTMLCanvasElement, fps: number, mime: string) {
    this.mime = mime;
    const stream = canvas.captureStream(fps);
    this.recorder = new MediaRecorder(stream, { mimeType: mime });
    this.recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) this.chunks.push(e.data);
    };
    this.done = new Promise<Blob>((resolve, reject) => {
      this.resolved = resolve;
      this.rejected = reject;
    });
    this.recorder.onstop = () => this.resolved(new Blob(this.chunks, { type: mime }));
    this.recorder.onerror = (e) => this.rejected(e);
  }

  start(): void {
    this.recorder.start();
  }

  /** Stop recording and resolve with the encoded WebM blob. */
  async stop(): Promise<Blob> {
    if (this.recorder.state !== "inactive") this.recorder.stop();
    return await this.done;
  }
}
