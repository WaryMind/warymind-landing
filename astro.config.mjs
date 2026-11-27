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
  integrations: [
    sitemap({
      // /privacy and /terms are noindex placeholders (src/pages/privacy.astro, terms.astro),
      // so keep them out of the sitemap. Remove this filter together with their `noindex`
      // prop when the real legal text ships. Receives absolute URLs, e.g.
      // "https://warymind.com/privacy"; `\/?` also covers build.format "directory".
      filter: (page) => !/\/(privacy|terms)\/?$/.test(page),
    }),
  ],
  build: {
    // /privacy -> dist/privacy.html, served by Cloudflare Pages at /privacy (no redirect)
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
