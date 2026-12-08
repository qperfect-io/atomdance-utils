// Copyright (c) 2026 QPerfect SAS
// SPDX-License-Identifier: Apache-2.0

import { defineConfig } from "vite";

// The wasm package ships uncompressed `.wasm`; Vite needs to know to
// fetch it as an asset rather than try to inline it.
export default defineConfig({
  base: "./",
  server: {
    port: 5173,
    fs: {
      // Reach above atomdance-utils, so a sibling atomdance-web installed
      // in place of the npm package (see README) resolves during dev.
      allow: ["../.."],
    },
  },
  build: {
    target: "esnext",
    sourcemap: true,
    assetsInlineLimit: 0,
  },
  optimizeDeps: {
    exclude: ["@qperfect/atomdance"],
  },
});
