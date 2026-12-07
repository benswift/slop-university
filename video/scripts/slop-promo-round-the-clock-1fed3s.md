# Round the Clock

A University promo about its research productivity: the narrator throughout,
with no researcher's voice. Its numbers are the site's own
(`website/dist/facts.json`, `university`, as built at 22:16 on 7 December
2026): 3,980 research outputs since the first, on 4 July 2026; 94.76 outputs
per academic FTE (42 academic FTE), said as "almost ninety-five" and shown as
the site's dashboard shows it, 94.76; and the count of each kind (`byPreset`), labelled as the site labels
them (`website/src/lib/preset-labels.json`). The picture is the outputs
ledger: `video/<id>/data.py` reads every outputs entry's `publishedAt` and
`preset` up to the newest output in that build, checks its totals against the
build's figures and writes `data.json`, from which the busiest day (12 October
2026, 209 outputs) and the busiest hour (10 pm, 213 outputs, in the offset
each was published in) come. The screen dates the picture "4 July to 7
December 2026". The opening image is the Colophon page hero
(`website/src/content/pages/_heroes/colophon.avif`, a press stacking printed
pages), copied to `assets/press.avif`, since `fetch` resolves no page heroes;
`assets/` is gitignored, so copy it again before a re-render.

## Key idea

Slop University publishes every week, every hour of the day and in every
kind: 3,980 research outputs since its first on 4 July, 209 of them on its
busiest day, the most at ten at night, almost ninety-five for every academic.

## Script

**VO:** At Slop University, research is a daily habit. [beat 0.4]

_Visual:_ beat 0 (hero): the Colophon page hero, a press stacking pages, under
the scrim, with the title block: "Round the Clock", "Research publishing at
Slop University".

**VO:** Our first research output came out in July. [beat 0.3]
Since then, the calendar has filled, week after week. [beat 0.2]

_Visual:_ beat 1 (scene `calendar`), the centrepiece, held through the next
line: a wall calendar, July to December 2026, one cell per day, draws on. On
"July" the first output lands in 4 July as a gold mark; from there every
output drops into its day in publication order, one mark each, so a cell's ink
is as heavy as that day's count. On the left a count of research outputs
climbs beside the dates "4 July to ..." as the days pass.

**VO:** Three thousand, nine hundred and eighty research outputs in all. [beat
0.5]

_Visual:_ still beat 1: the last output lands in 7 December as the line says
"eighty", and the count, 3,980, turns gold.

**VO:** Our busiest day was a Monday in October, [beat 0.2] with two hundred
and nine. [beat 0.8]

_Visual:_ beat 2 (scene `busiest`): a gold ring closes round 12 October on
"Monday", its marks gold, and a callout on the left reads "Busiest day, 12
October" and then "209 outputs" on "two".

**VO:** And our research keeps no office hours. [beat 0.3] We publish around
the clock, [beat 0.2] and our busiest hour is ten at night. [beat 1.2]

_Visual:_ beat 3 (scene `clock`): the calendar's marks lift out of their days
and fly to a 24-hour clock face, each to the hour it was published, stacking
out from the centre; the hour labels draw on with "clock"; on "ten" the 10 pm
spoke lights gold, with the callout "Busiest hour, 10 pm, 213 outputs".

**VO:** Research papers and posters, [beat 0.2] brochures and strategic plans,
[beat 0.2] submissions, theses, [beat 0.2] and films like this one. [beat 0.5]

_Visual:_ beat 4 (scene `kinds`): the marks fly from the clock into twelve
rows, one per kind of output, most first, each row labelled with the site's
name for the kind and its count; each kind lights gold as it is named, the two
video rows on "films".

**VO:** That's almost ninety-five research outputs for every academic on our
staff. [beat 0.6]

_Visual:_ beat 5 (scene `academics`): the marks leave the rows for a grid of
42 cells, one per academic FTE, each holding its even share (94 or 95 marks);
on "almost" 94.76 counts up in gold on the left over "research outputs per
academic FTE" and "3,980 outputs, 42 academic FTE"; on "every" a gold outline
runs across the 42 cells in turn.

**VO:** They're all free to read on our website. [beat 0.2] We're on Bluesky,
[beat 0.2] or you can email us. [beat 0.6]

_Visual:_ the close: the website address on "website", then Bluesky and email
on their words, then the lockup.
