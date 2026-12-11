import sitemap from "@astrojs/sitemap";
import { defineConfig } from "astro/config";
import universityTheme from "astro-theme-university";
import plausible from "./src/plausible";

export default defineConfig({
  // Astro 7's default ("jsx") drops the line break between wrapped prose and
  // an inline element, running words into links. `true` collapses it to a space.
  compressHTML: true,
  site: "https://slop.university",
  // Pages build as directories, so every route URL ends in a slash. Saying so
  // explicitly makes Astro emit matching pagination links (/2/, not /2) ---
  // otherwise each Previous/Next click costs a 301 on GitHub Pages and
  // disagrees with the canonical URL the sitemap advertises.
  trailingSlash: "always",
  integrations: [
    universityTheme({
      name: "Slop University",
      brandCss: "astro-theme-slop/slop.css",
      // Every publish tick adds heroes, thumbnails and headshots to a site
      // deployed as a single Pages artifact against a hard 1 GB ceiling, so
      // bytes are the binding constraint. AVIF halves the image payload; its
      // ~8x encode cost is absorbed by the deploy workflow's transform cache,
      // which only re-encodes what actually changed.
      imageFormat: "avif",
      llmsTxt: true,
      // Every page names the artwork's one real DOI as what to cite, so a
      // fabricated output copied out of context still points at the work.
      citation: "../CITATION.cff",
      // The axe scan covers ~13,000 pages, so the deploy workflow sets
      // SKIP_A11Y and .github/workflows/a11y.yml runs it weekly. Local builds
      // and ops/verify-site.sh scan unless SKIP_A11Y is set.
      checkA11y: !process.env.SKIP_A11Y,
    }),
    plausible("slop.university"),
    sitemap({
      // The DOI resolver emits one noindex redirect stub per minted identifier
      // (src/pages/doi/[...doi].astro) --- several hundred of them, and one
      // more with every publish tick. Advertising a noindex URL in the sitemap
      // asks a crawler to fetch a page whose only content is a request to go
      // away; the landing pages those stubs point at are in the sitemap on
      // their own account. The signage kiosk pages (src/pages/signage/) are
      // noindex too, so they stay out on the same rule.
      filter: (page) => !/^\/(doi|signage)\//.test(new URL(page).pathname),
    }),
  ],
});
