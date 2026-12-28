import { defineConfig } from "vitest/config";
import { VitePWA } from "vite-plugin-pwa";
import { viteSingleFile } from "vite-plugin-singlefile";

// SINGLE=1 makes one self-contained HTML file for sharing a playable build. It has no service worker.
const single = process.env["SINGLE"] === "1";

export default defineConfig({
  base: "./",
  plugins: single
    ? [viteSingleFile()]
    : [
        VitePWA({
          registerType: "prompt",
          injectRegister: false,
          includeAssets: ["icon.svg"],
          manifest: {
            id: "com.fitzy.tollmere", name: "Tollmere: The Long Hush", short_name: "Tollmere", display: "fullscreen", orientation: "any",
            background_color: "#0f172a", theme_color: "#25172a", icons: [{ src: "icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any maskable" }],
          },
          workbox: { globPatterns: ["**/*.{js,css,html,svg,woff2}"], maximumFileSizeToCacheInBytes: 4_000_000 },
        }),
      ],
  test: { include: ["tests/unit/**/*.test.ts"] },
});
