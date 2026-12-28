// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnv } from "vite";
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

const root = path.dirname(fileURLToPath(import.meta.url));
const mode = process.env['NODE_ENV'] ?? "development";

// Client code only ever sees VITE_-prefixed variables.
loadEnv(mode, root, "VITE_");

// Server routes and server functions need non-VITE_ variables (LOVABLE_API_KEY,
// SUPABASE_SERVICE_ROLE_KEY). Load them into process.env for server-side code only —
// they are never added to the client bundle's define block.
Object.assign(process.env, loadEnv(mode, root, ""));

export default defineConfig({
  vite: {
    resolve: {
      alias: [
        {
          find: "entities/lib/decode.js",
          replacement: path.resolve(root, "node_modules/entities/lib/decode.js"),
        },
        {
          find: "entities/lib/encode.js",
          replacement: path.resolve(root, "node_modules/entities/lib/encode.js"),
        },
        { find: /^entities$/, replacement: path.resolve(root, "node_modules/entities") },
      ],
    },
  },
  nitro: {
    preset: "node-server",
  },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
