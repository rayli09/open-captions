---
name: bloodshot-films
description: Make 3D films with real light, shadows and materials in Bloodshot, a path tracer driven by code. Use for any film or shot with 3D things in it, such as a model city, a product or a machine, when a browser's 3D looks flat or plastic, or when Blender is too slow.
---

# 3D films with Bloodshot

[Bloodshot](https://github.com/anomalyco/bloodshot) (MIT) draws 3D scenes with traced light. We use it for 3D and lay words, cards
and sound over its pictures. Blender stays the way back when it can't do something.

Measured on Underway, a model city, 1920x1080, 16 samples, 2026-12-28:

| Machine | Bloodshot | Blender's Cycles |
|---|---|---|
| Mac mini, its graphics card | 2.4 to 2.6 s a picture | 8.9 s |
| Cloud machine, 4 cores, no graphics card | 87 s | 127 s |

So stills are made anywhere, and films where there is a graphics card. On the studio's machine `studio-bloodshot` renders on a rented NVIDIA card at RunPod by default.

## Set up

On Ubuntu 24.04: `sudo bash skills/bloodshot-films/setup.sh`, one to three minutes. It installs one fixed version, because the project
changes many times a day, checks every download, and builds the player to `/opt/bloodshot-films/player`. If a download has changed,
put the right archives into a folder and set `CACHE` to it. On a Mac, take the same commit (it is in the script), run
`./scripts/bloodshot setup --no-oidn` there and build `player.blood` with it.

Where `studio-bloodshot` is in PATH, it is already set up. On the studio's machine it sends the player (`model.glb` and
`film.json` in the current folder) to a RunPod graphics card through the studio: `studio-bloodshot --stills look --at f0,f45`
for stills, `--still FILE --at T` for one, and `--render OUT.mp4` for a film. Wear in `looks` (`mottle`, `micro_bump`,
`roughness_breakup`, `streaks`, `grime`, `corners`) is baked into textures on the card automatically. `BLOODSHOT_LOCAL=1` runs
the local processor player instead (it unpacks on first use). `studio-bloodshot build FILM.blood` builds a film with its own
Blood code locally; the card runs the player only.

## A film without new code

[player.blood](player.blood) films two files, which any language can write:

- `model.glb`: the things, in metres, y up. A node that moves is called `thing:material`, one that stands still `material`. Moving
  things are modelled around their own middle. Things that share a shape should share the mesh: 3,000 trees then cost five.
- `film.json`: `shots`, one per picture, with `eye`, `at`, `fov`, `focus`, `lens` (blur); `ways`, for each moving thing its place per
  picture, `[x, y, z, turn]` or `[x, y, z, qx, qy, qz, qw, size]`; `looks`, how each material is worn, and what glows; `cuts`, the
  pictures at which the camera jumps; `shutter`, how many pictures long it stays open, `[0.9]` or one number per
  picture; and the light: `sun_from`, `sun`, `sky`, `zenith`, `haze`, `exposure`, `contrast`.

Start from [small-set/make.py](../../examples/bloodshot/small-set/make.py), a train that sets off at a green light: it writes both with
nothing but numpy. Blender's Python (`pip install bpy`) can build finer shapes and export the GLB.

```sh
python3 make.py
BLOODSHOT_SPP=8 studio-bloodshot --size 640x360 --scale 1 --stills look --at f0,f45,f89
```

[underway](../../examples/bloodshot/underway) is a whole film made this way, with code of its own (`underway.blood`) because its haze,
its shutter and its samples change with the camera. Its light and materials are all in one file, `looks.py`.

## The same film drawn by a page

[rooms.js](../../examples/stage/who-approved-the-chair/js/rooms.js) reads the same `model.glb` and `film.json`, packed with gzip, and draws them
in WebGL2. Copy it into a page, call `const draw = await rooms(canvas)` and then `draw(t)` in `stage.draw`. The model stays part of the page, so
whoever adapts the film can change what is in it and draw it with `oc render` alone.

Measured on a 25.6 second film, 768 pictures at 1920x1080, on the Mac mini: 16 seconds with 32 quick pictures in each, where Bloodshot needs about 14
minutes. Without a graphics card about four seconds a picture. Side by side the two look nearly the same for solid, matt things in clear light.

Light bounces from what a lamp or the sun shines on, in that thing's colour, unless film.json gives one tint (`bounce`). Polished floors, brass and
glasses show what the picture itself shows (`mirrors: true`, always on for scenes out of Blender). Take Bloodshot for glass and water that bend light,
for true mirrors and for worn surfaces, which the page can't draw.

Scenes built by a Blender script work too: [export.py](../../examples/stage/call-my-people/blender/export.py) runs the script, draws nothing, and writes the
same files, with up to four lamps, colours and pictures on surfaces, shapes that bend (cards, paper) and Blender's own way from light to colour. The
script needs a function `scene(k)` that sets everything for picture k. Give the cuts as `CUTS_AT`, a list of picture numbers, or moves of the camera are taken for cuts and stay sharp. The pages `all-in`, `firstly-lunch` and `found-a-bug` are made this way: from
15 to 30 minutes of drawing in Blender to 56 to 88 seconds in the page (on the Mac mini), and each page is 4 to 6 MB instead of 16 to 23. It reads the usual surface
settings, one noise pattern for colour and one for bumps. Of see-through things it keeps only how much shines through. Put its picture and Blender's side by side
once (`oc see` and one `scene(k)` still) before you trust it with a new scene.

## Decide the picture before you render it

Underway's first version had correct light, shadows and materials, and looked like a city-building game. The second is drawn by the
same renderer and looks like a film. What changed was never the renderer. Each point is a reason, not a rule:

- **Say what the thing is, in one sentence.** "A city" has no answer to which grass, which cars, how much dirt. "An architect's model
  of white card and birch on a dark table, late sun" answers all of them, and small size stops being a weakness: people like to
  look at a well-made model. It is also cheaper, for it needs one seventh of the houses.
- **Give the strongest colour to the story.** Green lawns and turquoise water were as loud as the trains. Colour on the trains and
  their lines alone needs no arrows. Take colour away from everything else first, before making the subject louder.
- **Show the edge.** A city to the horizon is wallpaper. One that ends, on a table, is a thing one could walk around.
- **Group, and leave gaps.** Hundreds of equal houses give the eye nowhere to land. Towers in one place, terraces, courtyards, a park,
  one wooden house among white ones: then there is a place to look, and rows no longer flicker as they pass.
- **Low sun from the side, slightly soft, and a cooler sky.** Long shadows show shapes that noon light hides. Midday is even, so
  everything matters equally.
- **Light near the lens, haze far away, focus on the subject.** Three depths are what makes a picture deep. Too much blur, though,
  loses the subject: a lens opening of 0.45% of the distance was enough close by, 1% hid the train.
- **Put in something with a size and a wish.** Little wooden people waiting on the platform tell the scale, and that somebody is waiting.
- **Two or three materials close to each other** (card, birch, brass) look designed. One of each kind looks collected.
- **Try unlike pictures, not settings.** Three different ideas at 640x360, the same three moments, side by side with the old one, took
  under half an hour. Changing numbers in the first one for hours would not have led there. At night was the most dramatic and lost,
  because the lines gave up their colours, and those told the story.

## Settings that worked

- **Colours pale by themselves** through the film look, so they go in 20% stronger (`rich`), greens hardly at all. Exposure 0.74,
  contrast 1.2.
- **Sun and sky are counted differently.** With a sky of about 0.15 the sun needs about 9, or no shadows show.
- **Wear, but little.** `mottle` 0.35, `micro_bump` 0.1 to 0.35 and a few `streaks` make stone, plaster and grass. More looks dirty.
- **Cut the edges** of every box a little, so that they catch light. Give windows depth when the camera comes near.
- **Haze starts behind what the shot is about.** Haze from the lens on makes everything grey.
- **A thing that glows shows no sunlight.** Don't use `glow` to brighten paint, make the paint lighter.
- The empty sky is dark blue: look down a little, or put something behind.

## Grain and flicker

- 16 samples are enough for a film in motion, 8 for a draft. 32 cost twice the time and could hardly be told apart.
- Its denoiser for Macs (OIDN) crashed on the Mac mini and isn't needed.
- **Rows of light and dark things that slide past flash**, such as sunny roofs with dark gaps between them. Underway counted up to 7
  a second, the same in a small draft as in full size. What helped was a longer shutter, `shutter` in `film.json` (1 is a whole
  picture long): 1.5 near the ground, 2.2 where dark trains sweep past close to the lens, 2.8 in the flight over the city. What the
  camera follows stays sharp. `oc calm DRAFT.mp4 OUT.mp4` prints how long the exposure must be for each second: use its
  numbers for the render, that is quicker than guessing. A weaker sun didn't help.
- **A cut needs its place in `cuts`.** Without it the picture at the cut smears from one shot into the next, and so does everything
  that is put away under the floor. The player closes the shutter there by itself.
- **Strong blur is grainy.** Give 40 samples to the pictures with a shutter over 1.9, 18 to the others.

## On a graphics card under Linux

Bloodshot can't work out wear there and falls back to the processor; `studio-bloodshot` on the studio's machine runs `bake.py`
automatically before sending a film to RunPod. To do it by hand, `python3 bake.py model.glb film.json OUT` puts the wear into
picture tiles inside the model (streaks, grime and dark corners are left out). Tried with Mesa's software Vulkan: the picture
then matches the processor's.

## In this order

1. Stills at 640x360 over the whole film, in one sheet. Fix shape, light and colour here: a still costs seconds.
2. The whole film at 640x360 with 8 samples. On the Mac mini all 686 pictures of Underway took two minutes.
3. `oc check DRAFT.mp4` for flashes. Without a graphics card, 40 pictures at 320x180 with 4 samples take a minute and count the same. More than three in a second must go before anything larger is drawn.
4. Full size, 16 samples, then words and sound ([join.sh](../../examples/bloodshot/underway/join.sh); words from a page:
   [words.cjs](../../examples/bloodshot/underway/words.cjs)), then `oc check` once more and a look from start to end.

`BLOODSHOT_SPP` sets the samples. On a machine without a graphics card set `BLOODSHOT_TRACE=cpu`.

## For more

Bloodshot brings its own skill, and it is good: `/opt/bloodshot-films/bloodshot/skills/bloodshot/SKILL.md` with its references on
materials, light, cameras, cloth, water, breaking things and sound. Read the reference for the job before writing Blood code; its commands
run in `/opt/bloodshot-films/bloodshot` through `/opt/bloodshot-films/as.sh` (on the studio's machine, `studio-bloodshot as ...`).
`studio-bloodshot build FILM.blood` builds a film with code of its own.
