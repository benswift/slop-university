# slop-university

The document press of Slop University --- a fictional institution with a crest,
a gold-and-black identity, a small roster of researchers who do not exist, and
one real output: glossy, plausible scholarship. Strategic plans, impact reports,
research posters, in the full dress of a real university, none of it true and
all of it, by the only measures the sector actually counts, research. It's
published at [slop.university](https://slop.university), which is built from
`website/`.

**The satirical path:** named presets generate complete institutional
documents --- a "Slop University Strategic Plan 2026-2031", a five-year school
impact report, a chart-heavy A3 research poster --- typeset into print-ready
PDFs in the Slop University identity, authored by researchers from the
persistent fictional roster in `canon/`.

The genre is an LLM-shaped object: vague nouns, bridging verbs, transformations
between adjacent abstractions, language designed to commit to nothing in
particular. Claude produces one indistinguishably from a consulting firm because
the genre was already optimised against meaning. Pointing that out, in glossy
A4, is the project.

**The faithful path:** typeset any real source (URL, Word doc, ODT, markdown)
into the same layout machinery, prose preserved verbatim. The content is the
source's, not ours.

## The name

Slop University's name announces the joke. Its branding --- lockup, palette, the
two-ink illustration style of every image it publishes --- is drawn from scratch
rather than borrowed from anyone real, which is the difference between a
critique and a fraud. The institution is fictional by construction: its
documents carry no real university's marks, and no real person's name or face
outside their reference lists.

The faithful path borrows the same press for honest work: feed it a real
document and it comes back typeset, prose untouched. It uses the genuine ANU
template, so it's a tool for local use and its output isn't published here. Set
the two side by side and they read alike --- once an institutional identity has
been pressed over the content, invented or real, the page looks equally like
something an institution issued.[^1]

[^1]:
    Previously named _imprint_ (the mark left when one surface is pressed into
    another), and before that for the _this-X-does-not-exist_ family of
    generative toys. Each name fit a narrower version of the project than the
    one that grew.

## How it works

Two slash commands:

- `/from-preset <preset-name> <steering>` --- single Claude invocation steered
  by a high-level prompt (e.g.
  `/from-preset strategy lean into sovereign capability`), generates a complete
  satirical typst document from a named preset. The prompt is the document's
  topic; a short brief sets the hard floors and leaves the rest to the model.
  Current presets: `strategy` and `impact-report` (multi-page booklets),
  `brochure` (a glossy marketing booklet), `research-poster` (a single-page,
  screen-format, chart-heavy poster), `marketing-poster` (a display ad for the
  signage screens), `banner` (a two-metre printed pull-up banner), `paper` (an
  A4 two-column research paper whose bibliography is real, verified literature),
  `thesis` (a PhD thesis of 100 to 180 pages), and three for the university's
  dealings with a fictional Department of Policy Settings: `consultation-paper`,
  `submission` and `questions-on-notice`. New presets land by dropping a file in
  `skills/from-preset/presets/`.

- `/from-source <source>` --- ingest a URL or local document and typeset it
  through the same layout core, faithfully. No rewriting; the source's voice,
  prose, and structure pass through verbatim. Small editorial calls (heading
  levels when ambiguous, lockup choice, cover-image theme) are allowed and
  surfaced in the run's text output.

Styling comes from the `university-typst-template` layout core through a brand
package (`slop-university-brand` for the preset path; `anu-typst-template`, a
private package, for the faithful path). Imagery is generated in the two-ink
house style documented in `skills/_shared/visual-style.md`; charts are native
typst (gribouille) in the brand palette. The fictional people and org units live
in `canon/`. Output: a print-ready PDF.

The orchestrator workflows and per-preset blueprints are spelled out in
[skills/from-preset/SKILL.md](skills/from-preset/SKILL.md),
[skills/from-source/SKILL.md](skills/from-source/SKILL.md), and the preset files
under `skills/from-preset/presets/`. Voice doctrine for the satirical path is in
[skills/from-preset/genre.md](skills/from-preset/genre.md); shared visual
doctrine lives in `skills/_shared/`.

## Running

`bin/slopu` sends each workflow through the shared `agent-run` dispatcher. It
defaults to the Claude Code subscription, retains maximum effort for document
generation, and keeps `publish` on Sonnet. The launcher expands each slash
command into its underlying skill prompt so the same invocation also works with
Codex.

Satirical:

```sh
bin/slopu from-preset strategy <steering prompt>
```

Faithful:

```sh
bin/slopu from-source <URL or path>
```

Autonomous publication:

```sh
bin/slopu publish
```

To publish one document by hand, generate it with `--land`, look at the PDF,
then land it:

```sh
bin/slopu --land from-preset paper <steering prompt>
bin/slopu land --list      # what is staged, with the run ids
bin/slopu land <run-id>
```

`bin/slopu --help` lists the other commands, which make theses and videos and
release the ones held for review.

Switch the provider and model without changing the workflow:

```sh
bin/slopu --profile codex-sub from-preset strategy <steering prompt>
bin/slopu --profile openrouter --model "provider/model:free" publish
```

Profile definitions live in `~/.config/agent-run/profiles.toml`; credentials
remain in each native CLI or in the untracked mise environment. A `--model`
override wins over the profile default. On the default `claude-sub` route,
`publish` selects Sonnet; an alternative profile keeps its own default unless
you override it.

`bin/slopu thesis [steering]` starts a doctoral-thesis run when there is a token
budget to spend. It runs in a generator slot named `thesis` on a stronger model
with a long leash, and holds slot 1 off until it finishes; the lander then lands
the candidate like any other. `bin/slopu --slot N thesis` starts a further one
beside it. Start at the beginning of a fresh session window and run no more than
two at once: the subscription's five-hour session limit, not the weekly one, is
what ends a thesis run early, and four concurrent runs spend a fresh window in
under an hour.

Each command writes a typst file to `output/` and the final PDF to
`output/pdf/<preset>/` (e.g. `output/pdf/research-poster/`). Outputs are
gitignored.

## Licence

The code is [MIT](LICENSE) licensed. The published outputs are under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
