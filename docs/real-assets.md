# Real assets: gather first, animate after

For any film whose shots show things a camera could have seen. Code is best at type, timing,
movement and light; it is worst at surfaces: metal, smoke, skin, cloud. `up-again` is the worked
example: drawn throughout, it took rounds of repair and still looked drawn. With three
photographs and three generated pictures it looked filmed after four looks, with half the shader code.

## 1. List

One row for each thing in each shot: what it is, how large it gets on screen in pixels, where its
light comes from, still or moving, and where it will come from. Done when no row is empty.

## 2. Find, in this order

| Source | Good for |
|---|---|
| The user's own footage, photos, screens, product | Anything about them. Always ask |
| What the project already has | Models, materials, skies |
| Free collections: NASA, museums, Wikimedia Commons, Poly Haven and ambientCG (CC0) | Real places, machines, planets, history; materials, 3D models and light |
| A render from Blender, by `oc layer` | A thing seen from several sides, or a camera moving round it |
| Generated picture or clip | What nobody photographed, or no free picture shows |
| Drawing in code | What the idea wants drawn; sparks, diagrams, interfaces, light |

Look at candidates side by side on one sheet before taking any. Read the licence on the item's own
page. Get the user's yes once for the whole list: files with their size, and the most that
generating may cost. Never pass a generated picture off as something that happened, or as a real
person or product.

## 3. Generate

- Describe it as a photograph: camera and film, where the one lamp stands, what is in focus, wear,
  the background. Name what must not be there: people, logos, readable words.
- Order all pictures of a film with the same words for film and light. They then match before any grading.
- One place in several lights or weathers: order one, then each other as an edit of it. They stay close enough to fade
  into each other (`one-word-a-day`). Edits are timid with light and keep old shadows; where a lamp has to be exact,
  order the place in even light and work the lamps out: `lit-by-sound`, `room.py`.
- A thing before and after (milk at the rim, milk running over): the after as an edit of the before. A front in code
  then wipes one over the other: `somebody-should`, `boiling`.
- Things to be cut out: ask for a transparent background, whole, with a wide empty margin.
- Models ignore exact sizes, angles and even spacing, and fill faces of clocks and pages with nonsense. Order dials
  and paper empty, put type on in code, and fit the rest in preparation.
- Fire, smoke, water, dust: ask for a clip, camera locked, on pure black. Black adds itself to a
  picture without a cut-out. Use what is clean of it: the first second is often the effect
  starting up, and the edges of the frame go wrong first.
- Stills first, they cost a tenth of a clip. A model that refuses an order has answered: draw that thing.

## 4. Prepare

Keep originals out of the repository; `assets/` gets only what the page uses, small.

- **Size**: as many pixels as its nearest shot needs, not more. A sixth of a megabyte to one a picture is usual.
- **Cut out** along a traced outline, moved to the strongest edge near it row by row and smoothed.
  Against a flat, wrong colour every fault shows. Save as WebP with alpha.
- **Clean**: paint over emblems, names, flags and faces that the story does not need.
- **Greys**: weigh red, green and blue so that the subject parts from what is behind it. Film was never one mix.
- **Its own light**: divide a surface by a strong blur of itself, and lamp and shade are gone; the page then lights it.
  Extend a surface by fading edges over each other: mirrored, its folds turn into a kaleidoscope.
- **Fit** things that share a line across cuts, a rim, a pupil, a horizon: trace it, fit a circle, move the picture onto it
  (`every-circle`, `one-horizon`).
- **Unroll** what is curved, such as a horizon, into a straight strip; the page can bend it anywhere.
- **Clips**: 20 to 40 pictures in one sheet, sampled by number. Mirrored, later or larger it is a second one.
- One line each in `assets/credits.json`: file, title with what was changed, by, from, licence.

## 5. Make them one film

- Bring all to the same black, white and contrast first, each by one number.
- A picture has been printed once. Under a film look with its own curve, take some of that back first, or it turns to soot:
  `light` in `somebody-should`.
- One lens, halo and grain over everything, last: `CAMERA` in `up-again`,
  or `film` in [realistic detail](realistic-detail.md).
- Things in one shot light each other. Without the glow of the fire on it, the rocket is a sticker.
- Look for straight edges where a picture ends. They show in the soft and dark frames, not in the bright ones.
- Move the camera a little on every still: nearer, a drift, a gate that shakes.

- Photographs have harder contrasts than drawings. Fast cuts, pans and rushing lines that were calm may flash now, and
  thin words fade into them: `oc check` again, and expect to darken, slow or soften.
- `see` never runs the sound. If a drawn thing gave the score its notes, listen again.

Done when a still of every shot, seen beside the others, could be from the same camera.
