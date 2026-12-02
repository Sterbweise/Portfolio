import { defineConfig, fontProviders } from "astro/config";
import sitemap from "@astrojs/sitemap";
import mdx from "@astrojs/mdx";
import astroVirtualIds from "./astro-virtual-ids.mjs";

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  site: "https://kchndz.dev",
  output: "static",
  // astroVirtualIds: lets Vite find astro:* modules on an NTFS drive (see the file).
  integrations: [astroVirtualIds(), mdx(), sitemap()],
  // code in topics: one theme per colour scheme, switched in page.css
  markdown: { shikiConfig: { themes: { light: "github-light", dark: "github-dark-dimmed" } } },
  prefetch: true,
  fonts: [
    {
      provider: fontProviders.google(),
      name: "IBM Plex Mono",
      cssVariable: "--font-mono",
      weights: [400, 600],
      styles: ["normal"],
      subsets: ["latin"],
      fallbacks: ["ui-monospace", "monospace"],
    },
  ],
});
