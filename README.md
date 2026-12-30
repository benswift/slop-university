# slop-university

The document press of Slop University, a fictional institution with a crest, a
gold-and-black identity and a small roster of researchers who don't exist. It
prints glossy, plausible scholarship: strategic plans, impact reports and
research posters, in the full dress of a real university. None of it is true,
and by the only measures the sector actually counts, all of it is research. It's
published at [slop.university](https://slop.university), which is built from
`website/`.

There are two ways to make a document. The satirical path generates a complete
one from a named preset, such as a "Slop University Strategic Plan 2026-2031", a
five-year school impact report or a chart-heavy research poster. It comes out as
a print-ready PDF in the Slop University identity, by researchers from the
fictional roster in `canon/`.

The genre suits an LLM: vague nouns, bridging verbs, transformations between
adjacent abstractions, and language designed to commit to nothing in particular.
Claude's documents are indistinguishable from a consulting firm's, because the
genre was already optimised against meaning. Pointing that out, in glossy A4, is
the project.

The faithful path typesets a real source (URL, Word doc, ODT, markdown) with the
same layouts, and keeps its prose verbatim.

## The name

Slop University's name announces the joke. Its branding (the lockup, the palette
and the two-ink illustration style of every image) is drawn from scratch,
because borrowing a real university's would make this a fraud instead of a
critique. The documents have no real university's marks on them, and no real
person's name or face outside their reference lists.

The faithful path uses the genuine ANU template, so it's a tool for local use
and its output isn't published here. Put the two side by side and they read
alike. With an institutional identity pressed over the content, invented or
real, the page looks like something an institution issued.[^1]

[^1]:
    Previously named _imprint_ (the mark left when one surface is pressed into
    another), and before that for the _this-X-does-not-exist_ family of
    generative toys. Each name fit a narrower version of the project.

## How it works

Each path is a slash command:

- `/from-preset <preset-name> <steering>` --- single Claude invocation steered
  by a high-level prompt (e.g.
  `/from-preset strategy lean into sovereign capability`), generates a complete
  satirical typst document from a named preset. The prompt is the document's
  topic. A short brief sets the minimum requirements and leaves the rest to the
  model. The presets include `strategy` (a multi-page booklet),
  `research-poster` (a chart-heavy poster) and `paper` (a research paper whose
  bibliography is real, verified literature). To add one, follow
  [the preset authoring guide](skills/from-preset/presets/README.md).

- `/from-source <source>` --- typesets a URL or local document with the same
  layouts. The source's prose and structure stay as they are, apart from small
  editorial decisions (heading levels when ambiguous, lockup choice, cover-image
  theme), which the run lists in its text output.

Styling comes from the `university-typst-template` layout core through a brand
package (`slop-university-brand` for the preset path; `anu-typst-template`, a
private package, for the faithful path). Imagery is generated in the two-ink
house style documented in `skills/_shared/visual-style.md`; charts are native
typst (gribouille) in the brand palette. The fictional people and org units are
in `canon/`.

The workflows are in [skills/from-preset/SKILL.md](skills/from-preset/SKILL.md)
and [skills/from-source/SKILL.md](skills/from-source/SKILL.md), and each preset
has a blueprint in `skills/from-preset/presets/`. The guide to the satirical
path's voice is [skills/from-preset/genre.md](skills/from-preset/genre.md), and
both paths share the visual guides in `skills/_shared/`.

## Running

`bin/slopu` runs each workflow through the shared `agent-run` dispatcher. It
defaults to the Claude Code subscription, with maximum effort for document
generation and Sonnet for `publish`. It expands each slash command into the
skill's prompt, so the same command also works with Codex.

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

Profiles are defined in `~/.config/agent-run/profiles.toml`, and credentials
stay in each CLI or in the untracked mise environment. `--model` overrides the
profile's default. With the default `claude-sub` profile, `publish` uses Sonnet;
the other profiles keep their own default.

`bin/slopu thesis [steering]` starts a doctoral thesis, for when there are a lot
of tokens to spend. It runs in a generator slot named `thesis`, on a stronger
model and with no time limit, and slot 1 doesn't run again until it finishes.
The lander then lands the candidate like any other. `bin/slopu --slot N thesis`
starts another one beside it. Start at the beginning of a fresh session window
and run no more than two at once, because it's the subscription's session limit
that ends a thesis run early.

Each command writes a typst file to `output/` and the final PDF to
`output/pdf/<preset>/` (e.g. `output/pdf/research-poster/`). Outputs are
gitignored.

## Licence

The code is [MIT](LICENSE) licensed. The published outputs are under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
