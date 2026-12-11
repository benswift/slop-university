import { defineCollection } from "astro:content";
import { file, glob } from "astro/loaders";
import { z } from "astro/zod";
import { pageSchema } from "astro-theme-university/schemas";
import { parse as parseYaml } from "yaml";
import presetLabels from "./lib/preset-labels.json";

// The fiction's source of truth lives OUTSIDE this Astro project, in the repo's
// canon/ directory. These loaders read it in place (paths resolve relative to
// the project root, i.e. website/) --- canon is edited by the publish tick and
// the site re-renders. No mirroring, no drift.

// One person, whether fictional researcher or real Vice-Chancellor, renders
// through the same profile page --- so both collections below share a schema.
const personSchema = z.object({
  name: z.string(),
  title: z.string(),
  school: z.string(), // full school/unit name; resolved to a schools entry at render
  email: z.string().regex(/^[a-z]+(\.[a-z]+)+@slop\.university$/), // id with dots; catch-all makes it real
  bio: z.string(),
  headshot: z.string(), // canon-root path; images resolved via lib/headshots.ts
  web: z.url().optional(),
  displayOrder: z.number().optional(),
  // Roster ids of this person's doctoral supervisors (thesis candidates only).
  supervisors: z.array(z.string()).optional(),
});

// Researcher roster --- canon/roster.yml, an array nested under `researchers:`.
// The custom parser unwraps that key; each item's `id` becomes the entry id.
const people = defineCollection({
  loader: file("../canon/roster.yml", {
    parser: (text) => parseYaml(text).researchers,
  }),
  // The day the invented name was checked against real people. Required, and
  // kept in the entry so that admitting a researcher is one append to the roster.
  schema: personSchema.extend({ collisionChecked: z.iso.date() }),
});

// University leadership --- canon/leadership.yml: the real Vice-Chancellor and
// University Council members. A SEPARATE collection rather than another key in
// the roster file, because every preset blueprint tells its run to draw authors
// from canon/roster.yml: kept apart, a real name cannot be rolled into an
// author line. getPeople() unions the two for the /people/ pages; nothing that
// resolves authors or grantees reads this collection.
const leadership = defineCollection({
  loader: file("../canon/leadership.yml", {
    parser: (text) => parseYaml(text).leadership,
  }),
  schema: personSchema,
});

// Org chart --- canon/schools.yml, grouped by section. The parser flattens the
// sections into one array, stamping each record with its `kind` and keeping the
// per-record `id` as the entry id.
const SCHOOL_SECTIONS = {
  schools: "school",
  units: "unit",
  divisions: "division",
  labs: "lab",
  programs: "program",
  initiatives: "initiative",
  history: "history",
} as const;

const schoolsDoc = z.record(z.string(), z.array(z.record(z.string(), z.unknown())).optional());

const schools = defineCollection({
  loader: file("../canon/schools.yml", {
    parser: (text) => {
      const doc = schoolsDoc.parse(parseYaml(text));
      return Object.entries(SCHOOL_SECTIONS).flatMap(([section, kind]) =>
        (doc[section] ?? []).map((record) => ({ ...record, kind })),
      );
    },
  }),
  schema: z.object({
    name: z.string(),
    kind: z.enum(["school", "unit", "division", "lab", "program", "initiative", "history"]),
    blurb: z.string().optional(),
    school: z.string().optional(), // parent school id (labs, programs, initiatives)
    unit: z.string().optional(), // parent unit id (divisions)
    acronym: z.string().optional(),
    // schools only: the date the ladder founded it (ops/assess-ladder.py, 2S)
    founded: z.union([z.string(), z.date()]).optional(),
    // schools only: alt text for the hero in canon/heroes/schools/<id>.avif
    heroAlt: z.string().optional(),
  }),
});

// Funding schemes --- canon/grants.yml, an array nested under `schemes:`.
// The scheme (the recurring apparatus) is canon and never invented in a run;
// the award events instantiating it live in the grants collection below.
const grantSchemes = defineCollection({
  loader: file("../canon/grants.yml", {
    parser: (text) => parseYaml(text).schemes,
  }),
  schema: z.object({
    name: z.string(),
    kind: z.enum(["grant", "award", "prize"]),
    funder: z.string(), // full org unit name from canon/schools.yml
    blurb: z.string(),
  }),
});

// One entry per awarded grant or prize. Written by the /publish pipeline and
// announced via news (frontmatter `grant:`) --- there are no per-grant pages;
// the data renders on people profiles and the outputs dashboard.
const grants = defineCollection({
  loader: glob({ pattern: "**/*.yml", base: "src/content/grants" }),
  schema: z.object({
    name: z.string(), // the funded project's title, or the prize citation
    scheme: z.string(), // grantSchemes entry id
    date: z.coerce.date(),
    grantees: z.array(z.string()).min(1), // roster names, as in outputs.authors
    value: z.number().int().positive(), // whole australian dollars
    summary: z.string(),
  }),
});

// Free-form pages (colophon, about, agent-grown pages).
// The theme's page schema, plus `video`: the id of a videos entry the page
// opens with, and `heroImageAlt`, the hero's alt text (required with a hero).
const pages = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "src/content/pages" }),
  schema: (ctx) =>
    pageSchema(ctx)
      .extend({ video: z.string().optional(), heroImageAlt: z.string().min(1).optional() })
      .loose()
      .refine((page) => !page.heroImage || page.heroImageAlt, {
        message: "heroImageAlt is required when heroImage is set",
        path: ["heroImageAlt"],
      }),
});

// Intrinsic dimensions of a pre-encoded image served from img.slop.university.
// Only dims are stored --- URLs derive from the entry id (see src/lib/images.ts,
// whose rung ladder mirrors ops/encode-images.py, the thing that encoded them).
const imageDims = z.object({
  width: z.number().int().positive(),
  height: z.number().int().positive(),
});

// The preset ids are the keys of preset-labels.json, the one list the site and
// ops/sync-atproto.py share. The assertion restores the literal union that
// `Object.keys` widens to string, which `z.enum` needs for the `Preset` type.
// oxlint-disable-next-line typescript/no-unsafe-type-assertion
const presets = Object.keys(presetLabels) as [
  keyof typeof presetLabels,
  ...(keyof typeof presetLabels)[],
];

// One entry per published artefact. Written by the /publish pipeline; the
// per-output landing page and the DOI resolver route are generated from it.
const outputs = defineCollection({
  loader: glob({ pattern: "**/*.yml", base: "src/content/outputs" }),
  schema: z.object({
    title: z.string(),
    subtitle: z.string().optional(),
    authors: z.array(z.string()).default([]),
    preset: z.enum(presets),
    school: z.string().optional(),
    date: z.coerce.date(),
    // Exact publish time, supplied by the publish wrapper; `date` remains the
    // human-facing publication date. Newest-first lists sort on this (see
    // src/lib/chronology.ts).
    publishedAt: z.coerce.date().optional(),
    doi: z.string().regex(/^10\.5555\/slop\.[a-z0-9]+$/),
    summary: z.string(),
    topic: z.string(),
    // The PDF's location is not stored: it is served from the bucket at
    // pdf.slop.university under the entry id (see src/lib/pdfs.ts), so a path
    // here could only ever agree or disagree with that.
    //
    // Whether a DARK render exists is a real fact, not derivable: it is
    // produced only for the poster-format presets (research-poster,
    // marketing-poster) so the e-signage screens show white-on-black, and
    // older outputs predate it. Consumers fall back to the light PDF.
    pdfDark: z.boolean().default(false),
    pages: z.number().optional(),
    version: z.string().default("1.0"),
    grants: z.array(z.string()).default([]), // grants entry ids funding this work
    // Prior canon outputs this one cites, by DOI --- harvested from the
    // compiled source by ops/extract-citations.py, which is where the canon's
    // only real citation data lives. Every preset can both cite and be cited;
    // the reverse index (src/lib/citations.ts) turns these into citation
    // counts, "cited by" lists, and the roster's h-indices.
    cites: z.array(z.string().regex(/^10\.5555\/slop\.[a-z0-9]+$/)).default([]),
    // Like the PDF, the hero and thumbnail live in a bucket keyed by the entry
    // id; the dims are the one fact the site can't derive. thumb is required
    // (every output has a first page) --- the fail-closed hinge that makes a
    // half-migrated tree a build error, never a broken live site. hero is
    // optional in the schema but generated for every output.
    hero: imageDims.optional(),
    thumb: imageDims,
  }),
});

// Press releases; each references its output (or awarded grant) by
// collection id.
const news = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "src/content/news" }),
  schema: z.object({
    title: z.string(),
    subtitle: z.string().optional(),
    date: z.coerce.date(),
    // Required on posts announcing no output; a post announcing an output
    // sorts at its output's publishedAt (src/lib/chronology.ts).
    publishedAt: z.coerce.date().optional(),
    description: z.string().optional(),
    output: z.string().optional(),
    grant: z.string().optional(),
    // Own-hero posts (grant awards, institutional notices) record their remote
    // hero's dims; posts announcing an output inherit that output's hero.
    hero: imageDims.optional(),
  }),
});

// Videos, from the video project (video/). Hand-added, never grown by the tick.
// Each names its encodes by file in the PDF bucket: `signage` the 4K encodes
// the e-signage screens play between posters (`video.py signage`), `web` the
// 1080p encodes a page shows with their covers (`video.py web`). A file name
// carries a hash of its bytes, which is what lets the bucket serve it
// immutable. A page shows one by naming it in its frontmatter (`video: <id>`),
// and an output's or a person's page shows the one about them. A templated
// video is made in one orientation, drawn per run (video/_kit/templated.py);
// the hand-made colophon carries both.
const hashed = (ext: string) => z.string().regex(new RegExp(`^[a-z0-9-]+-[0-9a-f]{10}\\.${ext}$`));
const webCut = z.object({ video: hashed("mp4"), cover: hashed("jpg") });
const videos = defineCollection({
  loader: glob({ pattern: "**/*.yml", base: "src/content/videos" }),
  schema: z.object({
    title: z.string(),
    // what it is about: an explainer's output, a profile promo's researcher;
    // the page for that output or person opens with it
    output: z.string().optional(),
    person: z.string().optional(),
    signage: z
      .object({ landscape: hashed("mp4").optional(), portrait: hashed("mp4").optional() })
      .refine((s) => s.landscape || s.portrait, "a video needs a landscape or a portrait cut"),
    web: z
      .object({ landscape: webCut.optional(), portrait: webCut.optional() })
      .refine((w) => w.landscape || w.portrait, "a video needs a landscape or a portrait cut")
      .optional(),
  }),
});

export const collections = {
  pages,
  people,
  leadership,
  schools,
  outputs,
  news,
  grants,
  grantSchemes,
  videos,
};
