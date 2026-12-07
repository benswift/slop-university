# Replan Fast, Commit Slowly, Explained

The research explainer of `slop-paper-how-often-a-jw8dzm` (doi
10.5555/slop.jw8dzm), the paper by Anneke Tolan, Mirela Hanke and Joost Nwosu
from the School of Emergent Priorities and the School of Continuous
Improvement. Every number is the paper's: the simulated means are Figure 1's
(the endpoints and the rule's range from Section 6.1), the hardware values
Table 1's. The corridor, the cost trace and the control panel are schematic.

## Key idea

A robot that replans its path more often also re-decides more often which side
of a walker to pass, so tracker noise makes it switch back and forth; a
commitment rule that changes side only on a 12 per cent cost advantage held
past a one-second dwell keeps reversals near 0.13 per pass at every
replanning rate, so the rate can be set for reaction time alone.

## Script

**VO:** A robot meets a walker in a narrow corridor. [beat 0.3] It has to pass
on one side or the other. [beat 0.8]

_Visual:_ beat 0 (hero): the paper's hero under the scrim, with the title block.

**VO:** Its planner redraws the path many times a second, [beat 0.2] and every
redraw decides the side again. [beat 0.8]

_Visual:_ beat 1 (scene `corridor`): the service corridor drawn top-down, the
robot, the walker and the inflated disc around them; the path draws on, the
replanning-rate panel ticks at 5 Hz, and the path flips side on "again".

**VO (anneke-tolan):** When the walker is near the centre line, both sides cost
almost the same. [beat 0.3] Noise in the tracker alone flips the choice, and the
robot weaves. [beat 0.8]

_Visual:_ beat 2 (scene `flip`): the same corridor; the walker slides to the
centre line, the cost difference traces out below, and each time it crosses
zero the path swaps side and the robot weaves.

**VO:** The team counted how often it switched back, in twenty-four
thousand simulated passes [beat 0.2] and four hundred and twelve passes by four
campus robots. [beat 0.6]

**VO:** As the replanning rate rose from half a hertz to twenty, [beat 0.2]
reversals per pass rose from zero point two one to three point one two.
[beat 0.8]

_Visual:_ beat 3 (scene `chart`, the centrepiece, over both lines): 24,000
passes as dots in twelve blocks of 2,000, one per rate and rule; the counts
land beside them. Then the ink blocks collapse into Figure 1's points and slide
out along the drawn axis, 0.5 Hz on "half" to 20 Hz on "twenty", with 0.21 and
3.12 labelled as they are said.

**VO (mirela-hanke):** So we added a commitment rule. [beat 0.2] The robot
changes side only when the other side is twelve per cent cheaper, [beat 0.2]
and only after it has held its side for a second. [beat 0.8]

_Visual:_ beat 4 (scene `rule`): back to the corridor and its trace. A cursor
switches the panel's commitment rule on, drags the threshold to 12% and the
dwell to 1.0 s; a gold band opens round zero and the same noise replays
without moving the path.

**VO:** Under the rule, reversals held near zero point one three per pass, at
every rate. [beat 0.8]

_Visual:_ beat 5 (scene `ruled`): cut back to the chart; the rule's gold points
drop in by each ink point, the stems draw between them, and the 20 Hz pair
lights with 0.13.

**VO (joost-nwosu):** On our robots at twenty hertz, median hesitation fell from
six point one seconds to one point one. [beat 0.3] The cost was three to four
centimetres of clearance when a walker crossed late. [beat 0.8]

_Visual:_ beat 6 (scene `hardware`): Table 1 as bars, hesitation and
clearance at 5 and 20 Hz with and without the rule; the 20 Hz hesitation pair
lights, then the clearance differences.

**VO:** Replanning often and changing sides often are separable. [beat 0.3] With
the rule in place, the rate can be set for reaction time alone. [beat 1.0]

_Visual:_ beat 7 (statement): the paper's conclusion, word for word, set in type,
"are separable." in gold; it holds into the last line until the authors arrive.

**VO:** Replan Fast, Commit Slowly is by Anneke Tolan, Mirela Hanke and Joost
Nwosu. [beat 1.0]

_Visual:_ beat 8 (people, from "Anneke"): the three authors, each as they are named; then the
close: the lockup.
