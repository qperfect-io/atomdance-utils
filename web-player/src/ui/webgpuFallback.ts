// Copyright (c) 2026 QPerfect SAS
// SPDX-License-Identifier: Apache-2.0

export function showWebgpuFallback(parent: HTMLElement, detail?: string): void {
  const el = document.createElement("div");
  el.className = "gpu-fallback";
  el.innerHTML = `
    <div class="panel">
      <img src="./favicon.svg" alt="" width="40" height="40" />
      <h1>This browser can't run the player</h1>
      <p>AtomDance Player draws scenes on your GPU through WebGPU, which this browser doesn't provide or couldn't start.</p>
      <p>Open the player in one of these:</p>
      <ul>
        <li>Chrome / Edge 113+ (default on)</li>
        <li>Safari 18+ on macOS Sequoia / iOS 18 (default on)</li>
        <li>Firefox 141+ (default on); older versions need the <code>dom.webgpu.enabled</code> flag</li>
      </ul>
      ${detail ? `<details><summary>Technical details</summary><code>${escapeHtml(detail)}</code></details>` : ""}
      <p>Or use the desktop <code>atomdance-player</code>, which plays the same files.</p>
    </div>
  `;
  parent.appendChild(el);
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => {
    switch (c) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      default:
        return "&#39;";
    }
  });
}
