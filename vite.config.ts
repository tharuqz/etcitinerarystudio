import { defineConfig } from "vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { nitro } from "nitro/vite";

export default defineConfig({
  server: { port: 8080 },
  plugins: [
    tsConfigPaths(),
    tailwindcss(),
    tanstackStart({
      // SSR entry lives in src/server.ts (error-page wrapper around the Start handler)
      server: { entry: "server" },
    }),
    viteReact(),
    // Builds a Cloudflare Workers bundle into .output/
    nitro({ config: { preset: "cloudflare_module" } }),
  ],
});
