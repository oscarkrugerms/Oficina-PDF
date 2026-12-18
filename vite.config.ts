import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  base: "./",
  plugins: [
    tailwindcss(),
    VitePWA({
      manifest: {
        name: "Oficina PDF",
        short_name: "Oficina PDF",
        lang: "pt-BR",
        theme_color: "#155c49",
        background_color: "#f6f7f2",
        icons: [{ src: "icon.svg", sizes: "any", type: "image/svg+xml" }],
      },
      workbox: {
        globPatterns: ["**/*.{js,mjs,css,html,svg}"],
        maximumFileSizeToCacheInBytes: 5000000,
      },
    }),
  ],
});
