# 1:1 verification bar for distilled styles

Why this exists: tag-string unit tests prove events exist, not that the
render looks like the reference. A style counts as done only when a human
(or agent) can put our frame next to the frozen reference frame and tick
every OBSERVED trait in its distillation spec.

## Evidence freeze

Reference sheets (contact sheets + key frames, downscaled to 720px) live in
`docs/research/style-samples/refs/` (veed/ motion/ invideo/, 22 sheets).
Raw videos stay in /tmp scratch; the sheets are the durable evidence.
Specs: `veed.md`, `motion-others.md`, `invideo.md` in the same directory.

## Protocol per style

1. **Render ours at matched moments** over a comparable background class
   (dark/light/subject): t0 (lead only), keyword+80ms (mid-pop),
   keyword+400ms (settled), next-word frame (stagger/accumulation state).
2. **Sheet it**: `uv run --with pillow python scripts/verify_styles.py cases.json <out>`
   — side-by-side ref|ours per style + accent-colour sampling of the
   keyword crop + mid-pop blur-settle gradient ratio when frames given.
3. **Tick the checklist** (below): every OBSERVED row from the spec must
   PASS, or carry a written WAIVER (e.g. reference runs saturated yellow
   #F7FB14, ours runs muted gold by palette policy — record measured
   values both sides, never silent-pass).
4. **No sheet, no done.** "Tests pass" alone never completes a style.

## Tolerances

| Measurement | Bar |
|---|---|
| Accent colour | sampled both sides; channel delta reported. PASS if hue family matches; exact-hex deviation only via WAIVER (muted-palette policy) |
| Keyword width (% frame width) | within ±10 points of reference |
| Tier size ratio (quiet : keyword) | within ±20% of reference ratio |
| Edge weight | outline ≤3% of keyword size; no hard black sticker border in frame |
| Blur settle | mid-pop gradient energy < settled (ratio < 1.0) |
| Stagger | at keyword-start frame, tail tier must not yet be fully landed |
| Accumulation | snapshot text grows monotonically; no overlapping snapshots (garbled overprint = instant FAIL) |
| Fonts | every named face resolves via fc-match to that family on the render machine |

## Checklist status

Fill per style as renders land. UNVERIFIED = no sheet yet.

| Style (source) | Primitive | Status |
|---|---|---|
| Kinetic stack (Motion M2, InVideo E1 tier) | kinetic_stack (+multiword) | UNVERIFIED — sheet pending (v2 demo frames exist in /tmp, not yet sheeted vs ref) |
| Swap + accumulate (VEED V6/V7, E1) | hero_swap | UNVERIFIED |
| Word plate (Descript D1) | word_plate | UNVERIFIED (just built) |
| Whisper blur arrival (VEED V2) | emphasis swell | UNVERIFIED |
| Handwritten (VEED V1) | caption + script font | UNVERIFIED — script face must be bundled/resolved first |
| Fusion inline keyword (VEED V3) | emphasis grow≈2.2 | UNVERIFIED |
| Glide 2 two-font card (VEED V4) | glide_card (building) | UNVERIFIED |
| Glass grow-line (VEED V5) | glass preset (building) | UNVERIFIED |
| Side accumulate stack (Submagic S1c) | accumulate_stack (building) | UNVERIFIED |
| Scatter (InVideo E1) | scatter (building) | UNVERIFIED |
| Floating transcript (Motion M1) | kinetic left-anchor variant TBD | UNVERIFIED |
| Legacy 11 (InVideo E2) | mostly styles/wordpop | UNVERIFIED |
| Behind-subject (VEED/InVideo/Submagic) | — | WAIVER: ASS-impossible, needs matte composite |
| Gradient letters (InVideo E1) | — | WAIVER: true gradient impossible in ASS |
| Scribble / Scroll / Serif-Italic-Behind | — | NO EVIDENCE: no sample found anywhere; do not build |

## Gate going forward

Any change to styles.rs, overlay/*, writers.rs, or builder.rs that alters
rendering must re-run the sheet harness for affected styles and update
this table before commit. CI (when added) should at minimum fail if a
style's sheet is older than the last primitive change touching it.
