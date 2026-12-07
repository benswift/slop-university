# A Hundred and Fifty Milliseconds at Pressure, Explained

The research explainer of `slop-paper-fourteen-serial-sections-rixqyu` (doi
10.5555/slop.rixqyu), by Anselm Threlkeld of the School of Settled Matters and
Brynjar Obiora of the School of Underlying Conditions. Every number is the
paper's: the fourteen widths and the five rims are its Table 1, the 99 and 222
ms its width bracket, the 150 ms its rim fit, and the 100, 150 and 200 ms
graduations of the last scene the three curves of its Figure 2.

The four scenes (`scenes.js`) are one drawing: the fourteen sections side by
side, each a strip of the vein between its two walls at the paper's width (260
px to the millimetre), so the row is the paper's Figure 1 with the vein itself
as the bars. The freezing fronts are the paper's conduction model, re-run from
the parameters its Methods give (`model.py`, which writes `data.json`). That run
freezes the 0.62 mm section through in 97.7 ms and the 0.94 mm one in 224.5 ms,
so each section's time axis is scaled by about one per cent to land on the
paper's 99 and 222 ms; at 150 ms its five rims miss the measured ones by 9 µm
rms (the paper: 8 µm). The readout shows whole milliseconds and rests only on
0, 99, 100, 150, 200 and 222.

## Key idea

A vein of shock melt freezes inward from its walls, and only what freezes
before the pressure lets go becomes garnet, so one vein cut at fourteen widths
is fourteen stopwatches stopped together: the widths bracket the pulse between
99 and 222 milliseconds, and the rims of the five widest sections put it at
150.

## Script

**VO:** A thin black vein crosses a meteorite in the University's rock
collection. [beat 0.5] It began as a sheet of melt, injected into cold rock by a
shock. [beat 0.6]

_Visual:_ beat 0 (hero): the output's hero under the scrim, with the title
block. Beat 1 (scene `freeze`) from "It": cold host rock, drawn; the vein opens
across it on "sheet" and the pressure arrows press in on "shock".

**VO:** The melt freezes from its walls. [beat 0.3] Whatever freezes while the
pressure holds becomes garnet. [beat 0.3] Whatever is still molten when the
pressure falls does not. [beat 0.9]

_Visual:_ scene `freeze`: gold grows in from both walls at the model's pace;
on "falls" the arrows draw back and the fronts stop; on "not" what is left sets
as the low-pressure core.

**VO (anselm-threlkeld):** That makes the vein a clock. [beat 0.3] Most
estimates read it from one section. [beat 0.3] We cut fourteen, along a single
vein. [beat 0.5]

_Visual:_ beat 2 (scene `sections`): his name chip; the two rims are marked off
on "clock"; the wide view narrows to one strip on "Most", which takes its place
as S10 as the other thirteen are cut in along the vein's profile from "We".

**VO:** Along its length, the vein widens from a fine line to almost two
millimetres. [beat 0.3] The nine narrowest sections are garnet to the centre.
[beat 0.3] The five widest have garnet only in a rim along each wall. [beat 0.9]

_Visual:_ Table 1's widths count across the row from 0.09 mm to 1.91 mm over
28.6 mm of vein; S1 to S9 fill gold from the walls on "nine"; the rims of S11
to S14 grow on "five" and their cores set on "rim".

**VO:** A cooling model turns each width into a time. [beat 0.9] Hold the
pressure for ninety-nine milliseconds, and the widest of the nine has just
frozen through. [beat 0.6] Hold it for two hundred and twenty-two, and the next
section would freeze through as well. [beat 0.5] It did not. [beat 0.6] So the
pressure let go somewhere in between. [beat 0.7]

_Visual:_ beat 3 (scene `clock`, the centrepiece, through line 6): the sections
melt back, leaving the five measured rims as dashed lines; a console arrives
(a slider, "pressure held for", and a held/released switch). A cursor drags the
slider to 99 ms and S1 to S9 freeze through in turn, S9 last, and "99 ms" is
set under it; on to 222 ms and S10 closes, with "222 ms" under it; on "not"
S10's measured core shows through it; on "somewhere" the slider's track lights
from 99 to 222.

**VO (brynjar-obiora):** The rims are another clock. [beat 0.3] In a wide vein,
each wall cools on its own. [beat 0.3] So how thick the rim grows depends on how
long the pressure held, and hardly on the width at all. [beat 0.6]

_Visual:_ his name chip; the nine narrow sections dim; the cursor drags back to
100 ms, and the five wide sections line their upper walls up so their rims can
be compared; then it drags slowly out to 200, and one guide line rides the
fronts of the four widest together.

**VO:** All five measured rims are nearly the same thickness. [beat 0.5] A
single time fits all five: a hundred and fifty milliseconds. [beat 2.4]

_Visual:_ Table 1's rims (0.24, 0.21, 0.18, 0.19, 0.20) label the dashed lines;
the cursor brings the slider to 150 ms, the fronts meet the lines, and it
presses "released": the cores set and the sections stand back in their row.

**VO (anselm-threlkeld):** One rim, in one section, is a clock in its own right.
[beat 0.5] It is where we would now look first. [beat 1.0]

_Visual:_ beat 4 (scene `rim`): S13 opens out until one wall and its rim fill
the frame, the rim dimensioned at 0.19 mm; beside it a scale of the time the
pressure held, and on "clock" a reading line sweeps down the rim to its edge
and stops at 150 ms.

**VO:** The study is by Anselm Threlkeld and Brynjar Obiora. [beat 1.2]

_Visual:_ beat 5 (people): the two authors, then the close: the lockup.
