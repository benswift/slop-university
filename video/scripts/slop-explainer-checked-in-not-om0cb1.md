# Checked In, Not Parked, Explained

The research explainer of `slop-paper-an-instrument-validation-study-mee3k0`
(doi 10.5555/slop.mee3k0), a paper by Torun Ezeigwe and Marit Osayande of the
School of Continuous Improvement. Every number is the paper's: the six sites,
ten weeks, 6:00 to 19:00 window, five-minute bins and 38,412 bay-sessions are
its Method; the concordance figures (0.91 morning, 0.58 afternoon), the 8.8%
no-shows and the 47-minute mean release lag its Results; the per-site
afternoon-peak utilisation pairs (C 66 to 88, E 64 to 82, A 61 to 79, B 57 to
74, D 52 to 71, F 47 to 63) are Figure 2's plotted values, read from the PDF's
vector paths, inside the text's "15 to 22 percentage points"; the release-lag
boxes are Figure 3's geometry and the medians the text's 44 vs. 46 minutes.
Which bays hold a car on the way to each site's afternoon figure is drawn from
a seeded schedule; the grid settles only on Figure 2's counts. Ezeigwe's
closing line restates the abstract's conclusion in her own words; the last
line is the conclusion's own suggestion for future work.

## Key idea

A park-and-ride booking app counts a bay occupied from a check-in tap to a
check-out tap; checked against the sensors under every bay at six sites, it
agrees in the morning but by the afternoon reports every car park 15 to 22
points fuller than it is, because no-shows and late check-outs stay on the
books, waitlist or not.

## Script

**VO:** Six park-and-ride sites share one booking app. [beat 0.3] A commuter
reserves a numbered bay, and confirms it with a single tap. [beat 0.6]

_Visual:_ beat 0 (hero): the paper's hero under the scrim, with the title
block.

**VO:** From that tap, the app counts the bay as occupied, until a second tap
checks out. [beat 0.3] But a sensor in the ground under every bay can tell if a
car is really there. [beat 0.6]

_Visual:_ beat 1 (scene `bay`): three bays from above and a phone. A cursor
taps Check in on "tap" and bay 214 fills gold; the Check out button waits. On
"sensor" a coil draws on under each bay; on "car" a car pulls into 214 and its
coil lights. App and Sensor are labelled.

**VO (torun-ezeigwe):** We matched the two records over ten weeks of weekdays,
[beat 0.2] thirty-eight thousand four hundred and twelve reserved sessions,
five minutes at a time. [beat 0.6]

_Visual:_ beat 2 (scene `matched`): Ezeigwe's headshot and name; two strips of
five-minute bins from 06:00 to 19:00, App over Sensor, filling for one
session; the count runs to 38,412 reserved bay-sessions on "thirty-eight".

**VO:** Here is a working day at all six sites at once. [beat 0.3] Through the
morning, the app and the sensors agree. [beat 0.3] By the afternoon, they have
drifted apart. [beat 0.6]

_Visual:_ beat 3 (scene `sites`, the centrepiece, through line 5): six car
parks of a hundred bays, Site A to F, under one day bar. The day runs at all
six at once: cars arrive on gold bays, the morning band reads 0.91; through
the afternoon cars leave while their bays stay gold, and the afternoon band
reads 0.58 in gold.

**VO:** Look closer at one site. [beat 0.2] About one booking in eleven is a
no-show: [beat 0.1] checked in, never parked, and counted as occupied all day.
[beat 0.3] And when a car leaves, the check-out tap comes forty-seven minutes
later, on average. [beat 0.6]

_Visual:_ a cursor picks Site C, the widest gap, and it fills the frame. Two
bays run a day each against App and Sensor strips: the no-show's strip stays
gold with no car (8.8% of bookings); the second car leaves on "leaves", its
sensor drops, and the app's strip runs on 47 minutes to the check-out tap.

**VO:** At every site, the app reported a fuller car park than the sensors
found, [beat 0.2] by fifteen to twenty-two points at the afternoon peak.
[beat 0.8]

_Visual:_ Site C shrinks back into the grid, and the six re-sort by
app-reported utilisation (Figure 2's order); each panel shows its pair,
sensor-audited to app-reported, the app's figure in gold.

**VO (marit-osayande):** Two of our sites run a waiting list, so a commuter
there has a reason to release a bay promptly. [beat 0.3] It made no difference.
[beat 0.2] The median lag was forty-four minutes against forty-six. [beat 0.8]

_Visual:_ beat 4 (scene `waitlist`): Osayande's headshot and name; Figure 3's
two release-lag boxes, No waitlist and Waitlist site (the figure's own labels), drawn from the axis up,
side by side and level; the medians read 44 vs. 46 minutes.

**VO (torun-ezeigwe):** So the figures behind planning a bigger car park may
be counting bookings more closely than cars. [beat 1.0]

_Visual:_ beat 5 (quote, spoken): Ezeigwe's words over her portrait, lighting
as she says them.

**VO:** The authors suggest a next test: [beat 0.2] accept the check-out tap
only at the car park itself. [beat 1.2]

_Visual:_ beat 6 (people): the two authors; then the close: the lockup.
