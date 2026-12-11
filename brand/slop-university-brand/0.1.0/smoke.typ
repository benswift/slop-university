// Smoke document for `make test`: every brand export a preset document
// leans on, compiled in the light and (with `--input theme=dark`) dark themes.
// A core rename or a token the brand layer no longer supplies fails here.
#import "@local/slop-university-brand:0.1.0": (
  slop, slop-back-cover, slop-categorical-auto, slop-highlight-card,
  slop-inline-figure, slop-lockup, slop-motto, slop-overlay-masthead,
  slop-qr-code, slop-thesis, slop-thesis-appendices,
  slop-thesis-backmatter, slop-thesis-declaration, slop-thesis-epigraph,
  slop-thesis-frontmatter, slop-thesis-mainmatter,
)

#set document(title: "Smoke test")

#show: slop-thesis.with(
  title: "A thesis for the smoke test",
  subtitle: "Every wrapper once",
  candidate: "A. Candidate",
  school: "School of Smoke",
  supervisors: ("A. Supervisor",),
  submitted: "January 2026",
)

#slop-thesis-frontmatter[
  = Declaration
  #slop-thesis-declaration(candidate: "A. Candidate", date: "1 January 2026")

  = Contents
  #outline(title: none, depth: 2)
]

#slop-thesis-mainmatter[
  = First chapter
  #slop-thesis-epigraph[#slop-motto][Motto]
  #lorem(40)

  == A section
  #lorem(30)

  #block(width: 100%, height: 5cm, fill: black, {
    slop-overlay-masthead(5cm)
    place(bottom + right, slop-lockup(height: 1cm))
  })

  #slop-inline-figure(
    rect(width: 100%, height: 3cm, fill: slop-categorical-auto.first()),
    caption: [A figure.],
  )
]

#slop-thesis-appendices[
  = First appendix
  #lorem(20)
]

#slop-thesis-backmatter[
  = Notes
  #lorem(20)
  #grid(
    columns: (1fr, 1fr),
    slop-highlight-card("flask", "Research")[A card.],
    slop-qr-code("https://slop.university"),
  )
]

#slop-back-cover()
