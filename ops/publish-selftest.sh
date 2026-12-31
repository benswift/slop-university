#!/usr/bin/env bash
# End-to-end self-test for the publish pipeline, against a throwaway clone.
#
# Usage: ops/publish-selftest.sh [--keep]
#
# Builds a fixture (a bare "origin" plus a working clone carrying the CURRENT
# working-tree state of ops/, canon/ and the publish skill), stands a fake agent
# in for the model, and drives every path that decides whether work ships:
# generate, claim, rebase, validate, pair, build, rescue, sweep, push.
#
# Why this exists. The pipeline is unattended, it pushes to a live site, and an
# edit to ops/ takes effect at the NEXT TICK with no deploy step --- so a
# mistake here is live within the hour and nobody is watching.
#
# The fixture is safe by construction: a clone has its own origin, so a push
# reaches only the fixture's bare repo, and publish-lib.sh's fixture guard
# refuses every bucket upload (the buckets are global; git is not).
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
# The ladder assessor's socials gate reads the live Bluesky feed; the fixture
# must not depend on the network, and fail-closed means "not due" anyway.
export SLOPU_ASSESS_NO_NETWORK=1
FIXTURE="$(mktemp -d -t slopu-selftest-XXXXXX)"
# mise won't load a config file in a new folder until it's trusted, and without
# it the uv shim fails.
export MISE_TRUSTED_CONFIG_PATHS="$FIXTURE"
KEEP=0
[ "${1:-}" = "--keep" ] && KEEP=1

PASS=0
FAIL=0
cleanup() {
  [ -n "${STUB_PID:-}" ] && kill "$STUB_PID" 2>/dev/null
  if [ "$KEEP" = 1 ]; then
    echo "fixture kept at ${FIXTURE}"
  else
    # The fixture registers worktrees in its own clone only, so a plain rm is
    # enough; nothing points back at the real checkout.
    rm -rf "$FIXTURE"
  fi
  echo
  echo "passed: ${PASS}  failed: ${FAIL}"
  [ "$FAIL" -eq 0 ]
}
trap cleanup EXIT

check() {
  local label="$1" expected="$2" actual="$3"
  if [ "$expected" = "$actual" ]; then
    printf '  ok   %s\n' "$label"
    PASS=$((PASS + 1))
  else
    printf '  FAIL %s\n       expected: %s\n       actual:   %s\n' "$label" "$expected" "$actual"
    FAIL=$((FAIL + 1))
  fi
}

# The RESULT= line is the pipeline's own contract with systemd and the on-call
# todo, so asserting on its token is asserting on the thing that actually
# reaches a human.
outcome() { sed -n 's/^RESULT=\([a-z-]*\) .*/\1/p' | tail -1; }

echo "building fixture in ${FIXTURE}"
git -C "$REPO_ROOT" clone --quiet --bare . "${FIXTURE}/origin.git"
git clone --quiet "${FIXTURE}/origin.git" "${FIXTURE}/repo"
REPO="${FIXTURE}/repo"
git -C "$REPO" config user.email ben@benswift.me
git -C "$REPO" config user.name "Ben Swift"

# Carry the working tree's current version of everything under test, so the
# self-test checks what is about to be committed rather than what already was.
for f in ops/publish-lib.sh ops/publish-generate.sh ops/publish-land.sh \
         ops/check-output-quality.py ops/check-recent-language.py ops/draw-axes.py \
         ops/check-table-fit.py \
         ops/encode-images.py ops/select-preset.sh ops/topic-claim.py \
         ops/assess-ladder.py ops/run-usage.py ops/pick-explainer.py bin/slopu \
         ops/subject-primer.py canon/subjects.tsv \
         ops/topic-neighbours.py ops/verify-site.sh \
         ops/post-to-bluesky.py ops/post-to-linkedin.py \
         ops/sync-atproto.py website/src/lib/atproto.json \
         mise.toml mise.land.toml \
         canon/axes.yml canon/burnt-shapes.yml skills/publish/SKILL.md \
         skills/from-preset/presets/*.md; do
  mkdir -p "$(dirname "${REPO}/${f}")"
  cp "${REPO_ROOT}/${f}" "${REPO}/${f}"
done
chmod +x "${REPO}"/ops/*.sh "${REPO}"/ops/*.py "${REPO}"/bin/slopu
git -C "$REPO" add -A
git -C "$REPO" commit -q --allow-empty -m "selftest: carry the working tree into the fixture"
git -C "$REPO" push -q origin main

# --- Stand-ins for the model. Each writes only its own new files, which is the
# property that makes concurrent 2A slots safe in the first place.
cat > "${FIXTURE}/agent-good" <<'AGENT'
#!/usr/bin/env bash
set -euo pipefail
SLUG="probe-$$"
STAGING="${SLOPU_PENDING_DIR:-$(git rev-parse --show-toplevel)/data/pending-uploads}"
cat > "website/src/content/news/2026-08-26-${SLUG}.md" <<MD
---
title: "Probe ${SLUG}"
date: 2026-08-26
summary: a disjoint-file candidate standing in for a real publish action
hero:
  width: 2752
  height: 1536
---

Body text.
MD
git add "website/src/content/news/2026-08-26-${SLUG}.md"
git commit -qm "publish: news — ${SLUG}"
mkdir -p "${STAGING}/img/heroes/news" "${STAGING}/img/og/news"
: > "${STAGING}/img/heroes/news/2026-08-26-${SLUG}-800.avif"
: > "${STAGING}/img/og/news/2026-08-26-${SLUG}.jpg"
AGENT

# Commits a news post but stages no hero: the pairing invariant's whole point.
cat > "${FIXTURE}/agent-noassets" <<'AGENT'
#!/usr/bin/env bash
set -euo pipefail
SLUG="bare-$$"
cat > "website/src/content/news/2026-08-26-${SLUG}.md" <<MD
---
title: "Bare ${SLUG}"
date: 2026-08-26
summary: a news post whose hero was never staged
hero:
  width: 2752
  height: 1536
---

Body text.
MD
git add "website/src/content/news/2026-08-26-${SLUG}.md"
git commit -qm "publish: news — ${SLUG}"
AGENT

# Touches a path the allowlist forbids AND breaks the build, so the outcome
# token proves which gate spoke first.
cat > "${FIXTURE}/agent-forbidden" <<'AGENT'
#!/usr/bin/env bash
set -euo pipefail
echo "# tampered" >> website/astro.config.mjs
git add website/astro.config.mjs
git commit -qm "publish: news — innocuous subject"
AGENT

# Exits clean having done nothing --- what an agent that stopped to ask the
# operator a question looks like from out here.
cat > "${FIXTURE}/agent-nothing" <<'AGENT'
#!/usr/bin/env bash
set -euo pipefail
echo "I have hit a contradiction and would like to ask you which way to go."
AGENT

# Stages a paired but visibly collapsed paper. This gets past the asset check,
# proving the page-flow gate has its own place in the wrapper.
cat > "${FIXTURE}/agent-sparse" <<'AGENT'
#!/usr/bin/env bash
set -euo pipefail
ID="slop-paper-sparse-$$"
STAGING="${SLOPU_PENDING_DIR:-$(git rev-parse --show-toplevel)/data/pending-uploads}"
cat > "/tmp/${ID}.typ" <<'TYP'
#set page(paper: "a4", margin: 1.4cm)
= A stranded final page
#for word in range(900) [substantive ]
#pagebreak()
Only one short paragraph made it onto this page.
TYP
mkdir -p "$STAGING" "${STAGING}/img/thumbs" "${STAGING}/img/heroes/outputs" "${STAGING}/img/og/outputs"
typst compile "/tmp/${ID}.typ" "${STAGING}/${ID}.pdf"
: > "${STAGING}/img/thumbs/${ID}-400.avif"
: > "${STAGING}/img/heroes/outputs/${ID}-800.avif"
: > "${STAGING}/img/og/outputs/${ID}.jpg"
cat > "website/src/content/outputs/${ID}.yml" <<YML
title: A stranded final page
authors: []
preset: paper
school: School of Continuous Improvement
date: 2026-08-26
doi: 10.5555/slop.sparse
summary: A fixture for the final-content-page quality gate.
topic: Test the quality gate
pages: 1
version: "1.0"
YML
git add "website/src/content/outputs/${ID}.yml"
git commit -qm "publish: sparse output fixture"
AGENT

# A 2V run: an explainer's outputs and videos entries, its sources under
# video/, the encodes its videos entry names, and the review templated.py
# stages. FAKE_REVIEW=fail stages a failed review, FAKE_REVIEW=stale a passing
# review of another spec. Records whether the ElevenLabs key reached it, since
# voicing and the transcript check both need it.
cat > "${FIXTURE}/agent-video" <<'AGENT'
#!/usr/bin/env bash
set -euo pipefail
SEED="$(printf '%06d' $$ | tail -c 6)"
ID="slop-explainer-probe-${SEED}"
STAGING="${SLOPU_PENDING_DIR:?}"
[ -n "${ELEVENLABS_API_KEY:-}" ] && echo 1 > data/agent-saw-elevenlabs || echo 0 > data/agent-saw-elevenlabs
SRC=slop-explainer-a-good-drying-8wnbxm
sed -e "s/^title: .*/title: Probe ${SEED}, Explained/" -e "s|^doi: .*|doi: 10.5555/slop.${SEED}|" \
  "website/src/content/outputs/${SRC}.yml" > "website/src/content/outputs/${ID}.yml"
cat > "website/src/content/videos/${ID}.yml" <<YML
title: Probe ${SEED}, Explained
signage:
  landscape: ${ID}-0123456789.mp4
web:
  landscape:
    video: ${ID}-web-0123456789.mp4
    cover: ${ID}-cover-0123456789.jpg
YML
mkdir -p "video/${ID}"
cp "video/${SRC}/spec.json" "video/${SRC}/timing.json" "video/${ID}/"
cp "video/scripts/${SRC}.md" "video/scripts/${ID}.md"
git add "website/src/content/outputs/${ID}.yml" "website/src/content/videos/${ID}.yml" \
  "video/${ID}" "video/scripts/${ID}.md"
git commit -qm "publish: video-explainer — Probe ${SEED}, Explained (10.5555/slop.${SEED})"
mkdir -p "${STAGING}/review" "${STAGING}/img/thumbs" "${STAGING}/img/heroes/outputs" "${STAGING}/img/og/outputs"
for f in "${ID}-0123456789.mp4" "${ID}-web-0123456789.mp4" "${ID}-cover-0123456789.jpg"; do : > "${STAGING}/${f}"; done
: > "${STAGING}/img/thumbs/${ID}-320.avif"
: > "${STAGING}/img/heroes/outputs/${ID}-800.avif"
: > "${STAGING}/img/og/outputs/${ID}.jpg"
: > "${STAGING}/review/${ID}-draft.mp4"
spec_sha="$(sha256sum < "video/${ID}/spec.json" | cut -d' ' -f1)"
[ "${FAKE_REVIEW:-}" = stale ] && spec_sha="$(echo stale | sha256sum | cut -d' ' -f1)"
jq -n --arg id "$ID" --argjson pass "$([ "${FAKE_REVIEW:-}" = fail ] && echo false || echo true)" \
  --arg spec "$spec_sha" --arg timing "$(sha256sum < "video/${ID}/timing.json" | cut -d' ' -f1)" \
  '{id: $id, pass: $pass, failed: (if $pass then [] else ["tails"] end), inputs: {"spec.json": $spec, "timing.json": $timing}}' \
  > "${STAGING}/review/review.json"
AGENT

# A run on another rung that writes under video/: the video allowlist is a
# video candidate's alone.
cat > "${FIXTURE}/agent-strays-into-video" <<'AGENT'
#!/usr/bin/env bash
set -euo pipefail
cp video/scripts/slop-explainer-a-good-drying-8wnbxm.md video/scripts/slop-explainer-stray-000000.md
git add video/scripts/slop-explainer-stray-000000.md
git commit -qm "publish: news — a run that wandered into video/"
AGENT

# Stages a LinkedIn post and commits nothing (a 2G tick), and records how many
# posting and upload keys it has, itself and through mise.
cat > "${FIXTURE}/agent-socials" <<'AGENT'
#!/usr/bin/env bash
set -euo pipefail
KEYS='^SLOPU_(TOKEN|LINKEDIN_WEBHOOK|S3_|IMG_)'
env | grep -cE "$KEYS" > data/agent-land-keys || true
{ mise exec -- env || echo SLOPU_TOKEN=mise-failed; } | grep -cE "$KEYS" > data/agent-land-keys-via-mise || true
printf '%s' '{"text":"Staged by the self-test.","link":"https://slop.university","subject":"institution"}' \
  > data/pending-linkedin-post.json
AGENT

# A human pushes to origin main while the agent is mid-generation. Their commit
# touches a file no agent ever writes, so the only question is whether the
# lander replays the agent's work onto it or throws the candidate away.
cat > "${FIXTURE}/human-push" <<'HUMAN'
#!/usr/bin/env bash
set -euo pipefail
SCRATCH="$(mktemp -d)"
git clone -q "$(git remote get-url origin)" "${SCRATCH}/human"
git -C "${SCRATCH}/human" config user.email ben@benswift.me
git -C "${SCRATCH}/human" config user.name "Ben Swift"
echo "bumped $$ $RANDOM" >> "${SCRATCH}/human/${1:-README.md}"
git -C "${SCRATCH}/human" add -A
git -C "${SCRATCH}/human" commit -qm "deps: a human bump landing mid-run"
git -C "${SCRATCH}/human" push -q origin main
rm -rf "$SCRATCH"
HUMAN

cat > "${FIXTURE}/agent-good-pushed" <<'AGENT'
#!/usr/bin/env bash
set -euo pipefail
"$(dirname "$0")/human-push"
exec "$(dirname "$0")/agent-good"
AGENT

# The human commit and the agent's commit write the same new file with
# different content: a real conflict, which must be rescued rather than guessed.
cat > "${FIXTURE}/agent-good-conflict" <<'AGENT'
#!/usr/bin/env bash
set -euo pipefail
"$(dirname "$0")/human-push" website/src/content/news/2026-08-26-collision.md
cat > website/src/content/news/2026-08-26-collision.md <<MD
---
title: "Collision"
date: 2026-08-26
summary: the agent's version of a file a human also wrote
hero:
  width: 2752
  height: 1536
---

Body text.
MD
git add website/src/content/news/2026-08-26-collision.md
git commit -qm "publish: news — collision"
AGENT

chmod +x "${FIXTURE}"/agent-* "${FIXTURE}/human-push"

echo
echo "document quality helpers"
quality() { # quality <preset> <pdf>
  ( "${REPO}/ops/check-output-quality.py" --preset "$1" "$2" >/dev/null 2>&1 ); echo $?
}

# <name> <pages> <heading-or-empty>: a document whose PENULTIMATE page (the one
# a booklet is judged on) carries a short closing block reaching a bit under
# half the page, optionally under a section heading. At two pages the same block
# is the final page, which is what a paper is judged on.
fixture() {
  { echo '#set page(paper: "a4", margin: 1.4cm)'
    echo '#set text(size: 10pt)'
    echo '#for word in range(420) [substantive ]'
    echo '#pagebreak()'
    if [ -n "$3" ]; then echo "#text(size: 20pt)[$3]"; fi
    echo '#for word in range(12) [a closing line of ordinary prose ]'
    echo '#place(top + left, dy: 45%, [The last line of the closing block.])'
    if [ "$2" = 3 ]; then echo '#pagebreak()'; echo 'Back cover.'; fi
  } > "${FIXTURE}/${1}.typ"
  typst compile "${FIXTURE}/${1}.typ" "${FIXTURE}/${1}.pdf"
}

cat > "${FIXTURE}/dense.typ" <<'TYP'
#set page(paper: "a4", margin: 1cm)
#for word in range(130) [substantive ]
#place(top + left, dy: 72%, [A final substantive line near the foot of the content area.])
TYP
typst compile "${FIXTURE}/dense.typ" "${FIXTURE}/dense.pdf"
check "a substantially filled final page passes" 0 "$(quality paper "${FIXTURE}/dense.pdf")"

# The calibration that keeps the gate off the published corpus. A booklet page
# is one full-width column, so a heading-less half page is a visible hole; the
# same page under a closing section heading is an ordinary sign-off. A paper
# page is two columns and the measure only sees the deeper one, so references
# stopping part-way down the left column --- which every real paper does --- has
# to pass. Get either bar wrong and the gate rescues a quarter of the corpus.
fixture closing-spill 3 ""
fixture closing-section 3 "With thanks"
fixture part-column 2 ""
check "a booklet's heading-less half page is a spill, and fails" 1 \
  "$(quality strategy "${FIXTURE}/closing-spill.pdf")"
check "...but the same page under a closing heading passes" 0 \
  "$(quality strategy "${FIXTURE}/closing-section.pdf")"
check "a paper's part-column of references passes" 0 \
  "$(quality paper "${FIXTURE}/part-column.pdf")"
check "a poster format is out of scope, not a failure" 0 \
  "$(quality research-poster "${FIXTURE}/part-column.pdf")"

# The audit's whole value is telling a scaffold that has stopped rotating apart
# from the blueprint's own furniture. Four references: one label and sentence
# frame shared by two of them (a drifting scaffold), another shared by all four
# (the template speaking, and not this run's to rewrite).
language() { # language <name> <section-label>
  { echo "= $2"
    echo "This programme will continue to map ordinary conduct through a calibrated institutional lens."
    echo
    echo "= Office of Research Outputs"
    echo "The University publishes each instrument alongside the rule it is meant to inform."
  } > "${FIXTURE}/${1}.typ"
  typst compile "${FIXTURE}/${1}.typ" "${FIXTURE}/${1}.pdf"
}
language language "Capability pathways"
language language-a "Capability pathways"
language language-b "Capability pathways"
language language-c "Adjacent provisions"
language language-d "Distinct provisions"
LANGUAGE_REPORT="$("${REPO}/ops/check-recent-language.py" --preset paper \
  --reference "${FIXTURE}/language-a.pdf" --reference "${FIXTURE}/language-b.pdf" \
  --reference "${FIXTURE}/language-c.pdf" --reference "${FIXTURE}/language-d.pdf" \
  "${FIXTURE}/language.pdf")"
# under <heading> <needle>: is the needle listed beneath that report heading?
under() {
  awk -v head="$1" '$0 ~ head {inside=1; next} /^[^ ]/ {inside=0} inside' \
    <<< "$LANGUAGE_REPORT" | grep -q "$2" && echo yes || echo no
}
check "the corpus audit spots a repeated section label" yes \
  "$(grep -q 'Repeated non-fixed section labels' <<< "$LANGUAGE_REPORT" && echo yes || echo no)"
check "...naming the drifting label, not the standing one" yes \
  "$(under 'Repeated non-fixed' 'Capability pathways')"
check "...and files the template's own furniture separately" yes \
  "$(under 'Standing furniture' 'Office of Research Outputs')"
check "...which is not mistaken for a drifting scaffold" no \
  "$(under 'Repeated non-fixed' 'Office of Research Outputs')"
check "the corpus audit spots a repeated sentence frame" yes \
  "$(grep -q 'Repeated six-word sentence openings' <<< "$LANGUAGE_REPORT" && echo yes || echo no)"

gen() { # gen <slot> <agent>
  ( cd "$REPO" && SLOPU_PROJECT_DIR="$REPO" SLOPU_AGENT_RUN="${FIXTURE}/agent-$2" \
      ./ops/publish-generate.sh "$1" 2>&1 ) | outcome
}
land() { # land [args...]
  ( cd "$REPO" && SLOPU_PROJECT_DIR="$REPO" SLOPU_PRESS_WORKTREE="${FIXTURE}/press" \
      ./ops/publish-land.sh "$@" 2>&1 ) | outcome
}
log_has() { grep -q "$1" "${REPO}"/logs/publish-*.log && echo yes || echo no; }

echo
echo "generate + land"
check "a generator produces a candidate"            candidate    "$(gen 2 good)"
check "the lander lands it"                         published    "$(land)"
check "...and refuses to sync the live ATproto account" yes "$(log_has 'refusing to sync ATproto')"
check "the ATproto rkey vectors agree, offline" "rkey vectors agree" \
  "$(cd "$REPO" && uv run ops/sync-atproto.py --root "$REPO" --check-vectors 2>/dev/null)"
check "an empty queue is idle, not an error"        idle         "$(land)"

echo
echo "concurrency"
gen 2 good > /dev/null; gen 3 good > /dev/null
check "two disjoint candidates: first lands"        published    "$(land)"
check "two disjoint candidates: second lands"       published    "$(land)"

echo
echo "the queue never blocks"
gen 2 forbidden > /dev/null
gen 3 good > /dev/null
check "a forbidden path is a VALIDATION failure"    validation-failure "$(land)"
check "...and the good candidate behind it lands"   published    "$(land)"
gen 2 noassets > /dev/null
gen 3 good > /dev/null
check "an entry with no staged assets is rescued"   rescued-pairing "$(land)"
check "...and the queue keeps moving"               published    "$(land)"
gen 2 sparse > /dev/null
gen 3 good > /dev/null
check "a sparse final content page is rescued"      rescued-quality "$(land)"
check "...and the log names the collapsed final page" yes "$(log_has 'underfilled final content page')"
check "...and a quality failure does not block the queue" published "$(land)"

echo
echo "sweeper"
git -C "$REPO" branch press-gen-20260101T000000Z-slot9 main
mkdir -p "${REPO}/data/pending-uploads/20260101T000000Z-slot9"
land --sweep-only > /dev/null
check "an abandoned candidate is expired" "" \
  "$(git -C "$REPO" branch --list 'press-gen-20260101T000000Z-slot9' | tr -d ' +*')"
gen 2 good > /dev/null
check "a fresh candidate is NOT swept" "press-gen" \
  "$(git -C "$REPO" for-each-ref --format='%(refname:short)' 'refs/heads/press-gen-*' | head -1 | cut -d- -f1-2)"
check "an overdue queue reaches a human" stale-queue \
  "$( ( cd "$REPO" && SLOPU_PROJECT_DIR="$REPO" SLOPU_PRESS_WORKTREE="${FIXTURE}/press" \
        SLOPU_CANDIDATE_STALE_MINUTES=0 ./ops/publish-land.sh --sweep-only 2>&1 ) | outcome )"
land > /dev/null

echo
echo "dry run"
gen 2 good > /dev/null
check "a dry run passes every gate and ships nothing" dry-run-ok "$(land --dry-run)"
BEFORE="$(git -C "$REPO" rev-parse origin/main)"
check "...and origin did not move" "$BEFORE" "$(git -C "$REPO" fetch -q origin && git -C "$REPO" rev-parse origin/main)"
rm -f "${REPO}"/data/candidates/*.dryrun

echo
echo "a lost slot"
check "a generator that does nothing is a lost slot, not a success" no-op "$(gen 1 nothing)"
check "...and exits non-zero, so it cannot clear the on-call todo" 6 \
  "$( ( cd "$REPO" && SLOPU_PROJECT_DIR="$REPO" \
        SLOPU_AGENT_RUN="${FIXTURE}/agent-nothing" ./ops/publish-generate.sh 1 >/dev/null 2>&1 ); echo $? )"

echo
echo "the thesis slot"
check "a thesis run is a generator candidate like any other" candidate "$(gen thesis good)"
check "...composed as rung 2T"                      yes          "$(log_has 'assessed action: 2T')"
check "...with a drawn school and supervisors"      yes          "$(log_has 'primary supervisor:')"
check "...and the lander lands it"                  published    "$(land)"
check "a further thesis slot is a thesis run too"   candidate    "$(gen thesis2 good)"
check "...in its own worktree"                      yes          "$([ -d "${REPO}/../slop-university-gen-thesis2" ] && echo yes || echo no)"
check "...and the lander lands it"                  published    "$(land)"
echo "half an admission" >> "${REPO}/../slop-university-gen-thesis2/canon/roster.yml"
check "a thesis slot will not reset an unfinished thesis" unfinished-thesis "$(gen thesis2 good)"
check "...and leaves the work where it was"         yes \
  "$(grep -q 'half an admission' "${REPO}/../slop-university-gen-thesis2/canon/roster.yml" && echo yes || echo no)"
git -C "${REPO}/../slop-university-gen-thesis2" checkout -q -- canon/roster.yml
check "a malformed thesis slot is refused"          2 \
  "$( ( cd "$REPO" && SLOPU_PROJECT_DIR="$REPO" ./ops/publish-generate.sh thesis-2 >/dev/null 2>&1 ); echo $? )"

echo
echo "the video slot"
held() { ls "${REPO}"/data/candidates/*-slotvideo.held 2>/dev/null | head -1 | xargs -r basename | sed 's/\.held$//'; }
check "a video run is a held candidate"             held         "$(gen video video)"
check "...composed as rung 2V"                      yes          "$(log_has 'assessed action: 2V')"
check "...of an output the picker drew"             yes          "$(log_has 'action params: {"output":"slop-')"
check "...and the agent had the ElevenLabs key"     1            "$(cat "${REPO}/data/agent-saw-elevenlabs")"
check "the lander leaves a held candidate alone"    idle         "$(land)"
( cd "$REPO" && SLOPU_PROJECT_DIR="$REPO" SLOPU_PRESS_WORKTREE="${FIXTURE}/press" \
    SLOPU_CANDIDATE_ABANDON_MINUTES=0 SLOPU_CANDIDATE_STALE_MINUTES=0 ./ops/publish-land.sh --sweep-only >/dev/null 2>&1 ) || true
check "...and so does the sweeper"                  yes \
  "$(git -C "$REPO" show-ref --verify --quiet "refs/heads/press-gen-$(held)" && echo yes || echo no)"
( cd "$REPO" && bin/slopu held ) > "${FIXTURE}/held.out" 2>&1 || true
check "slopu held lists its draft"                  yes \
  "$(grep -q 'review/slop-explainer-probe-.*-draft.mp4' "${FIXTURE}/held.out" && echo yes || echo no)"
( cd "$REPO" && bin/slopu approve "$(held)" >/dev/null )
check "an approved video lands"                     published    "$(land)"
check "...past the video review gate"               yes          "$(log_has 'video review passed for slop-explainer-probe-')"
check "...with its sources under video/"            yes \
  "$(git -C "$REPO" fetch -q origin && git -C "$REPO" ls-tree -r --name-only origin/main video/scripts | grep -q 'slop-explainer-probe-' && echo yes || echo no)"
mkdir -p "${FIXTURE}/staged/review"
: > "${FIXTURE}/staged/encode-0123456789.mp4"
: > "${FIXTURE}/staged/review/x-draft.mp4"
check "a draft under review/ is never bound for the bucket" "${FIXTURE}/staged/encode-0123456789.mp4" \
  "$( ( PROJECT_DIR="$REPO_ROOT" LOG_FILE=/dev/null; source "${REPO_ROOT}/ops/publish-lib.sh"
        collect_staged_files "${FIXTURE}/staged"; echo "${STAGED_FILES[*]}" ) )"
check "a failed review is rescued, not landed"      rescued-review \
  "$( ( cd "$REPO" && SLOPU_PROJECT_DIR="$REPO" SLOPU_AGENT_RUN="${FIXTURE}/agent-video" SLOPU_VIDEO_HOLD=0 \
        FAKE_REVIEW=fail ./ops/publish-generate.sh video >/dev/null 2>&1 ); land )"
check "a review of another spec is rescued too"     rescued-review \
  "$( ( cd "$REPO" && SLOPU_PROJECT_DIR="$REPO" SLOPU_AGENT_RUN="${FIXTURE}/agent-video" SLOPU_VIDEO_HOLD=0 \
        FAKE_REVIEW=stale ./ops/publish-generate.sh video >/dev/null 2>&1 ); land )"
gen 2 strays-into-video > /dev/null
check "another rung may not write under video/"     validation-failure "$(land)"

echo
echo "the sweeper leaves a slot that still holds its lock"
git -C "$REPO" branch press-gen-20260101T000000Z-slot8 main
flock "${REPO}/data/publish-gen-8.lock" sleep 6 &
HOLDER=$!
sleep 1
land --sweep-only > /dev/null
check "a held slot is in flight, not abandoned" "press-gen-20260101T000000Z-slot8" \
  "$(git -C "$REPO" branch --list 'press-gen-20260101T000000Z-slot8' | tr -d ' +*')"
wait "$HOLDER"
land --sweep-only > /dev/null
check "...and is expired once the lock is released" "" \
  "$(git -C "$REPO" branch --list 'press-gen-20260101T000000Z-slot8' | tr -d ' +*')"

echo
echo "candidate markers"
gen thesis3 good > /dev/null
check "a thesis marker is valid JSON" thesis3 \
  "$(jq -r .slot "${REPO}"/data/candidates/*-slotthesis3.json 2>/dev/null || echo invalid)"
land > /dev/null

# Last of the landings: the conflict case leaves origin with a news file that
# has no frontmatter, so no later candidate could pass the build.
echo
echo "the lander rebases onto a base that moved mid-run"
gen 2 good-pushed > /dev/null
check "a human push during generation does not cost the candidate" published "$(land)"
RESCUES_BEFORE="$(git -C "$REPO" branch --list 'publish-rescue/*' | wc -l | tr -d ' ')"
gen 2 good-conflict > /dev/null
check "a real conflict is rescued, not guessed at"  rescued-conflict "$(land)"
check "...onto a rescue branch"                     "$((RESCUES_BEFORE + 1))" \
  "$(git -C "$REPO" branch --list 'publish-rescue/*' | wc -l | tr -d ' ')"
check "...and origin kept the human's version"      yes \
  "$(git -C "$REPO" fetch -q origin && git -C "$REPO" show origin/main:website/src/content/news/2026-08-26-collision.md | grep -q bumped && echo yes || echo no)"


# --- The author draw against the preset it is drawing for. impact-report is
# the School of Continuous Improvement's report about itself; a lead from
# anywhere else is a contradiction the agent can only stop and ask about.
echo
echo "preset-constrained attribution"
draw_school() { # <preset-args...>
  ( cd "$REPO" && ./ops/draw-axes.py --json "$@" ) \
    | python3 -c 'import json,sys; print(json.load(sys.stdin)["school"])'
}
SCHOOLS="$(for _ in 1 2 3 4 5 6 7 8; do draw_school --preset impact-report; done | sort -u)"
check "impact-report always leads from its own school" "School of Continuous Improvement" "$SCHOOLS"
# The draw favours schools with few outputs, so one of them can win most draws:
# keep drawing until two differ.
draws_freely() { # draws_freely <preset>
  local first _
  first="$(draw_school --preset "$1")"
  for _ in $(seq 60); do
    [ "$(draw_school --preset "$1")" = "$first" ] || { echo ok; return; }
  done
  echo "only ${first} in 61 draws"
}
check "a preset that fixes no school still draws freely" ok "$(draws_freely paper)"
check "a misspelt preset fails loudly rather than drawing unconstrained" 1 \
  "$( ( cd "$REPO" && ./ops/draw-axes.py --json --preset no-such-preset >/dev/null 2>&1 ); echo $? )"

# Every preset the roll can actually produce, because the draw now READS the
# blueprint and a blueprint is a human document. marketing-poster's description
# has a colon inside a plain scalar; parsing the frontmatter rather than
# scanning it for one key made that preset's every tick a crash, at a tenth of
# all rolls. A per-preset smoke is the only check that sees that class of thing.
check "every preset in the registry draws" "" \
  "$( for b in "${REPO}"/skills/from-preset/presets/*.md; do
        name="$(basename "$b" .md)"
        [ "$name" = README ] && continue
        ( cd "$REPO" && ./ops/draw-axes.py --json --preset "$name" >/dev/null 2>&1 ) || echo "$name"
      done )"

# --- The credit/limit classifiers, against captured evidence rather than a
# live account. This is the one part of the wrapper whose failure mode is
# silent: a misclassified limit reports as a failed generation, the retry that
# would have rescued the tick never fires, and the pipeline keeps ticking
# green-ish while publishing nothing. The fixtures below are real records.
echo
echo "credit classifiers"

# Runs one predicate against a fixture file, in a subshell so publish-lib.sh's
# globals never leak into this harness. Echoes yes/no.
classify() { # <agent-out fixture> <predicate>
  (
    set +e
    PROJECT_DIR="$REPO_ROOT" LOG_FILE=/dev/null
    # shellcheck source=ops/publish-lib.sh
    source "${REPO_ROOT}/ops/publish-lib.sh"
    AGENT_OUT="$1"
    if "$2"; then echo yes; else echo no; fi
  )
}

CLS="${FIXTURE}/classifiers"
mkdir -p "$CLS"

printf 'error: expected semicolon\ntypst compile failed\n' > "${CLS}/typst.out"
printf "You're out of usage credits\n" > "${CLS}/claude.out"
# The Claude subscription's weekly-limit wording, verbatim.
printf "You've hit your weekly limit \xc2\xb7 resets Aug 25, 2am (Australia/Melbourne)\n" > "${CLS}/weekly.out"

check "a typst error is not out of credits" no "$(classify "${CLS}/typst.out" credits_exhausted)"
check "a Claude exhaustion is out of credits" yes "$(classify "${CLS}/claude.out" credits_exhausted)"
check "...but not hard exhaustion, so the model retry still fires" no \
  "$(classify "${CLS}/claude.out" credits_hard_exhausted)"
check "...and is not mistaken for a dead credential" no "$(classify "${CLS}/claude.out" agent_auth_failed)"
check "a Claude WEEKLY limit is out of credits" yes "$(classify "${CLS}/weekly.out" credits_exhausted)"
check "...and is hard exhaustion: it resets in a week, not an hour" yes \
  "$(classify "${CLS}/weekly.out" credits_hard_exhausted)"

# --- The staged social posts. LinkedIn is exercised end-to-end against a stub
# standing in for the Make webhook, which answers with the status in
# stub-status and appends every request it receives to stub-requests.jsonl.
echo
echo "social posts"
cat > "${FIXTURE}/stub-webhook.py" <<'STUB'
import http.server, json, pathlib, sys
here = pathlib.Path(sys.argv[1])
class Hook(http.server.BaseHTTPRequestHandler):
    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        with (here / "stub-requests.jsonl").open("a") as f:
            f.write(json.dumps({"key": self.headers.get("x-make-apikey"), "body": body}) + "\n")
        status = int((here / "stub-status").read_text())
        self.send_response(status)
        self.end_headers()
        self.wfile.write(b"Accepted" if status == 200 else b"There is no scenario listening for this webhook.")
    def log_message(self, *args):
        pass
server = http.server.HTTPServer(("127.0.0.1", 0), Hook)
(here / "stub-port").write_text(str(server.server_address[1]))
server.serve_forever()
STUB
echo 200 > "${FIXTURE}/stub-status"
python3 "${FIXTURE}/stub-webhook.py" "$FIXTURE" & STUB_PID=$!
for _ in $(seq 50); do [ -s "${FIXTURE}/stub-port" ] && break; sleep 0.1; done
SLOPU_SELFTEST_LINKEDIN_WEBHOOK="http://127.0.0.1:$(cat "${FIXTURE}/stub-port")/hook"
export SLOPU_SELFTEST_LINKEDIN_WEBHOOK
requests() { cat "${FIXTURE}/stub-requests.jsonl" 2>/dev/null | wc -l | tr -d ' '; }
staged() { [ -f "${REPO}/data/$1" ] && echo staged || echo cleared; }

check "a generator that only stages a post hands it to the lander" staged-post "$(gen 1 socials)"
check "...and the agent never had the posting or upload keys" 0 "$(cat "${REPO}/data/agent-land-keys")"
check "...nor got them through mise" 0 "$(cat "${REPO}/data/agent-land-keys-via-mise")"
check "...while the commands that post and upload do get them" yes \
  "$( ( PROJECT_DIR="$REPO_ROOT" LOG_FILE=/dev/null; source "${REPO_ROOT}/ops/publish-lib.sh"
        with_land_keys sh -c '[ -n "$SLOPU_TOKEN" ] && [ -n "$SLOPU_S3_SECRET_ACCESS_KEY" ] && echo yes || echo no' ) )"
rm -f "${REPO}/data/pending-linkedin-post.json"

printf '%s' '{"text":"Bluesky copy."}' > "${REPO}/data/pending-post.json"
printf '%s' '{"text":"LinkedIn copy.","link":"https://slop.university"}' > "${REPO}/data/pending-linkedin-post.json"
echo 410 > "${FIXTURE}/stub-status"
check "a relay that refuses the post is not a posted tick" idle "$(land)"
check "...and leaves the LinkedIn post staged for retry" staged "$(staged pending-linkedin-post.json)"
echo 200 > "${FIXTURE}/stub-status"
check "the retry posts once the relay accepts" posted "$(land)"
check "...and clears the LinkedIn post" cleared "$(staged pending-linkedin-post.json)"
check "...while a fixture never posts to Bluesky" staged "$(staged pending-post.json)"
check "...and says so in the log" yes "$(log_has 'refusing to run post-to-bluesky.py')"
check "...having sent the key, with the link inside the text" \
  "selftest|LinkedIn copy.  https://slop.university" \
  "$(tail -1 "${FIXTURE}/stub-requests.jsonl" | python3 -c 'import json,sys; r=json.load(sys.stdin); print(r["key"] + "|" + r["body"]["text"].replace("\n", " "))')"
BEFORE_REQUESTS="$(requests)"
printf '%s' '{"text":"LinkedIn copy.","link":"https://slop.university"}' > "${REPO}/data/pending-linkedin-post.json"
check "a re-staged identical post is deduped from the ledger" posted "$(land)"
check "...without reaching the relay again" "$BEFORE_REQUESTS" "$(requests)"
rm -f "${REPO}"/data/pending-post.json "${REPO}"/data/pending-linkedin-post.json

# A post its poster can never accept is quarantined, not retried every tick.
# Each poster is run directly on the bad inputs, without credentials, so a
# refusal that isn't a rejection surfaces as exit 1 rather than as the network.
poster_exit() { # poster_exit <poster> <file-contents>
  printf '%s' "$2" > "${FIXTURE}/staged.json"
  ( cd "$REPO" && env -u SLOPU_TOKEN -u SLOPU_LINKEDIN_WEBHOOK -u SLOPU_LINKEDIN_WEBHOOK_KEY \
      uv run "ops/$1" "${FIXTURE}/staged.json" >/dev/null 2>&1 ); echo $?
}
long_post() { python3 -c "import json,sys; print(json.dumps({'text': 'x' * int(sys.argv[1])}))" "$1"; }
for poster in post-to-bluesky.py post-to-linkedin.py; do
  check "${poster} rejects malformed JSON" 65 "$(poster_exit "$poster" '{"text": ')"
  check "${poster} rejects a post with no text" 65 "$(poster_exit "$poster" '{"text": "  "}')"
  check "${poster} keeps exit 1 for a missing credential" 1 "$(poster_exit "$poster" '{"text":"Fine copy."}')"
done
check "post-to-bluesky.py rejects a post over 300 once the link is appended" 65 \
  "$(poster_exit post-to-bluesky.py '{"text":"'"$(printf 'x%.0s' $(seq 255))"'","link":"https://slop.university/people/marek-solheim"}')"
check "post-to-linkedin.py rejects a post over 3000" 65 "$(poster_exit post-to-linkedin.py "$(long_post 3001)")"

land_result() {
  ( cd "$REPO" && SLOPU_PROJECT_DIR="$REPO" SLOPU_PRESS_WORKTREE="${FIXTURE}/press" \
      ./ops/publish-land.sh 2>&1 ) | sed -n 's/^RESULT=\([a-z-]*\) exit=\([0-9]*\) .*/\1 exit=\2/p' | tail -1
}
BEFORE_REQUESTS="$(requests)"
long_post 3001 > "${REPO}/data/pending-linkedin-post.json"
check "a rejected post is its own outcome, and reaches on-call" "rejected-post exit=65" "$(land_result)"
check "...moves the post out of the staging slot" cleared "$(staged pending-linkedin-post.json)"
check "...into data/rejected-posts/" 1 "$(find "${REPO}/data/rejected-posts" -name '*-pending-linkedin-post.json' | wc -l | tr -d ' ')"
check "...without reaching the relay" "$BEFORE_REQUESTS" "$(requests)"
check "the next tick is not rejected again" "idle exit=0" "$(land_result)"
rm -rf "${REPO}/data/rejected-posts"

echo
echo "fixture safety"
check "no bucket upload was attempted from the fixture" 0 \
  "$(grep -c 'uploading .* to the .*bucket' "${REPO}"/logs/publish-*.log || true)"
