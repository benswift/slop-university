# Measured and Improved

A promo of the School of Continuous Improvement, narrator-led, with one line in
Associate Professor Casimir Beng's own voice. Its numbers are the site's own
(`website/dist/facts.json`, `schools`, built 2026-12-07): 17 researchers, 1,346
research outputs since its first on 4 July 2026, cited 6,172 times, an h-index
of 34 (the other schools' are 32, 26 and 11), and 26 grants and prizes worth
$5,998,235, said as "almost six million dollars" and shown as $6.0M. Its four
most-cited papers are the first four of the school's `topCited` (42, 42, 40 and
40 citations), all co-authored by Beng. The opening image is the school's own
page hero (`canon/heroes/schools/continuous-improvement.avif`), copied by hand
to `assets/school.avif`, since `fetch` resolves no school heroes. The music bed
is `slop-promo-still-counting-n26szh`'s, copied to `assets/music.mp3`.

The three scenes are drawn by `scenes.js` from `data.json`, which `make-data.py`
writes from the outputs ledger (run it from the repo root): the school's outputs
by date, every citation of them (the citing output and its date) and a seeded
force layout of the network they make. The ledger's counts equal facts.json's
(1,346 outputs, 6,172 citations, h 34); the script checks that and stops if they
differ.

## Key idea

The School of Continuous Improvement measures how things work in order to
improve them, and its own measures show it: 1,346 outputs since July, cited
6,172 times, and an h-index of 34, the highest of any school at Slop University.

## Script

**VO:** The School of Continuous Improvement measures how things work, [beat
0.15] then makes them work better. [beat 0.5]

_Visual:_ beat 0 (hero): the school's own hero, the stair of gauges and gears,
under the scrim, with the title block: "Measured and Improved", "The School of
Continuous Improvement".

**VO:** Since July, its seventeen researchers have published one thousand, three
hundred and forty-six research outputs. [beat 0.4]

_Visual:_ beat 1 (scene `timeline`), from "Since": a day-by-day axis from 4 July; a sweep
crosses it and each output drops in as a small square on its own date, stacking
by day, while the count above climbs to 1,346 as the number is said.

**VO:** Their work has been cited six thousand, one hundred and seventy-two
times. [beat 0.4]

_Visual:_ beat 2 (scene `network`, the centrepiece, through the next line): the
squares fly from the timeline into the school's citation network; every citation
draws in date order, the citing outputs from other schools arriving round it in
grey, each node growing with its citations, and the count reaches 6,172 on
"seventy-two".

**VO:** Its most-cited papers test the systems people already trust. [beat 0.3]
A warehouse checkbox. [beat 0.15] A strata intercom. [beat 0.15] A bowling
alley's scoring. [beat 0.15] An irrigation controller. [beat 1.0]

_Visual:_ beat 2 continues: the network dims, the four most-cited nodes light
gold, and on each named system its paper's cover flies out of its node into a
two-by-two grid, titled: "Ticked, Not Tested", "The Tap That Counts", "Agreed
Until It Mattered", "The Schedule Waters Regardless".

**VO (casimir-beng):** I trained to keep machines inside tolerance. [beat 0.3]
Now I check the measures that institutions run on. [beat 0.5]

_Visual:_ beat 3 (quote, spoken): his words over his own hero under the scrim,
each lighting as he says it, "the measures that institutions run on." in gold,
his name and title up from the start.

**VO:** The school's h-index is thirty-four. [beat 0.4] No school at Slop
University has a higher one. [beat 1.2]

_Visual:_ beat 4 (scene `hindex`): the school's outputs as bars, most-cited
first; the h square grows from the corner along the diagonal and stops where the
thirty-fourth bar still reaches it, landing on "thirty-four", that bar in gold and the shorter ones past it stepping back; then the bars
clear and the other three schools' squares draw inside it, with their names.

**VO:** Its researchers have won twenty-six grants and prizes, [beat 0.1] worth
almost six million dollars. [beat 0.9]

_Visual:_ beat 5 (stats): 26 counting up as the line opens, then $6.0M, whole, on "worth".

**VO:** See the school's work on our website, [beat 0.15] and follow us on
Bluesky. [beat 0.6]

_Visual:_ the close: the website address on "See", Bluesky on its word, then the
lockup.
