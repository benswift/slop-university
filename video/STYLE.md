# Slop University video style

The project half of the `styled-video` skill (in Ben's `ben` plugin): the skill
carries the method and the craft, this file carries what is particular to Slop
University.

## Where things live

- `video.toml`: the narrator's voice and the music prompt, read by the skill's
  `scripts/video.py` (its docstring lists the commands and the keys). Run it
  from anywhere under `video/`.
- `scripts/<slug>.md`: each video's key idea and its script, with a `_Visual:_`
  direction and a `_Reads:_` list per stretch of picture.
- `<slug>/`: the HyperFrames project: `index.html` (the main cut),
  `compositions/portrait.html` (a second, portrait cut, when there is one),
  `<slug>.js` (the shared `build`; a templated video has `spec.json` and
  `scenes.js` instead), `timing.json` and `captions.vtt` (written by
  `video.py voice`), `assets/` (audio and the output's fetched images, not
  committed) and a `kit -> ../_kit` symlink.
- `_kit/`: `kit.css`, `kit-dark.css` (an ink cut) and two symlinks into
  `node_modules` (run `pnpm install` here first): `motion ->` astromotion's
  `video/`, `brand ->` astro-theme-slop.
- `out/`: renders, stills and the TTS cache (gitignored).
- Templated videos (`bin/slopu video`, `skills/video/SKILL.md`): a script and a
  `spec.json` of beats on `_kit/beats.js`, scaffolded, filled and staged by
  `_kit/templated.py`. `./video.sh` runs the skill's `video.py`.

`sting/` is the smallest composition: one output's hero and title block, then
the lockup, with no voice. `output.json` names the output; its hero is
`https://img.slop.university/heroes/outputs/<id>-2560.avif`, fetched into
`assets/hero.avif`.

## Sources of truth

- **Stage and brand**: `kit.css` imports astromotion's `video/stage.css` and
  astro-theme-slop's `video/slop.css` (cream ground, ink, lockup gold
  `#b97d1c`). The opening hero, title block and closing lockup are astromotion's
  `video/brand.js`, given astro-theme-slop's `video/brand.js` logos and lockup.
- **What a video says** comes from the output it explains: its entry in
  `website/src/content/outputs/`, its PDF, its figures. A video adds no finding,
  number or claim the output doesn't make.
- **People** are the output's authors, from `canon/roster.yml`. The
  Vice-Chancellor is an office, never a name or a voice.

## The look

- **Two inks on cream.** Ink linework and gold accents on the cream paper of the
  house imagery (`skills/_shared/visual-style.md`), where an output's own pages
  and figures, ink on white, sit as printed. Gold is for what the viewer should
  be looking at. An ink cut, when one is wanted, links `kit/kit-dark.css` and
  sets `data-theme="dark"` on its stage, so a `build` takes its logos and inks
  from the theme, never hard-coded.
- **The output's own imagery opens a video.** Its hero runs full-frame under the
  scrim, which holds the cream solid behind the title block and lifts the top
  edge under the logo (`kit.css`). The title block is the horizontal lockup, the
  title, a gold rule, the subtitle and the byline (authors, school).
- **Light type.** Public Sans; display at weight 300.
- **It reads straight.** A Slop University video is a university's research
  explainer played completely straight: no wink, no satire signal on screen or
  in the voice. The joke is the genre, as in the documents.
- **Captions** are always on, in the band below the scene: a signage screen is
  usually muted.
- **It closes on the lockup**: the rules grow from the frame's edges, then the
  crest and wordmark fade in.
- **Formats.** Landscape 1920×1080 or portrait 1080×1920. A templated video is
  made in one, drawn at even odds by `_kit/templated.py new`, and plays on the
  signage screen of its orientation; a hand-made one like the colophon's can
  carry both cuts from the same `build`. Masters 4K at 50 fps, drafts 1080p25.
- **Publishing.** A templated video is a research output
  (`skills/video/SKILL.md`): `_kit/templated.py stage` writes its outputs and
  videos entries and stages its encodes, and `bin/slopu land` publishes it. A
  hand-made video like the colophon's is named in
  `website/src/content/videos/<slug>.yml` directly, and a page opens with it by
  naming it in its frontmatter (`video: <slug>`).

## Sound

The narrator is an ElevenLabs Voice Library voice (`video.toml`), used by id.
The project is non-commercial, so a voice licensed for non-commercial use is
fine. What matters is that nothing impersonates anyone: a voice speaks only as
the invented narrator or researcher it is given to, never as the person it was
recorded from, and never one that sounds like a recognisable public figure. The
music is an ElevenLabs bed composed from the prompt in `video.toml`;
`video.py mix` ducks it under the voice, fades it to silence at both ends and
masters the whole to −14 LUFS.
