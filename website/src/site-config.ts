import { defineSiteConfig } from "astro-theme-university/types";
// The Slop University branding preset — the web mirror of the
// slop-university-brand typst package, extracted so other sites can wear the
// identity. Spread into the site config (and from there into BaseLayout);
// never import a real institution's brand layer here.
import { slopBranding } from "astro-theme-slop";
import card from "./assets/images/hero.avif";

export const siteConfig = defineSiteConfig({
  ...slopBranding,
  name: "Slop University",

  // The logo already renders as the home link, so "News" duplicated it; the
  // homepage is the news listing.
  links: [
    { text: "Courses", href: "https://courses.slop.university/" },
    { text: "People", href: "/people/" },
    { text: "Schools", href: "/schools/" },
    { text: "Outputs", href: "/outputs/" },
    { text: "About", href: "/about/" },
  ],

  // The link-preview card for every page that sets none of its own: the
  // homepage hero, which the theme re-encodes as a JPEG card.
  socialImage: card,
  socialImageAlt:
    "Students walking between concrete buildings and gum trees on the Slop University campus, in gold and black ink",

  // Outputs are CC BY 4.0 — the open-access repository default; reuse
  // requires a human choosing to attribute Slop University.
  licence: "CC-BY-4.0",

  contact: {
    description: "Office of Research Outputs",
    email: "outputs@slop.university",
  },

  // The one out-of-fiction page on the site, plus the news feed.
  legalLinks: [
    { text: "About this project", href: "/colophon/" },
    { text: "RSS", href: "/rss.xml" },
  ],
});
