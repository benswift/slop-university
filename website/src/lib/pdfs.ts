// Output PDFs are served from a Tigris (fly.io S3-compatible) bucket fronted by
// pdf.slop.university, not from this site's public/ directory.
//
// Keeping them out of the GitHub Pages artifact bounds its size (Pages has a
// hard 1 GB limit, and PDFs are the largest category and the only unbounded
// one) and keeps them out of .git. `ops/bucket-sync.py` documents the bucket's
// two required properties (its own robots.txt, and CORS for the signage
// kiosk).
//
// The key is always the entry id, so nothing about the location is stored per
// entry --- there is exactly one place that knows where a PDF lives, and the
// publish tick cannot write a path that disagrees with it.
export const PDF_BASE = "https://pdf.slop.university";

export const pdfUrl = (id: string): string => `${PDF_BASE}/${id}.pdf`;

// Dark-theme sibling, produced only for the poster presets (the e-signage
// screens show white-on-black). Entries flag its existence with `pdfDark: true`;
// older outputs predate it and consumers fall back to `pdfUrl`. The URL the
// signage kiosk should fetch is the dark render when one exists.
export const signagePdfUrl = (id: string, hasDark: boolean | undefined): string =>
  hasDark ? `${PDF_BASE}/${id}-dark.pdf` : pdfUrl(id);
