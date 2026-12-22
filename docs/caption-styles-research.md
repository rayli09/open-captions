# Caption and subtitle styles research

The looks are web pages now. What this says of ASS, libass and the Python package is
history; what it says of the looks themselves still holds.

**Date:** 21 December 2026 · **Scope:** what popular caption styles look like, how they
are grouped and timed, how they map to ASS/SRT/WebVTT/TTML, what the accessibility
standards require, and what `open-captions` should add next.

**How to read sizes.** Unless stated otherwise, pixel sizes are for a 1080×1920
portrait frame (the frame `open-captions` overlay code targets) or 1920×1080
landscape. Percentages of frame height are the portable form: ASS font size and
margins are in *PlayRes* pixels, so a style written for the output resolution
scales with it, but a hard-coded `size: 58` does not. Several recommendations
below therefore give both the pixel value at the reference frame and a
frame-relative formula, following the existing `Style.blender(width, height)`
precedent in `crates/core/src/styles.rs`.

**Confidence markers.** Plain statements are from the platform's own published
guide or help page. Where a number comes from a secondary source (a vendor
summary, a template vendor's own settings page, a measurement blog) it is marked
*(secondary)*. Section 9 lists everything that could not be verified against a
primary source.

---

## 1. Executive summary

There are really three families, and they want opposite things:

1. **Delivered timed text** (Netflix, Prime Video, Disney+, BBC, HBO, FCC/WCAG
   captioning): text is a separate track, the player renders it, and the style
   guide constrains *reading* — characters per line, lines per cue, reading
   speed (CPS/WPM), duration, gaps — plus SDH conventions (speaker ID, sound
   effects, music). Nobody highlights the spoken word. The burned-in look is
   deliberately boring: white sans on black or a translucent black box, bottom
   centre, at most two lines.
2. **Platform player styles** (YouTube long-form CC, Twitch embedded CC):
   the viewer owns the style. YouTube's default is white proportional sans on
   75%-opacity black, and every viewer can override font, size, colours,
   background/window opacity and character edge. Twitch embedded captions
   (CEA-708 in the RTMP feed) work the same way.
3. **Burned-in creator captions** (TikTok/Reels/Shorts talking-head video):
   the style *is* the content packaging. 1–4 words at a time, huge extra-bold
   type, thick black outline instead of a box, the spoken (or keyword) word
   popping in colour and scale, parked centre-frame to dodge the app UI.
   Descript, Captions.ai, CapCut and friends sell this family as templates
   with active-word colouring.

`open-captions` today covers family 3 partially (overlay `caption`/`emphasis`/
`hook`/`karaoke`), family 1/2 partially (the `netflix` preset is essentially
the YouTube/Netflix box look, minus two-line wrapping), and family 1's
*conventions* (SDH, CPS limits, speaker colour) not at all. The highest-value
next presets are a broadcast SDH style with real grouping limits, an explicit
YouTube player box, and TikTok/Hormozi and Zack-D factories built on the
existing word-highlight and overlay code. Concrete parameters are in §8.

---

## 2. Technical mapping: how a look becomes ASS (and what SRT/VTT/TTML lose)

ASS is the only format here that can *burn in* every look in this report.
The mapping used throughout §8:

| Look ingredient | ASS mechanism | Notes |
| --- | --- | --- |
| Outline around glyphs | `BorderStyle=1`, `Outline` width + `OutlineColour` | Width in PlayRes px. The heavy-outline creator look is this, at ~8–12% of font size. |
| Box behind text (Netflix/YouTube) | `BorderStyle=3`, `BackColour` is the box fill, `Outline` width becomes box padding/border thickness | Rectangular in libass, **not rounded** — padding comes from `Outline`. `open-captions` README calls its Netflix box "rounded"; in ASS it is a rectangle. |
| Box+outline combo | Draw a rounded-rect shape event behind centred text (what overlay `karaoke` plates and `nametag` do with `\p1` drawings) | Required for genuinely rounded, fixed-size plates. |
| Translucency | ASS alpha is inverted: `&H00` = opaque, `&HFF` = fully transparent. Opacity *p*% → alpha ≈ 255·(1−p/100): 100%→`00`, 85%→`26`, 75%→`40`, 50%→`80` | YouTube's "75% background opacity" is `&H40000000`. The existing `netflix` preset already uses exactly this. |
| Position | `Alignment` (numpad grid: 2 = bottom-centre) + `MarginL/R/V` in PlayRes px | `Style.bottom` is `MarginV`. Centre-frame creator captions are just a large `MarginV`. Per-event `\pos`/`\an` overrides (overlay code) free the position entirely. |
| Spoken-word recolour (TikTok/Hormozi) | One event per word, `\1c` on the active word (existing `HighlightMode::Word`), optionally `\b1` (`active_bold`) | Previous word *reverts* — this is the "pop" behaviour, minus scale. |
| Karaoke sweep | `\kf<centiseconds>` per word: glyphs fill left-to-right from `SecondaryColour` to `PrimaryColour` (existing `HighlightMode::Karaoke`) | One event per card. Fills progressively and *stays* filled — different feel from word-pop. |
| Pop/scale animation | `\fscx`/`\fscy` + `\t(0,120,\fscx100\fscy100)` transforms (overlay `caption`/`emphasis` already do 82%→100% pop and stress-word swell) | Style presets alone cannot do this; it needs overlay-style events. |
| Shadow | `Shadow` field / `\shad`, or a blurred offset copy (overlay `heavy()` does this) | `Style` does not expose shadow today; `AssStyle` defaults it to 0. |
| Font size scaling | Font size is in PlayRes units; libass scales by `PlayResX/Y` vs the video | Write styles at the *output* resolution, or make frame-relative constructors like `blender()`. |

**Format limits:**

| Format | Carries style? | Word timing? | Two-line control? | Speaker/SDH semantics? |
| --- | --- | --- | --- | --- |
| ASS | Full (above) | Yes — `\kf`, per-word events | Manual `\N` breaks | Only as literal text/tags; no semantics |
| SRT | None (some players honour crude `<i>/<b>`/font tags — do not rely on it) | No | Manual line break in cue text | Literal text only (`[music]`, `SPEAKER:`) |
| WebVTT | CSS classes possible in browsers (`::cue`), largely ignored by players; `line:`/`position:` cue settings exist | Yes — `<c.timestamp>` voice/word timings exist in spec, sparse support | Manual breaks | `<v Speaker>` voice tags exist in spec |
| TTML / IMSC (Netflix, Disney+, Prime delivery) | Rich: fonts, colours, backgrounds, regions, `tts:extent` etc. | Span-level timed spans possible (cumulative/karaoke-style) | Regions + line breaks | Best of the set: `ttm:role`, speaker metadata elements; BBC EBU-TT uses them |

Practical consequence for `open-captions`: `srt()`/`vtt()` writers today emit
plain joined text — correct for interchange, but the *grouping* (chars/line,
words/card, hold) is the only style that survives, and there is no line
wrapping at all: every card is one ASS event on one line. A two-line broadcast
look cannot be expressed by a preset alone; it needs wrapping in grouping
(§7.3, §8 prerequisite).

---

## 3. Delivered timed text: broadcast and streaming houses

### 3.1 The shared numbers

| House | Max chars/line | Max lines/cue | Reading speed | Min duration | Max duration | Source confidence |
| --- | --- | --- | --- | --- | --- | --- |
| Netflix (EN) | 42 | 2 | 20 CPS adult, 17 CPS children | ~0.83 s (5/6 s) | 7 s | High — Netflix's own guide (§3.2) |
| Amazon Prime Video (EN) | 42 | 2 (3 for captions in some summaries) | 17 CPS target in general guidelines; English language guide reported at 20 adult / 17 children, up to 23 as last resort *(secondary, conflicting summaries — see §9)* | ~0.83–1 s | 7 s | Medium |
| Disney+ | 42 *(secondary)* | 2 *(secondary)* | 20 CPS *(secondary)* | 1 s *(secondary)* | 7 s *(secondary)* | Medium-low — guide is vendor-distributed, not public (§3.4) |
| BBC (prepared subtitles) | 37 teletext chars, or width-constrained region online (68% of 16:9 width, 90% of 4:3/1:1/9:16) | 2 landscape/square, **3 for 9:16 vertical** | **160–180 WPM** (≈0.33–0.375 s/word; min ~0.3 s/word) | by WPM | — | High — BBC guidelines, March 2026 revision |
| Apple TV+ (for reference) | 42 | 2 | 20 CPS *(secondary)* | — | — | Medium |

Common floor under all of them: ≥2-frame gaps between cues (Amazon/Netflix
heritage rule; Netflix formally withdrew its frame-gap section in 2020
*(secondary)*), no cue straddling a shot change if avoidable (BBC §6), and
verbatim-preferred text edited only for reading time (BBC §2, FCC accuracy).

20 CPS ≈ 200–210 WPM for typical English word lengths; 17 CPS ≈ 170–180 WPM.
So Netflix adult (20 CPS) is *faster* than BBC's 160–180 WPM band, and Amazon's
17 CPS target lands inside it. Children's limits cluster at 13–17 CPS.

### 3.2 Netflix

- **Delivery:** TTML/DFXP timed text. The guide constrains text and timing,
  not a burned-in typeface — the Netflix player renders white/yellow sans over
  black in the bottom safe area, user-adjustable. The familiar "white on
  translucent black box, bottom centre" is the player rendering, close cousin
  of YouTube's (§4.1).
- **Limits (verified from Netflix's English (US) guide):** 42 characters per
  line; reading speed up to 20 CPS (adult) / 17 CPS (children's); two speakers
  in one cue use a hyphen with no following space, one speaker per line
  (`-Are you coming?` / `-In a minute.`).
- **SDH conventions (Netflix guide):** speaker IDs and sound effects in
  square brackets, lowercase except proper nouns — `[dog barking]`,
  `[soft piano music playing]`; descriptive, adverb-rich (`[man speaking
  quietly]`); dual-speaker hyphenation as above, with the speaker tag after
  the hyphen when needed (`-[Kimmy] Are you coming?`).
- **Highlight:** none. Ever. Any word-highlight in a Netflix-bound file is a
  delivery error.

### 3.3 Amazon Prime Video

- **Delivery:** DFXP/TTML (subtitles), STL/SCC/SRT variants (captions, region
  dependent) *(secondary)*. Timed Text Hub is the official portal.
- **Limits:** 42 chars/line, 2 lines, min ~5/6 s, max 7 s, ≥2-frame gaps,
  ellipsis character `…` not three dots, dual-speaker hyphen with no space
  *(secondary summaries of Amazon's English (US & UK) guide)*.
- **Reading speed is the contested number.** Amazon's general subtitling
  guidelines state adult aim 17 CPS / children 13 CPS (with 23 CPS as an
  absolute last resort); secondary summaries of the English language guide
  report 20/17. Treat **17 CPS adult / 13 CPS children as the safe authoring
  target** and 20/23 as "only if the vendor guide for your language says so".
  Flagged unverified in §9.
- Prime Video the *player* famously offers viewer subtitle size/opacity
  choices — another delivered-text, player-styled system.

### 3.4 Disney+

- **Delivery:** IMSC 1.1 (TTML profile); Japanese has its own IMSC spec.
- **Published facts are thin:** the full Subtitle and Closed Captioning Style
  Guide goes to approved vendors. Vendor-side summaries consistently report
  42 chars/line, 2 lines, 20 CPS, 1–7 s durations, strict safe areas, default
  text colour `#DCDCDC`, proportional-sans/Noto Sans defaults *(all
  secondary)*. Authoring to the Netflix numbers above satisfies Disney+ on
  every number we could verify.

### 3.5 HBO

No current public HBO/Mas style guide with numeric limits could be found
(§9). HBO Max captions are SDH-style delivered text, and secondary reporting
has criticised missing speaker ID/SFX and lack of viewer size/opacity choices
on some titles versus Prime. For authoring purposes: treat HBO as generic
broadcast SDH (§3.7) at Netflix numbers (42/2/20 CPS). **Do not invent an
"HBO preset" with distinct numbers until a vendor guide is in hand.**

### 3.6 BBC (the best-documented house)

Source: BBC Subtitle Guidelines v1.2.x, March 2026 — the most complete public
specification in this report.

- **Line length:** 37 fixed-width characters (teletext constraint: 40-byte
  lines minus control codes); online, lines constrained by region width
  (68% of 16:9 width; 90% of 4:3, 1:1 and 9:16). If targeting both, 37 chars
  wins.
- **Lines:** max 2 for landscape/square; **max 3 for 9:16 vertical**, with
  line height 3.9–4.5% of frame height (vs 7–8% for 16:9/4:3/1:1). At
  1080×1920 that is a 75–86 px line height — notably, `open-captions`' default
  `size: 76` sits exactly in this band.
- **Reading speed:** 160–180 WPM recommended (0.33–0.375 s/word), minimum
  ~0.3 s/word (a 4-word cue gets ≥1.2 s). Live subtitle word rate was raised
  to the same 160–180 WPM band. Children's subtitling follows speech rate with
  producer advice on extremes — no fixed children's CPS is published (the
  often-quoted 13/17 CPS children's numbers are Amazon/Netflix, not BBC).
- **Timing/gaps:** appearance matched to speech onset, disappearance to speech
  end (cues left up get re-read); gaps between cues of ≥1 s, preferably 1.5 s,
  when there is a real pause; avoid straddling shot changes.
- **Look:** white text on black (`#FFFFFF` on `#000000`), no coloured
  backgrounds. Fonts: wide authoring font (Reith Sans, Verdana, Tiresias);
  players commonly substitute Arial-class narrower fonts, which is why BBC
  authors wide. Presentation size 0.6–0.8× authored size on large screens,
  1.0× on small phones.
- **Position:** bottom of frame (teletext lines 20/22; line 18 if three lines),
  centre-aligned prepared subtitles, left-aligned live; vertical video sits a
  little higher (lower third, faces usually top-half). Horizontal placement
  identifies off-screen speakers (legacy in-vision technique; still used for
  off-screen speech and to dodge on-screen captions/mouths).
- **Speaker identification (BBC §7):** preferred techniques, in order —
  **colour** (white `#FFFFFF`, then yellow `#FFFF00`, cyan `#00FFFF`, green/
  lime `#00FF00`, always on black, one colour per speaker, consistent),
  **single quotes** for voice-over and out-of-vision speakers, dashes for
  two-speaker cues, `<`/`>` arrows for off-screen sound direction (rare),
  labels (`ROBOT: Hello, sir`), positioning, and TTML speaker metadata.
- **Sound effects (§17):** white **ALL CAPS** on their own line, left-aligned
  (right if the source is obviously right), subject + active finite verb —
  `FLOORBOARDS CREAK`, `JOHN SHOUTS ORDERS`; not `CREAKING OF FLOORBOARDS`.
  Only editorially significant sounds.
- **Music (§16):** source music labelled in caps (`POP MUSIC ON RADIO`,
  `SHE WHISTLES A JOLLY TUNE`); incidental music `MUSIC: <title/composer>`;
  song lyrics prefixed `#` per line (online: `♫` accepted), centred, not
  edited, ellipsis if the song continues under dialogue.
- **Other:** italics for stress/emphasis (the one sanctioned colour-adjacent
  device besides speaker colour), labels for inaudible/incoherent speech,
  cumulative subtitles (word-by-word build-up, BBC §19) only when necessary,
  ≤3 lines.

### 3.7 SDH conventions compared (the part presets cannot fix)

| Device | Netflix US SDH | BBC | FCC-era US captioning (Described and Captioning Key practice) |
| --- | --- | --- | --- |
| Speaker ID | `[name]` lowercase in brackets, only when not visually obvious | Colour first; label `NAME:` when needed; quotes for out-of-vision | Name in parens on its own line, or placement; `(speaker #1)`, `(narrator)` when unknown |
| Sound effects | `[lowercase descriptive]` | ALL CAPS subject+verb, own line, left | `(sound)` style descriptions in several traditions |
| Music | `[soft piano music playing…]` descriptive | Caps label / `MUSIC: …` / `#` lyrics | Lyrics + `[music]` notation |
| Two speakers, one cue | Hyphen, no space, one per line | Dashes (legacy positioning) or colour change | Hyphen/dash per line |
| Off-screen voice | Bracket label | Single quotes | Placement left/right |

Takeaway: SDH is *text authoring*, not styling. A preset can carry the look
(white on black, 42/2, CPS-checked timing) but speaker/SFX tokens must come
from the word input or a future SDH-aware grouping pass. `open-captions`
currently drops non-alphanumeric words in grouping and strips trailing
punctuation, so bracketed SFX tokens would need explicit support (§8).

### 3.8 Accessibility law and standards

- **FCC (47 CFR §79.1)** — US televised-video captioning must be *accurate,
  synchronous, complete, appropriately placed*: verbatim words in order
  (paraphrase only for time constraints), correct spelling/punctuation/tense/
  numbers, slang mirrored, and non-verbal information supplied — speaker
  identity, music existence, sound effects, audience reaction — "to the
  greatest extent possible". Synchronous means readable speed; placement means
  not obscuring important picture information and not being obscured.
- **WCAG 2.2 SC 1.2.2 (Level A)** — captions (prerecorded) for all audio
  content in synchronised media, explicitly including speaker identification
  and meaningful non-speech sound. SC 1.2.4 covers live. Contrast guidance
  (SC 1.4.3, AA): 4.5:1 for normal text, 3:1 for large text — in practice,
  white on solid/translucent black passes everywhere; white on un-boxed video
  does not, which is the entire technical justification for BorderStyle 3.
- **Ofcom/BBC practice** adds the numeric reading-speed ceiling above
  (160–180 WPM; >200 WPM "difficult for many viewers" per BBC R&D summary of
  the guidance).

None of these standards mandate a font. All of them mandate the *behaviours*
above — which is why a "broadcast SDH" preset must ship with grouping limits
and (ideally) CPS/min-duration validation, not just colours.

---

## 4. Platform player styles (viewer-styled CC)

### 4.1 YouTube (long-form and Shorts CC tracks)

- **Who styles it:** the viewer. YouTube's help page lists exactly what is
  customisable — font, colour, opacity, size, background colour/opacity,
  window colour/opacity, character edge style — stored per viewer, not in the
  video. Creator-uploaded SRT/VTT and auto-captions render in the *viewer's*
  style; a creator cannot burn a look into a CC track.
- **Default look** *(secondary source; Google's help page does not publish
  defaults)*: proportional sans-serif (Roboto in the web player), white text
  at 100% opacity, 100% size, black background at **75% opacity**, black window
  at 0% opacity, character edge "none". The black *window* (a full-width band
  behind all captions) exists as a separate control from the per-line
  *background* (box hugging the text). Font family offers seven alternatives
  (serif/mono/casual/cursive/small-caps variants) *(secondary)*.
- **Grouping:** player-rendered cues follow the uploaded file; YouTube
  auto-captions chunk into short phrases/lines. Authoring to 42 chars × 2
  lines at ≤20 CPS is safe on YouTube.
- **ASS mapping of the default:** `BorderStyle=3`, `BackColour=&H40000000`
  (75% opaque black), white primary, no outline colour needed, bottom-centre —
  i.e. almost exactly the existing `netflix` preset (§7.1). The differences
  worth a named preset: Roboto/Arial, size relative to frame height (~5%),
  larger box padding, and correct two-line rendering.
- **Shorts caveat:** on Shorts the CC track renders at the bottom of a 9:16
  player under the Shorts UI chrome; most Shorts creators burn captions in
  instead (§5) and optionally also upload a track for accessibility/search
  *(secondary)*. Burned-in + uploaded together must not double-render — pick
  one visible path per surface.

### 4.2 Twitch

There is no Twitch house caption look; there are two delivery paths
*(secondary, consistent across sources)*:

1. **Embedded CC:** encoder writes CEA-708/EIA-608 into the RTMP feed; Twitch
   renders it in the viewer-controlled player style behind the CC button.
   Travels with the VOD. This is the accessibility-correct path.
2. **Overlay/extended captions:** a browser-source/extension widget painted
   into the stream picture (OBS browser source, caption widgets). Burned into
   every frame — always visible, matches the channel brand, invisible to
   search/accessibility tooling.

Overlay widgets converge on: bottom band above facecam/chat, 1–2 lines,
bold sans 5–6.5% of frame height, white on outline *or* dark box, optional
word-by-word or karaoke animation, templates named like TV/Outline/Karaoke/
Minimal *(secondary)*. For `open-captions` this is a burned-in preset
(lower-third, left-or-centre, box or outline) — §8 recommends it below the
broadcast/vertical presets because Twitch overlays are usually live tooling,
not file output.

---

## 5. Burned-in creator captions (vertical video)

### 5.1 The safe-area budget (verified, all three apps)

No platform publishes pixel safe areas for *organic* posts; the published
numbers are the vertical-ad specs, whose UI layout matches the organic player
*(secondary compilations of Meta/Google/TikTok ad guidance, Dec 2026)*:

| App (1080×1920) | Top keep-clear | Bottom keep-clear | Left | Right | Extra |
| --- | --- | --- | --- | --- | --- |
| Instagram Reels | 269 px (14%) | 672 px (35%) | 65 px (6%) | 65 px (6%) | Like/comment/share column lower-right |
| TikTok | 240 px | 660 px | 120 px | 120 px | Button column: right ~300 px from y≈840 down |
| YouTube Shorts | 288 px | 672 px | 48 px | 192 px | — |
| **All three at once** | **288** | **672** | **120** | **192** | Captions below y=840 should also end by x≈780 |

So the universally safe caption band is **y ∈ [288, 1248]**, and below y≈840
the usable width shrinks to x ∈ [120, 780]. Overlay code constants today are
`SAFE = (60, 380, 1020, 1500)` — top is stricter than needed (380 > 288, fine),
left/right are looser than TikTok/Shorts require (60 < 120/192), and the
bottom (1500, i.e. 420 px from the bottom edge) sits **inside** the 672 px UI
zone: the Python overlay `caption()` default `y=1400` renders where TikTok/
Reels put username/caption/music chrome on some placements. Centre-frame
placement (y ≈ 900–1150) dodges all of this, which is exactly where the
popular looks sit (§5.3–5.6). Any new vertical preset should default inside
[288, 1248] and say so.

### 5.2 TikTok native captions

- TikTok's own auto-captions (since April 2021) are plain text in TikTok's
  system font at the bottom of the frame; **font/size/colour are not
  user-selectable** — the announcement and current help flows offer editing of
  words/timing only, and viewers toggle them from the share panel
  *(secondary; TikTok publishes no type spec — §9)*.
- The recognisable "TikTok look" is therefore *not* TikTok's native caption:
  it is the burned-in template family (§5.3–5.6) made in CapCut/Captions.ai/
  Descript/ASS tooling and exported as picture. When a user asks for "TikTok
  captions", they mean §5.3–5.5.

### 5.3 Hormozi style (business talking-head)

Documented consistently across template vendors' own settings pages
*(secondary, but convergent)*:

- **Type:** heavy uppercase sans (Montserrat ExtraBold/Black class), white,
  hard black outline or shadow.
- **Grouping:** 2–4 words at a time (3 typical), swapped as speech proceeds —
  never a full sentence. Effectively max_words 3–4, no sentence reading.
- **Highlight:** the words that *matter* (keywords) in a bright accent —
  green by default (#00E676–#22C55E class), yellow `#FACC15` the common
  alternative; some variants also light the *spoken* word karaoke-style.
  Keyword colour persists for the card; spoken-word colouring (where present)
  is transient.
- **Motion:** quick pop-in per group; keyword scale-up in fancier templates.
- **Position:** large, central, just below middle of frame (y ≈ 1000–1150 at
  1920 → `MarginV` ≈ 770–920), inside the §5.1 safe band, never at the very
  bottom.

### 5.4 MrBeast style (loud challenge/creator)

- **Type:** heavy display caps — team font unpublished; imitators use Komika
  Axis, Luckiest Guy, Bangers or Montserrat Black *(secondary)* — thick black
  outline (~9–11 px at 1080×1920, ≈10% of font size), sometimes doubled
  outline or starburst behind the spoken word.
- **Grouping:** 1–3 words at a time (2 is the common template default),
  uppercase.
- **Highlight:** spoken word flashes yellow (green in some templates), grows
  ~15–20%; keyword colours rotate per phrase in the loudest variants
  *(secondary)*.
- **Motion:** pop/scale-in per phrase (~120–220 ms), slight tilt in some
  templates.
- **Position:** middle of frame. Size ~96–115 px at 1080×1920 (5–6% of height).

### 5.5 Zack D. Films style (calm 3D narration) — the anti-Hormozi

Measured from the videos by secondary frame analyses *(secondary)*:

- **Type:** white bold sans (Verdana Bold named in one breakdown), **thin**
  black outline/shadow only — no box, no glow.
- **Grouping:** 2–4 words per caption, whole phrase swapped at phrase pace;
  ~2.5–3 words/sec narration; no sentence-length cards.
- **Highlight:** **none** — no colour change, no pop animation.
- **Position:** centred, baseline ≈78–80% of frame height (y ≈ 1500–1540 →
  `MarginV` ≈ 380–420). Note this *does* sit in the §5.1 bottom UI zone on
  TikTok/Reels; on YouTube Shorts it clears the Shorts chrome because the
  burned text is short and centred. A preset should expose the margin rather
  than bake in one app's tolerance.
- This is, in `open-captions` terms, close to `plain()`/default with
  max_words 3, no highlight, sans bold, thin outline — cheap to ship.

### 5.6 Descript, Captions.ai, CapCut template families

What these tools control (from their own help docs):

- **Descript:** caption presets (incl. a Legacy group) set font, colours,
  animation; Properties expose font/size/alignment, text/background colours
  (incl. gradients), stroke/outline, and crucially **Active word fill/stroke/
  background vs Future words fill/stroke**, plus line/word/paragraph entry
  animation (Pop etc.). Word-level animation highlights the word as spoken;
  one-word-at-a-time presets ignore Future words. → This is a *three-state*
  model: past / active / future, each independently coloured.
- **Captions.ai:** templates (dozens named: Cove, Million, Hustle, …) plus
  per-element controls: Text Color, **Emphasis Color** (words marked
  "emphasize"), **Active Word Color**, **Active Word Background**, Captions
  Background (whole-area, with padding/radius), Stroke thickness, Shadow;
  AI emphasis can underline/supersize keywords; split controls set
  **Words per line / Lines per page**. → Four-state: plain / emphasised /
  active / active-on-background, over an optional area box.
- **CapCut (ecosystem context):** template gallery with karaoke word
  highlight and glow/outline variants *(secondary)* — same three-state model.

`open-captions` overlay `karaoke` already implements a three-state plate
(future = DIM near-white, spoken = white bold, keyword = accent) and
`emphasis` implements keyword scale+colour. What no current block does is
Descript-style *active vs future over a full sentence card* (spoken word
accent, future words dimmed, past words normal) in the `Style` writer —
`HighlightMode::Word` recolours only the active word and leaves past/future
identical, and `Karaoke` fills progressively (past stays accent). §8 flags
this as the one genuinely new highlight mode worth adding.

### 5.7 Instagram Reels / YouTube Shorts creator captions

Same burned-in family as §5.3–5.5 (creators export one 9:16 master per look);
platform differences are only the §5.1 safe-area budgets and whether a
separate CC track is also uploaded (Shorts: burned-in is what makes captions
visible without a tap; the track is for accessibility/search) *(secondary)*.
YouTube's Shorts editor auto-captions exist on some devices/languages with
restylable burned-in text *(secondary)* — again, creator-templated, not a
house font.

---

## 6. Reading-speed and grouping cheat sheet (for validation defaults)

| Context | Chars/line | Lines | Words/card | Reading speed | Min on-screen |
| --- | --- | --- | --- | --- | --- |
| Broadcast SDH (adult) | 37 (BBC) – 42 (streamers) | 2 (3 vertical BBC) | — (sentence-driven) | 17–20 CPS / 160–180 WPM | ~0.83–1 s, ≥0.3 s/word |
| Children's | 37–42 | 2 | shorter sentences | 13–17 CPS | longer; follow speech (BBC) |
| YouTube CC authoring | ≤42 safe | ≤2 | phrase chunks | ≤20 CPS safe | — |
| Creator word-pop (Hormozi/MrBeast) | ~16 | 1 (2 max) | 1–4 | speech-paced; cards <1 s typical | pop replaces hold |
| Calm narration (Zack D) | ~24 | 1 | 2–4 | ~150–180 WPM speech | phrase-paced |
| Karaoke plate | ~36 (wrap 18×2) | 2 rows | ≤7 | speech-paced | card duration |
| Twitch overlay | ≤42 | 1–2 rolling | phrase | ≤20 CPS aim | rolling, no hold games |

Rule of thumb for a validator: `chars = len(text incl. spaces)`;
`cps = chars / duration`; warn >20, error >23 (streaming) or >180 WPM
(broadcast). Word-pop cards deliberately violate CPS-style reading (you read
the *speaker*, not the card) — validation must be per-preset, not global.

---

## 7. Current `open-captions` inventory and coverage

### 7.1 Style presets (`crates/core/src/styles.rs`)

All sizes/margins are PlayRes pixels for the *target* frame the caller passes
to `ass(words, width, height, style)`; only `blender()` is frame-relative.

| Preset | Font / size | Colours | Box/outline | Bottom margin | Grouping | Highlight | Closest real-world look |
| --- | --- | --- | --- | --- | --- | --- | --- |
| *(default)* `Style()` | NewComputerModern10 (serif), 76 | White text, active `#F7D96F` | BorderStyle 1, black outline 4 | 520 | 18 chars / 4 words | Word | BBC-sized serif card (size in BBC vertical band) — but serif + highlight ≠ any broadcast house |
| `netflix()` | Arial, 58 | White / white | BorderStyle 3, `&H40000000` (75% opaque black box), outline-width 6 (box padding) | 240 | 42 / 8 | None | Netflix player + YouTube default box — **best existing preset**; single-line only |
| `plain(font,color,outline,w)` | caller font, 54 | caller colours | BorderStyle 1, caller outline width | 440 | 18 / 4 (inherited) | None | Generic mono/plain card (README's gallery passes a mono face) |
| `paper()` | OpenMono, 54 | `#0D0D0D` ink on white outline 6 | BorderStyle 1 (white halo) | 440 | 22 / 4 | None | Paper/print look; no platform equivalent |
| `uppercase()` | = default, `upper=true` | = default | = default | 520 | 18 / 4 | Word | Half of Hormozi/MrBeast type treatment |
| `blender(w,h)` | default serif, `min(7.5%·w, 6.7%·h)` | active `#FFB54D` | BorderStyle 1, outline 4 | 27%·h portrait, 6.5%·h landscape | 18 / 4 | Word | Frame-aware default (portrait 1080×1920 → 81 px) |
| `dialogue()` | default serif, 68 | = default | = default | 520 | 20 / 4 | Word | Larger card; speaker prefix is caller's job (per README) |
| `retrieval()` | default serif, 52 | active `#FFB243` | BorderStyle 3, near-opaque dark strip `&H00181121`, outline 6 | 246 | 23 / 5 | Word | Small lower-third strip; closest to a Twitch/news lower-third |

Highlight modes: `Word` (per-word events, active recolours, optional
`active_bold`), `Karaoke` (`\kf` sweep, primary/secondary swapped in the
style record), `None`. Writers: ASS honours all three; SRT/VTT emit plain
text (grouping + `upper` only).

Grouping (`crates/core/src/grouping.rs`): break when the card would exceed
`max_chars`, at `max_words`, on gap > `max_gap` (0.6 s), or after `. ! ?`
(always) and `, ; : —` (≥2 words). Non-alphanumeric words are dropped;
trailing `, . ; : —` stripped when printing (`! ?` kept). Card end = last
word end + `hold` (0.35 s) clamped to the next card. **No line wrapping, no
multi-line cards, no CPS/min-duration checks, no speaker/SDH tokens.**

### 7.2 Overlay looks (`crates/core/src/overlay/`, 1080×1920)

Frame constants: `W×H = 1080×1920`, `SAFE = (60, 380, 1020, 1500)`,
`INK #FFFFFF`, `ACCENT #FFD43B`, `RED #FF4343`, `BLUE #14A8FF`,
`PLATE #0E1014`, fonts default Inter ExtraBold/SemiBold/Black + IBM Plex Mono.

| Look | What it does | Closest real-world look |
| --- | --- | --- |
| `caption()` (py: y=1400, size=116) | ≤3 words/≤16 chars cards, Inter Black, thick outline + blurred shadow copy, keyword colour persistent, 82%→100% pop in 120 ms | TikTok word-pop **minus per-word pop** (see gap below) |
| `emphasis()` (scale 1.35) | as `caption` + listed stress words swell (colour+scale+bigger border over 140 ms) then stay accent | Hormozi keyword treatment |
| `karaoke()` plates (y=1000, size=80, wrap=18) | ≤7 words, up to 2 rows on a dark translucent rounded plate (alpha `0x28`, white keyline); future words DIM, spoken word white bold, keywords accent | Descript/Captions.ai karaoke plate — the closest block to the template tools |
| `hook()` (y=520, size=132) | `caption` forced uppercase | Top-of-frame hook text; Hormozi type at bigger size |
| `credit()` | 30 px bottom-right small text | End-card credit |
| `nametag()` | Dark plate + accent bar, name 44 px / role 30 px grey | Lower-third name strap (stream/broadcast graphics) |
| `chip()`, `label()`, `callout()`, `counter()`, `arrow()` | Titled chip w/ slide-in, tracked labels, callouts, animated counters | Creator packaging, not captions per se |

Key gaps in the overlay caption itself: the *pop* fires once per card, not per
word; spoken-word colouring changes only for `keywords` (persistent) or
`stress` words (`emphasis`); there is no mode where *every* spoken word
transiently accents/scales and reverts — the defining MrBeast/TikTok motion.
That needs either driving `emphasis` with a rolling word list or a small new
overlay mode (§8).

### 7.3 Coverage matrix

| Popular style | Status | Evidence / what's missing |
| --- | --- | --- |
| Netflix timed text (player look) | **Partial** | `netflix()` nails box/alpha/no-highlight/42 chars. Missing: 2-line wrapping, frame-relative sizing, CPS validation. (Delivery-file correctness is grouping's job, §8.) |
| YouTube player box (default CC) | **Partial** (same preset) | `&H40000000` 75% box = YouTube's reported default. No named preset, Roboto not defaulted, size absolute not frame-relative. |
| YouTube auto-captions (track) | Partial | SRT/VTT output fine; grouping is creator-card-sized (18/4), not phrase-chunked 42/2. |
| TikTok native captions | N/A — platform-rendered | Nothing to implement; burned-in equivalent is next row. |
| TikTok/Reels/Shorts word-pop | **Partial** | Overlay `caption`/`emphasis` + `Style` Word highlight get colour-pop; per-word scale pop for *every* word missing; default y=1400 is inside app UI zone (§5.1). |
| Hormozi | **Partial** | `hook`/`uppercase` + `emphasis` keyword accent/scale covers the recipe; no single factory with Hormozi defaults (3 words, green/yellow accent, just-below-centre). |
| MrBeast | **Partial–missing** | Outline caps + pop exist in overlay; display font, every-word grow, rotating phrase colours do not. |
| Zack D calm narration | **Partial** | Achievable by composing `plain`/sans + max_words 3 + highlight None; no factory, and `blender`'s amber word-highlight is the opposite of the look. |
| Broadcast SDH (BBC/HBO/Prime/Disney files) | **Missing** | No 37/42×2-line wrapping, no speaker colour/dash/bracket handling, no CPS/WPM or min-duration validation; `dialogue()` is a bigger serif card only. |
| Twitch overlays | **Partial** | `retrieval()` strip + overlay plates/labels approximate it; `Style` writer hardcodes BottomCenter (no left/stacked rolling), no alignment field. |
| Descript/Captions.ai templates | **Partial** | Overlay `karaoke` plate is the three-state moment; `Style` writer lacks active/future/past three-state and whole-area background controls. |
| Karaoke sweep (`\kf`) | **Covered** | `HighlightMode::Karaoke` in ASS writer. |

Engine prerequisites that block honest versions of the missing rows:
(1) two-line wrapping in grouping (all broadcast/YouTube rows),
(2) CPS/min-duration validation hooks (broadcast row),
(3) alignment + shadow exposure on `Style` (Twitch/MrBeast rows),
(4) three-state highlight or a per-word transient-pop mode (creator rows),
(5) SDH token pass-through (bracketed SFX/speaker words currently dropped or
stripped). None requires new formats — ASS already carries all of it.

---

## 8. Recommendations (prioritised, ready to implement)

Assumption stated once: fonts are *named*, not bundled (current behaviour —
libass resolves them on the burning machine, `fontsdir=` supported). Every
preset below therefore names a widely-available face and should document its
fallback. Sizes are given at the reference frame plus a frame-relative form.

### P0 — prerequisite (not a preset): two-line wrapping + reading-speed guard

Without this, "broadcast" and "YouTube" presets would be lying: cards are
single-line today. Implement wrapping in `grouping` behind a style field
(e.g. `max_lines`, default 1 = current behaviour): wrap at `max_chars`
(37 or 42) on word boundaries, prefer breaks at punctuation, never split
article+noun / preposition+phrase where avoidable (BBC §3.4), emit `\N`
between lines. Add a validation/report function (warning, not error):
`cps = chars/duration` (warn >20 adult / >17 children), `wpm` (warn >180),
`duration < max(0.83s, chars/cps_limit)` (warn), lines > limit (error).
Word-pop presets opt out (`max_lines: 1`).

### P1 — `Style.broadcast_sdh()` (BBC/Netflix/Prime/Disney delivery look)

The accessibility-correct preset; also the correct burned-in look for
documentary/interview content.

| Parameter | Value |
| --- | --- |
| Font | `Arial` (wide fallback class; document Reith Sans/Verdana if available) |
| Size | `round(0.062·h)` landscape (67 px at 1080p), `round(0.040·h)` portrait (77 px at 1920) — inside BBC line-height bands (7–8% landscape / 3.9–4.5% portrait as line height) |
| Colours | text `#FFFFFF`; active = same (highlight `None`) |
| Box | `border_style: 3`, `back_color: &H00000000` (opaque black, BBC white-on-black) — document `&H1A000000` (≈90% opaque) variant for aesthetic burns; `outline_width: 12` at 1080p PlayRes (≈1.1%·h) as box padding |
| Margins | `bottom = round(0.065·h)` landscape; portrait `round(0.28·h)` would hit the app-UI zone — SDH is landscape-first, keep portrait margin `round(0.36·h)` so text clears Shorts/Reels chrome (y baseline ≈1229, inside §5.1) |
| Grouping | `max_chars: 42`, `max_lines: 2` (BBC variant: 37), `max_words: 0`→unlimited-by-chars (use a large sentinel or new field), `max_gap: 1.0`, `hold: 0` (duration from CPS rule, min 0.83 s) |
| Highlight | `None` |
| SDH text | Caller supplies `[sound]` / `[speaker]` / `-speaker` tokens; grouping must pass bracketed tokens through (prerequisite 5) |

### P2 — `Style.youtube_player()` (the missing named box)

`netflix()` renamed-by-intent: same skeleton, player-accurate defaults.

| Parameter | Value |
| --- | --- |
| Font | `Roboto` (fallback Arial) |
| Size | `round(0.050·h)` (54 px at 1080p landscape; 96 px at 1920 portrait) |
| Colours | `#FFFFFF` on `border_style: 3`, `back_color: &H40000000` (75% opaque — YouTube default), `outline_width: 10` at 1080p |
| Margins | bottom `round(0.065·h)` landscape (player sits above the progress bar) |
| Grouping | `max_chars: 42`, `max_lines: 2`, highlight `None` |

Cheap, and it is the single most-copied subtitle look on the internet.

### P3 — `Style.tiktok_pop(accent)` + Hormozi factory defaults

Implement as a `Style` factory (word-highlight already reverts per word) and
document the overlay upgrade path for scale-pop:

| Parameter | TikTok pop | Hormozi variant |
| --- | --- | --- |
| Font | Inter Black / Montserrat ExtraBold | Montserrat ExtraBold |
| Size | 116 px at 1080×1920 (`0.060·h`) | 116 px (`0.060·h`), `upper: true` |
| Colours | white, active accent `#FFD43B` | white, active `#22C55E` (green; alt `#FACC15`) |
| Outline | BorderStyle 1, black, width 10 (≈8.6% of size) | same, width 10 |
| Position | `bottom = round(0.44·h)` (≈845 px → baseline y≈1075, just below centre, inside safe band) | same |
| Grouping | `max_words: 3`, `max_chars: 16` | `max_words: 3`, `max_chars: 18` |
| Highlight | `Word`, `active_bold: true` | `Word` for spoken accent; keyword-persistent colour via overlay `emphasis(stress=[...], scale=1.35)` — document both |

Also fix the overlay `caption()` Python default `y=1400` → `y≈1080` (or
document it as YouTube-Shorts-only), per §5.1: 1400 is under Reels/TikTok
chrome.

### P4 — `Style.zackd()` (calm narration)

| Parameter | Value |
| --- | --- |
| Font | Verdana (Bold via writer's always-bold Card style) / fallback Inter SemiBold |
| Size | 72 px at 1080×1920 (`0.0375·h`) |
| Colours | white, no active (highlight `None`) |
| Outline | BorderStyle 1, black, width 3 (thin) — or width 0 + future shadow field |
| Position | `bottom = round(0.22·h)` (422 px → baseline ≈78% height, matching measured Zack D placement) |
| Grouping | `max_words: 3`, `max_chars: 24`, `hold: 0.15` |

### P5 — overlay `wordpop()` mode (MrBeast-grade motion)

New overlay function (or a `caption(..., pop_every_word=true)` flag): every
word transiently takes the accent colour and scales 1.0→1.18→1.0 via
`\t(0,140)` at its start (reusing `emphasis` machinery per word), card pops
82%→100% in 120 ms, display font param (Luckiest Guy/Komika Axis/Bangers by
name), `max_words: 2`, outline ≈11 px at 1080×1920, shadow copy via existing
`heavy()`. Rotating per-phrase accent colours: accept a colour list, cycle
per card. This is the one genuinely new *motion* feature; everything else
above is composition of existing machinery.

### P6 — `Style.stream_lower_third()` (Twitch/news)

Requires exposing `alignment` + `margin_left/right` on `Style` (builder
already supports them; writer hardcodes BottomCenter).

| Parameter | Value |
| --- | --- |
| Font/size | Inter SemiBold/Arial Bold, `round(0.055·h)` |
| Look | white on BorderStyle 3, `&H26000000` (85% opaque black), padding 10; or BorderStyle 1 outline 6 variant |
| Position | BottomLeft or BottomCenter, `bottom = round(0.08·h)`, `margin_left = round(0.05·w)` (above facecam/chat in most layouts) |
| Grouping | `max_chars: 42`, `max_lines: 2`, rolling (next card replaces, `hold: 0`), highlight `None` or `Karaoke` sweep |

### P7 — three-state highlight mode (`HighlightMode::ActiveFuture`)

For Descript/Captions.ai parity in the plain writer: per-word events where
past = `color`, active = `active` (+bold), future = new `future` colour
(default dim `#9AA0A6`-class grey, or same-as-past for Hormozi). Two new
`Style` fields (`future_color`, maybe `past_color` alias of `color`).
Overlay `karaoke` plates already prove the look; this brings it to cards.
Lower priority only because overlay plates cover the common case.

**Suggested order:** P0 → P1 → P2 → P3+P4 (one PR, factories only) → P5 →
P6 → P7. P1+P2 share the wrapping prerequisite; P3/P4 are pure factories on
existing fields and could ship before P0.

---

## 9. Facts that could not be verified

1. **YouTube default caption values** (75% black background, Roboto, edge
   none): Google's official help page confirms the *controls* exist but does
   not publish defaults. Values above are from secondary tutorials consistent
   with each other — treat as high-confidence, not primary.
2. **Amazon Prime reading speed:** general guidelines (17 adult / 13 children
   CPS) vs English language-guide summaries (20 / 17, up to 23) conflict
   across secondary sources. The report's safe authoring target (17/13)
   follows the general guidelines; confirm against the current vendor guide
   before encoding a hard limit.
3. **Disney+ numeric limits** (42/2/20 CPS, 1–7 s, `#DCDCDC`): the style
   guide is vendor-distributed only. All Disney+ numbers here are secondary
   and mutually consistent, but none were checked against a primary Disney
   document.
4. **HBO house style:** no public numeric style guide found. Anything beyond
   "generic SDH at streamer numbers" would be invention.
5. **MrBeast's actual font/settings:** unpublished by the creator/team;
   Komika Axis / Luckiest Guy / Bangers and the 96–115 px, 9–11 px outline
   figures are template vendors' published approximations of the on-screen
   look, not production settings.
6. **Zack D. Films measurements** (Verdana Bold, 2–4 words, baseline 78–80%,
   ~2.5 words/s): from secondary frame-by-frame analyses of published videos,
   not channel documentation. Directionally consistent across two independent
   analyses.
7. **TikTok native caption typeface/size:** TikTok publishes no spec; "plain
   system font, bottom, no style controls" is from help-flow reporting.
8. **Safe-area pixels (§5.1):** derived from *ad* specs (Meta percentages,
   Google Ads vertical diagram, TikTok Ads template) scaled to 1080×1920 by
   secondary compilations, cross-checked across three compilers. Organic-post
   UI varies with caption length, device and app version — preview on device.
9. **Netflix withdrawn frame-gap rule** and **Apple 20 CPS**: secondary
   summaries only.
10. **Twitch widget template names/settings** (TV/Outline/Karaoke/Minimal):
    from widget vendors' docs, not Twitch. CEA-708 embedded path behaviour is
    consistently reported but Twitch's own current help wording was not
    captured verbatim.

---

## 10. Sources

- BBC Subtitle Guidelines (v1.2.5, Mar 2026) — limits, WPM, colours, speaker
  ID, SFX/music formats, vertical sizing/positioning:
  https://www.bbc.co.uk/accessibility/forproducts/guides/subtitles/
- BBC R&D, "How fast should subtitles be?" — 160–180 WPM / >200 WPM guidance:
  https://www.bbc.co.uk/rd/articles/2015-09-how-fast-should-subtitles-be
- Netflix English (US) Timed Text Style Guide — 42 CPL, 20/17 CPS, SDH
  brackets, dual-speaker hyphens:
  https://studiopartner.netflix.net/studio/us-english-timed-text-style-guide
- Amazon Prime Video Timed Text Hub:
  https://videocentral.amazon.com/support/delivery-experience/timed-text
- Prime Video requirements summary (42/2, durations, gaps) *(secondary)*:
  https://www.reelpost.ai/amazon-prime-video-caption-requirements ·
  https://cuenorm.cc/profiles/prime-video-subtitle-en
- Streaming standards comparison incl. Disney vendor-spec summary *(secondary)*:
  https://blog.translastars.com/streaming-subtitling-standards-netflix-disney-timing ·
  https://ekitaisolutions.com/ott-subtitling-standards-netflix-amazon-prime-disney-plus-requirements/
- FCC 47 CFR §79.1 — accurate/synchronous/complete/placed captioning quality:
  https://www.ecfr.gov/current/title-47/chapter-I/subchapter-C/part-79/subpart-A/section-79.1
- WCAG 2.2 SC 1.2.2 Captions (Prerecorded); SC 1.4.3 Contrast (Minimum):
  https://www.w3.org/WAI/WCAG22/Understanding/captions-prerecorded.html ·
  https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html
- YouTube Help, Manage caption settings — viewer customisation controls:
  https://support.google.com/youtube/answer/100078?hl=en
- YouTube default caption values *(secondary)*:
  https://prabidhi.info/en/how-customize-youtube-captions-subtitle-ios-android-desktop/
- Vertical safe areas compiled from Meta/Google/TikTok ad specs *(secondary)*:
  https://visu.network/tools/safe-zone-checker/ ·
  https://ottoreel.com/learn/safe-zone/ ·
  https://clipsdk.com/guides/tiktok-safe-zones ·
  https://github.com/viewgum/short-form-video-specs
- Hormozi style settings *(secondary, vendor)*:
  https://crispcaption.com/caption-styles/hormozi-style-captions
- MrBeast style measurements/settings *(secondary, vendors)*:
  https://makemoonshot.co/blog/mrbeast-style-captions ·
  https://www.sycamore.to/tools/mrbeast-style-caption-generator ·
  https://filmscribe.ai/en/caption-styles/mrbeast
- Zack D. Films style analyses *(secondary)*:
  https://faceless3d.com/styles/zack-d-films-style ·
  https://viral.flowoodz.com/c/zackdfilms
- Descript captions (active/future word, presets, animation):
  https://help.descript.com/visuals/captions ·
  https://www.descript.com/blog/article/new-in-descript-word-level-animations-on-fancy-captions-santa-overdub-voice
- Captions.ai styles (emphasis/active/background/stroke, templates):
  https://captions.ai/help/docs/captions/styles ·
  https://captions.ai/help/web/captions/choosing-a-template
- TikTok native auto-captions behaviour *(secondary)*:
  https://www.shopify.com/blog/how-to-edit-caption-on-tiktok
- Shorts caption paths (auto/uploaded/burned-in) *(secondary)*:
  https://paperedit.ai/blog/how-to-add-captions-to-youtube-shorts
- Twitch caption paths and overlay presets *(secondary)*:
  https://blackoune.github.io/en/live-subtitles-obs-twitch/ ·
  https://stream-rise.com/blog/guide-to-closed-captions
- WebVTT / TTML specs (voice tags, regions, roles):
  https://www.w3.org/TR/webvtt1/ · https://www.w3.org/TR/ttml1/
- In-repo: `crates/core/src/styles.rs`, `crates/core/src/grouping.rs`,
  `crates/core/src/writers.rs`, `crates/core/src/builder.rs`,
  `crates/core/src/overlay/{core,text,labels}.rs`, `README.md` (preset table).