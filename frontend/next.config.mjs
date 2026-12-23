import path from "node:path";
import { fileURLToPath } from "node:url";
/** @type {import('next').NextConfig} */
export default {
  outputFileTracingRoot: path.dirname(fileURLToPath(import.meta.url)),
  async headers() {
    // cross-origin isolation enables multi-threaded WebAssembly inference
    return [{ source: "/:path*", headers: [
      { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
      { key: "Cross-Origin-Embedder-Policy", value: "credentialless" },
      { key: "X-Content-Type-Options", value: "nosniff" },
    ] }];
  },
};
