# Where the Funding Flows

A University promo about its research funding: the narrator throughout, with no
researcher's voice. Its numbers are the site's own (`website/dist/facts.json`,
2026-12-07): $10,658,142 across 47 grants and prizes since the first award on
9 July 2026, and each school's funding as the site counts it, which credits a
jointly held award in full to every school with a grantee on it: Continuous
Improvement $5,998,235, Emergent Priorities $5,948,343, Underlying Conditions
$2,233,348 and Settled Matters $908,730. The three schemes, their funders and
their totals are `canon/grants.yml` and the 47 award events in
`website/src/content/grants/`, which `data.json` (beside the spec) holds; the
scenes draw from it, and it was checked to sum to the facts.json figures
above. The opening image is the About page hero
(`website/src/content/pages/_heroes/about.avif`), copied to
`assets/about.avif`, since `fetch` resolves no page heroes.

## Key idea

Slop University's research funding, $10.7 million in 47 grants and prizes since
July, flows from three dedicated schemes to every one of its four schools, led
by six million dollars for Continuous Improvement.

## Script

**VO:** At Slop University, great research gets the backing it deserves.
[beat 0.4]

_Visual:_ beat 0 (hero): the About page hero, a research machine of pipes and
gauges, under the scrim, with the title block: "Where the Funding Flows",
"Research funding at Slop University".

**VO:** Ten point seven million dollars, [beat 0.2] won by our researchers since
July. [beat 0.3] Forty-seven grants and prizes. [beat 0.5]

_Visual:_ beat 1 (stats): $10.7 million counting up from "point", then 47 on
"Forty-seven".

**VO:** That funding comes through three dedicated schemes. [beat 0.2] The
Indicator Stewardship Seed Fund, [beat 0.15] the Anticipatory Capability Fund,
[beat 0.15] and the Deposit of the Quarter Prize. [beat 0.4]

_Visual:_ beat 2 (scene `sources`): the top of a flow diagram builds. The three
funders, each a bar as wide as what it has funded, with its name above; on
"three", the three schemes' bars below them; then each scheme's band flows down
from its funder on its name, in gold while it is spoken, its name set inside it.

**VO:** And it flows to every one of our four schools. [beat 0.3] Six million
dollars for Continuous Improvement. [beat 0.2] Five point nine million for
Emergent Priorities. [beat 0.2] Two point two million for Underlying
Conditions. [beat 0.5]

_Visual:_ beat 3 (scene `schools`, the centrepiece): on "flows", ribbons run
down from the schemes to the four schools, one per scheme and school, as wide as
the awards they carry; the schools' bars and names arrive as they land. Each
school's ribbons light gold on its figure, with its funding set under its name;
Settled Matters' figure arrives with Underlying Conditions'.

**VO:** Award by award, month after month, [beat 0.2] the total keeps on
climbing. [beat 1.5]

_Visual:_ beat 4 (scene `timeline`): a time axis from July to December; the 47
awards land on it one by one on their own dates, each a bar as tall as its
value, gold as it lands, while the total above counts up to $10,658,142 and
the count to 47 grants and prizes.

**VO:** Find out more on our website. [beat 0.2] We're on Bluesky, [beat 0.2]
and you can always email us. [beat 0.6]

_Visual:_ the close: the website address on "Find", then Bluesky and email on
their words, then the lockup.
