# Realistic detail: making a drawn page look photographed

For rebuilding a reference that was shot on camera, or giving something drawn by
code the texture of a real thing. The worked example is `one-horizon`
[as it was drawn](https://github.com/rayli09/open-captions/tree/0f0067a/examples/stage/one-horizon): 14 worlds, no footage. Names
in `code` below are functions in that version; copy and change them. Its worlds are
[photographs now](../examples/stage/one-horizon), and better for it: [real assets](real-assets.md). For paper, for words over
real footage and for flat, graphic looks the evidence is different: see
[Other looks](#other-looks).

![Three materials before and after, same shapes and same timing](assets/realistic-detail.jpg)

These are from an early version of that page. Left is the first try, right the second. The shapes, words and timing were already
right on the left. What was missing was **evidence**: that light fell on it, that time
wore it, and that a camera saw it. Those are three separate layers of work.

## Work

### 1. Study the reference at full size

A shrunken frame shows composition and hides every reason it looks real. For each shot
take a still at full size and a crop at one pixel for one pixel (`oc see --crop
x,y,w,h --zoom 1`), then write down:

- **Light**: where it comes from, how long the shadows are, how dark the hollows get.
- **Damage**: stains, chips, cracks, missing ink, fluff, anything that breaks a repeat.
- **Edge**: how far the outline strays from the ideal curve.
- **Scale**: how many cells, threads, hairs or rings fit across the frame.
- **Camera**: what is out of focus, grain size and strength, the true black and the
  true white, how saturated it really is.
- **Words**: their exact white, how soft their edges are, whether they carry the grain.

Look at sister works by the same maker too; what they share is the style, what differs
is the shot. Keep reference frames out of the repository.

Done when every shot has a list of gaps against yours, each one something you can
point at in a crop. "Needs more texture" is not a gap; "their glaze is chipped along
the rim, ours is a clean band" is.

### 2. Build three passes, in this order

Never paint light or wear into the colour by hand: each pass does one job, and every
material gets the later two for free.

| Pass | In the drawn `one-horizon` | Makes |
|---|---|---|
| Stuff | `WORLDS`, `make` | A colour (`base`), a height in pixels (`high`), how wet it is (`gloss`) |
| Light | `photo` | One low lamp: lit slopes, cast shadows, dark hollows, wet glints |
| Camera | `film` | Lens, glow, words, tone, grain and dust, over the whole frame |

**Stuff.** Give each material structure at three sizes at least: a broad swell and
change of tone across the frame, the thing it is made of (cells, rings, threads), and
fine tooth close to the pixel. Then break it: vary each part by its own number
(`hash(id)`), bend the outline, and lay stains and wear over the top. Things made of
units should be coloured by the unit: pick the colour of a woven leaf once per thread
crossing, and it has woven edges.

**Light.** One lamp, low and to the side: `sun` near `[-.75, -.55, .42]`. A lamp
overhead flattens everything. Cast shadows and hollows do more than highlights. Work in
linear light. Things that shine, or are lit from behind (sky, scan, glass slide), take
`glow` near 1 instead.

**Camera.** In this order, as film does it:

1. Focus: sharp at the subject, softer with distance (`soft`), and a slight softness
   everywhere. No real lens gives a hard pixel edge.
2. Words go in here, before glow and grain, so they belong to the picture. Off-white
   (`.93, .9, .83`) or off-black, edges slightly eaten.
3. Bright areas bleed a little red. Corners darken. The frame drifts by under a pixel.
4. Tone: pull the saturation down (here to 80%), lift black off zero, hold white below
   one. Code colours are nearly always too pure.
5. Grain last: clumps about 2 px wide, strongest in the mid-tones, a little colour in
   it, new on every frame. Seed it from the frame number,
   `Math.floor(t * stage.fps + .01)`, or motion blur averages it away.

### 3. Look, name what is wrong, fix, repeat

Get all shots roughly right before polishing any. Draw them on one sheet (`oc see
--at` with one moment per shot, `--columns 2`), judge each beside the reference, change
everything on the list, draw again. `one-horizon` took four rounds, and was later built anew. Write down what
each picture looks like to someone who was not told: if the leaf reads as gravel, it is
gravel.

These were the real mistakes, and what fixed them:

| It looked like | Cause | Fix |
|---|---|---|
| Leaf like gravel | Every cell as tall as the whole leaf's swell | Low cells (`high` 24 → 3), tall broad swell (16 → 40), so the veins lead |
| Gills like a black grille | Grooves so deep that no light got in | Shallower (105 → 38), lamp a little higher |
| Brain and glaze like cracked mud | Cell edges used for something that folds | Channels of an even width: the level lines of one noise |
| Plant tissue like broken glass | Cells with straight sides and sharp corners | The same cells, corners filled |
| Woven flowers like blobs | Noise cut at a level, hoping for a motif | Draw the motif, then sample it thread by thread |
| Stains like pixels | `hash(floor(p))` used as a speck | Round specks of many sizes |
| Feathers like a toy | Units too big | Count them in the reference, match the count |
| Painted metal like planks of wood | Many long streaks along it | Sheets of slightly different white, seams, rivets, a few broad stains |
| Fire like cigarette smoke, or like a map | Threads of `fbm`; a hard cut through noise | Round heads with creases (`puffs`), an edge now soft, now less so |
| Same specks on every paper | Same noise at the same place | A different offset per material (`SEED`) |
| Felt, blueprint, cut paper: a texture filling a shape | It has a surface, but no place, no air and nothing happening | Give the world a far ground and a near one, and one small thing that is alive in it (`life`): a fox, an ant, a needle |
| Snow like sea, hills like clouds | Noise laid on the screen | Lay it on the ground and look along it: `ground` |
| Pond life like a diagram | Lit outlines on a flat colour | Light only what differs from the empty water: `field` |
| Animal like clip art | Lit from the front, with an even outline and feet that skate | Put it against the light, nearly black with a bright edge that hair breaks; a foot stands still while the body passes over it: `fox`, `ant`, `gait` |
| Eye like a curtain | A thin ring of iris round a pupil as wide as the frame: no eye is built so | Go nearer, until the iris fills the picture |
| Blurred garden in squares | Noise that large shows its grid | Soft rounds laid over each other: `garden` |
| Neon poster | Pure colours | Desaturate in `film`, not one by one |
| Cut-outs that read as crosses, then as the letter H | Random shapes mean things | Look at what they say, change the shape |
| Words lost in fur, on stripes, behind beads | Detail grew where the words stand | Shorter, darker hair; dark ink; small beads near the words |

Done when no row of your own gap list is left, and each still holds up at full size
without the reference beside it.

### 4. Judge the finished video, not the page

- Measure grain instead of judging it by eye. In flat patches of 128 pixels of the reference and of
  your **rendered** file, take off the local mean (17 x 17) and compare, at the same brightness, how strong
  the rest is and how alike neighbours 1, 2, 3, 4 and 6 pixels apart are. For `up-again` the reference had
  .89 .69 .46 .24 -.02 (clumps about 4 pixels wide), 1.6 of 255 at grey 44, 3.3 at 60, 4.3 at 100, 5.3 at 137
  and under .5 above 230 and below 12. Grain that is finer, or as strong in black and white as between, is what
  makes a picture look computed.
- A lens blur that turns its rays by chance at every point adds a fine noise of its own. Send the same
  rays from every point, and enough of them (`up-again`, `CAMERA`).
- Crop the **rendered** file at one pixel for one pixel. Compression eats grain first:
  what looked right in `see` had almost gone in the MP4, and the grain had to go up by
  about three quarters. In dark, quiet pictures plain `render` can lose it all:
  `--best` keeps it.
- `oc check` for contrast: texture steals legibility. "anything" fell to 2.2 on
  the fur and is now 7.5 at its lowest. Read the weakest part too: a few bright grains
  under one letter are fine, a whole letter lost is not.
- Grain makes files large (17 s came to about 100 MB). For a small copy, x264 has
  `-tune grain`.
- Set old and new side by side at the same moments. If the difference does not show at
  a glance, it is not finished.

## Other looks

The other pages in [`examples/stage`](../examples/stage/README.md) went through the same
gap list, and each needed its own answer. Ask what the thing **is** first; that decides
which evidence counts. Grain on everything makes every page the same page.

| The look | Evidence it needs | Read |
|---|---|---|
| Print and paper | Thickness and a pale cut edge, shadows that grow where it lifts, ink that misses, inks out of register, one lamp | `sliced-titles`, `paper-collage`, `quiet-pages` |
| Marks by hand | The tool: bristles, a pool where it stops, wet that dries, a smear where it was wiped | `marker-notes`, `marked-transcript` |
| Words in a filmed room | The footage's own softness, white, light side and grain. Then what the word is made of, what shades it and what it shades | `hero-behind`, `signs-in-the-room`, `worn-words` |
| Light | An uneven lamp, fall-off, dust in the beam. It multiplies what it lands on, so the weave shows | `ribbon-of-light`, `signs-in-the-room` |
| Old film | Each stock its own grain; the words exposed into it, under the same scratches | `archive-flicker` |
| Flat and graphic | No dirt. Real numbers, optical margins, states, whole-pixel hairlines, weight in the movement | `guides-and-handles`, `loud-tiles`, `cursors-at-work` |

With people in the shot, stay off faces and bodies: tone and grain go over the whole
picture, and light only where the word's own light would fall.

## Costs and traps

- Light and texture take contrast from words nearly every time: dark type on lit paper
  fell from 14 to 11, a cream letter turned to concrete from 11 to 7. Measure before
  the change as well as after.
- Draw a still material once and keep it (`make` redraws only where `moves` is set).
  Only the camera pass needs to run on every frame. 17 s at 1080p, 8 samples, takes
  about 85 s on the Mac mini.
- Make the material larger than the frame (`OVER`), so drift and blur have something to
  reach for.
- Heights need 16 bits: with 8, gentle slopes light up as steps. `make` splits them over
  two channels, and reads them back with `texelFetch`, as blending the two is wrong.
- A browser keeps only a few WebGL contexts alive. Hand each back with
  `WEBGL_lose_context` before making the next.
- A 2D canvas reaches a shader with its colour already multiplied by its alpha. Divide
  before turning it into light (`over.rgb / over.a`), or soft edges and shadows go dark.
- `filter = "blur()"` on a canvas that is mirrored (a negative scale) draws nothing.
- The shaders sit in JavaScript template strings: a backtick in a shader comment ends
  the string and the page goes black. `see` prints the error.
- A slow page is slow in one place, and seldom where one thinks. `see` with one `--at`
  tells how long a picture took, but the first holds all that is made ready: call the
  drawing four times in a copy, and a third of the difference is what a frame costs.
  Then, in this order:
  - `isnan()` or `isinf()` anywhere makes the whole shader 2 to 4 times slower. Ask the
    bits: `(floatBitsToUint(x) & 0x7f800000u) == 0x7f800000u`. The picture stays the same.
  - `gl.finish()` after every pass can cost as much as the passes. Every eighth will do.
  - Light that is smoothed afterwards, or lands on a small map, needs far fewer rays than
    one gives it: a quarter to a third showed nowhere. `stage.rays` cleans with 6 to 8.
  - A tiny glint is taken for a speck and cleaned away: make it wider.
  - Up to six Chromes draw a film, and each would make ready for itself, all on one
    graphics card. What takes a second or more goes into `stage.once`: one makes it, the
    others get it (`lit-by-sound`, `lightOf`; `the-fan-in-the-basement`, `bake`).
  Put old and new side by side at several moments, small lights and shaded sides first.
- While you work on a heavy page, `see` and `render` with `--draft`: a quarter of the points, the
  same layout. Judge grain, fine edges and small type on the whole picture. WebGL of your
  own follows only if its sizes come from `stage.scale` (`candle-clock`, `W` and `H`).

## The limit

If a real picture of the thing can be had, start there: [real assets](real-assets.md). This guide's camera pass
then ties the pictures together.

Code gets closest where light and noise do the work: a horizon, snow, embers, a disc, a
lit dial, the moon, a screen. Cloth, glaze and cut paper that fill the frame give
themselves away: there a photograph wins at once. Skip the first two passes for it and give
it to `film` as `lit`, so that it shares one lens, one tone and one grain with everything else.
