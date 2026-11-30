// @ts-check
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  site: "https://warymind.com",
  output: "static",
  devToolbar: { enabled: false },
  trailingSlash: "ignore",
  // every page is in the sitemap; a page that must stay out (e.g. a noindex preview) needs a
  // `filter: (page) => …` here, which receives absolute URLs like "https://warymind.com/privacy"
  integrations: [sitemap()],
  build: {
    // /privacy -> dist/privacy.html, served at /privacy by Cloudflare static assets (no redirect)
    format: "file",
    // keep every script/style an external, cacheable file (works with a strict CSP)
    inlineStylesheets: "never",
  },
  vite: {
    plugins: [tailwindcss()],
    build: {
      assetsInlineLimit: 0,
    },
  },
});
