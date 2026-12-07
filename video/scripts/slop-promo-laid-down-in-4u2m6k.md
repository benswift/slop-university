# Laid Down in Order

A promo of the School of Underlying Conditions, narrator-led, with a line each
in Associate Professor Ragnhild Uzoma's and Dr Brynjar Obiora's own voices. Its
numbers are the site's own (`website/dist/facts.json`, `schools`, copied on 7
December 2026 at 23:25): 3 researchers, 848 research outputs since its first on
10 October 2026, cited 2,862 times, an h-index of 26, and 8 grants and prizes
worth $2,233,348, said as "more than two million dollars" and shown as $2.2M.
"A Straight Fence Through a Gradual Soil" is the first of the School's
`topCited`, on 36 citations. The opening image is the School's own page hero
(`canon/heroes/schools/underlying-conditions.avif`), copied by hand to
`assets/school.avif`, since `fetch` resolves no school heroes. The music bed is
another promo's, copied to `assets/music.mp3`.

The scenes are one drawing, a drill core, made by `scenes.js` from `data.json`,
which `make-data.py` writes from the outputs ledger (run it from anywhere): the
School's outputs in publication order, each with its citation count, its series
as the site's outputs index groups the presets, and its day. The ledger's counts
equal facts.json's (848 outputs, 2,862 citations, h 26, 8 awards, $2,233,348);
the script checks that and stops if they differ. A layer's thickness is three
pixels plus two for each citation, so an uncited output is still a layer.

## Key idea

The School of Underlying Conditions studies what lies under the surface, and its
own publishing record reads as a drill core: 848 outputs laid down in order
since October by three researchers, the thick bands the ones cited most.

## Script

**VO:** The School of Underlying Conditions studies what lies under the surface.
[beat 0.3] This is its own record, as a drill core. [beat 0.5]

_Visual:_ beat 0 (hero): the School's own hero, a drilling tripod and core trays
on a plain above folded strata, under the scrim, with the title block: "Laid
Down in Order", "The School of Underlying Conditions". From "This", beat 1
(scene `drill`) begins: the log's heading, the depth scale with its three months
and the empty core barrel draw on.

**VO:** Since October, its three researchers have laid down eight hundred and
forty-eight research outputs. [beat 0.6]

_Visual:_ beat 1 continues: the core rises from the base, one layer per output
in publication order, against the scale's running count; the count beside it
climbs to 848 as the number is said, with the date the surface has reached under
it, and the key counts each kind of output as its layers arrive.

**VO:** The thicker the layer, the more it is cited: [beat 0.2] two thousand,
eight hundred and sixty-two citations so far. [beat 0.5]

_Visual:_ beat 2 (scene `log`, the centrepiece with the three beats after it):
the scale stretches until the base of the core fills the frame and each layer
shows its texture; the logger's callouts name the three thick bands there, with
their citation counts, and the count of citations reaches 2,862 on "sixty-two"
and stays until the camera leaves the base.

**VO (ragnhild-uzoma):** I logged drill core for years. [beat 0.3] This layer is
our paper about packing it into the tray, in depth order. [beat 0.5]

_Visual:_ beat 3 (scene `voice`): the camera holds at the base; her headshot,
name and title come up beside the callout of "Rows Against Cuts", its band turns
gold on "This", and the paper's cover arrives on "paper".

**VO:** Above it, a leaking stock dam, [beat 0.6] the soil words farmers used,
[beat 0.6] and a straight fence through a gradual soil. [beat 0.5]

_Visual:_ beat 4 (scene `climb`): "The Dam Above the Bore" turns gold on "leaking";
the camera travels up the core to "What the Farmer Called It", gold on "words",
and on to "A Straight Fence Through a Gradual Soil", gold on "fence".

**VO (brynjar-obiora):** We worked out what that fence earns on one paddock.
[beat 0.3] It has been cited thirty-six times. [beat 0.5]

_Visual:_ beat 5 (scene `voice`): the camera holds at the fence paper's band,
with his headshot, name and title beside its callout; the paper's cover arrives
on "fence", and the callout's "cited 36 times" turns gold on "thirty-six".

**VO:** The whole core gives the School an h-index of twenty-six, [beat 0.2]
with eight grants and prizes worth more than two million dollars. [beat 1.6]

_Visual:_ beat 6 (scene `sheet`): the camera pulls back to the whole core, its
nine most-cited bands still gold, and the log's summary sets out beside it: 3
researchers, 848 research outputs, 2,862 citations, then 26 on "twenty-six", 8
on "eight" and $2.2M on "worth".

**VO:** Read the School's record on our website, [beat 0.15] and follow us on
Bluesky. [beat 0.6]

_Visual:_ the close: the website address on "Read", Bluesky on its word, then
the lockup.
