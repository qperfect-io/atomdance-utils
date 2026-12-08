// Copyright (c) 2026 QPerfect SAS
// SPDX-License-Identifier: Apache-2.0

// The launch screen, shown while the renderer loads: the AtomDance mark
// traces its three strokes. It never holds the player back: it leaves as
// soon as loading is done and the trace has finished, and a click or key
// press dismisses it at once.

const TRACE_MS = 900;

export interface SplashRefs {
  /** Loading is done: fade out once the trace has played. */
  done: () => void;
  /** Remove at once (loading failed and another screen takes over). */
  remove: () => void;
}

export function mountSplash(parent: HTMLElement): SplashRefs {
  const el = document.createElement("div");
  el.className = "splash";
  el.setAttribute("role", "status");
  el.innerHTML = `
    <div class="splash-mark"></div>
    <div class="splash-name">AtomDance Player</div>
    <div class="splash-status">Loading renderer…</div>
  `;
  parent.appendChild(el);
  const started = performance.now();

  // Number each stroke's dots so CSS can stagger them along the stroke.
  void fetch("./mark.svg")
    .then((r) => r.text())
    .then((svg) => {
      const host = el.querySelector<HTMLElement>(".splash-mark")!;
      host.innerHTML = svg;
      let stroke = 0;
      for (const node of host.querySelectorAll("svg > circle, svg > g")) {
        if (node.tagName === "g") {
          node.querySelectorAll("circle").forEach((c, i) => {
            c.style.setProperty("--d", `${stroke * 150 + i * 40}ms`);
          });
          stroke++;
        } else {
          // A tweezer circle lands with the last dot of the stroke after it.
          (node as SVGElement).style.setProperty("--d", `${stroke * 150 + 8 * 40}ms`);
        }
      }
      host.classList.add("tracing");
    })
    .catch(() => {
      /* the wordmark alone is enough */
    });

  let gone = false;
  const leave = () => {
    if (gone) return;
    gone = true;
    el.classList.add("leaving");
    window.removeEventListener("keydown", leave);
    setTimeout(() => el.remove(), 240);
  };
  el.addEventListener("pointerdown", leave);

  return {
    done: () => {
      window.addEventListener("keydown", leave, { once: true });
      setTimeout(leave, Math.max(0, TRACE_MS - (performance.now() - started)));
    },
    remove: () => {
      gone = true;
      el.remove();
    },
  };
}
