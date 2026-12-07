# Cited by Our Own

A University promo about its citation record: the narrator throughout, with no
researcher's voice. Every number is the site's own (`website/dist/facts.json`,
built 7 December 2026): 3,972 research outputs since the first, on 4 July 2026;
16,030 citations; an h-index of 35; an i10-index of 376; and the five most-cited
outputs, at 42, 42, 41, 40 and 40 citations. The picture is the real citation
graph: `video/<id>/data.py` reads every outputs entry's `publishedAt` and
`cites:` (counted as `website/src/lib/citations.ts` counts them), checks its
totals against `facts.json`, lays the graph out with a seeded force simulation
and writes `data.json`, which `scenes.js` draws. The opening image is the
Outputs page hero (`website/src/assets/heroes/outputs.avif`), copied to
`assets/stacks.avif`, since `fetch` resolves no page heroes; `assets/` is
gitignored, so copy it again before a re-render.

## Key idea

Every Slop University output builds on the ones before it: since July its 3,972
outputs have been cited 16,030 times, every citation from its own research,
giving it an h-index of 35 and an i10-index of 376.

## Script

**VO:** At Slop University, every new piece of research builds on the research
before it. [beat 0.4]

_Visual:_ beat 0 (hero): the Outputs page hero (papers carried from the stacks
to a drawer) under the scrim, with the title block: "Cited by Our Own", "The
research record of Slop University".

**VO:** Since the fourth of July, we've published three thousand, nine hundred
and seventy-two research outputs. [beat 0.3]

_Visual:_ beat 1 (scene `network`), the centrepiece, from "before" in the line
above and held through the next line: the whole citation graph grows in
publication order from 4 July. Each output arrives as a gold point at its place
and draws its citations back, in gold, to the earlier outputs it cites, then
settles to ink; an output swells as it is cited. Across the top a date ticks
beside two running counts, research outputs and citations, which reach 3,972 and
16,030 as the last output lands at the end of "seventy-two", when the outputs
count turns gold.

**VO:** Between them, they've been cited sixteen thousand and thirty times,
[beat 0.2] and every one of those citations comes from our own research. [beat
0.5]

_Visual:_ still beat 1: the citations count turns gold on "sixteen"; from
"every" a gold ring closes around the whole graph.

**VO:** Our most-cited papers have each been cited forty times or more. [beat
0.9]

_Visual:_ beat 2 (scene `topcited`): the graph dims; the five most-cited outputs
swell and light gold, and their titles list down the left, each with its
citation count, a hairline to its point.

**VO:** That gives us an h-index of thirty-five. [beat 0.3] Thirty-five outputs,
each cited at least thirty-five times. [beat 1.0]

_Visual:_ beat 3 (scene `hindex`): the eighty most-cited points fly out of the
graph to a baseline and rise into bars, ranked by citations, with equal units
on both axes; the h-index counts up to 35 from "h-index"; on the second
"Thirty-five" a gold line runs along the first 35 bars, and on "each" it rises
35 citations up them, across and down, the 35 by 35 square of bars inside it
turning gold.

**VO:** And three hundred and seventy-six outputs have been cited ten times or
more. [beat 1.3]

_Visual:_ beat 4 (scene `tenplus`): the bars pull back to every output, ranked,
a long tail; on "three" the bars of the outputs cited ten times or more light
gold as the i10-index counts up to 376, and on "ten" a dashed rule draws across
at ten citations.

**VO:** See the whole record on our website, [beat 0.2] follow us on Bluesky,
[beat 0.2] or email us. [beat 0.6]

_Visual:_ the close: the website address on "See", then Bluesky and email on
their words, then the lockup.
