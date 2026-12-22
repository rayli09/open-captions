# Finished pages

Ten pages, each made for one real clip. They are here to be read, not picked
from: a new video deserves its own idea, which may borrow from several of these
or from none. The comment at the top of each page says when the idea fits, what
to change first, and which layers and fonts it needs. Times and places belong to
the clip it was made for, and the footage is not in this repository.

| Page | Idea |
|---|---|
| [quiet-pages](quiet-pages.html) | Still magazine pages; crops of the shot act out the verbs |
| [documentary-names](documentary-names.html) | Type below a wide picture; a line grows while someone speaks |
| [one-word-lit](one-word-lit.html) | A calm column where only the word being said has colour |
| [hero-behind](hero-behind.html) | One huge word rises behind the person |
| [on-the-wall](on-the-wall.html) | A tilted lockup stuck to the wall while the camera moves |
| [light-behind](light-behind.html) | Letters mix with the room's light and turn over at a bright window |
| [signs-in-the-room](signs-in-the-room.html) | Words are neon and lit glass that belong to the place |
| [marker-notes](marker-notes.html) | Someone draws on the picture while he talks |
| [paper-collage](paper-collage.html) | People and words cut from paper act out the story |
| [loud-tiles](loud-tiles.html) | Words shove each other, and the footage, around the frame |

## Tricks to lift out

Small pieces that work in any design.

**Time**
- Make the first frame of a move already moved, so the hit lands on the voice:
  `loud-tiles`, `stage.draw`.
- Everything, footage too, on 12 drawings a second for a handmade feel:
  `paper-collage`, `drawing`.
- Grow a line for as long as someone speaks: `documentary-names`, `grow`.

**Type**
- Fill any box using the font's width axis: `loud-tiles`, `fill`.
- Handwriting with no font, from centre lines and a bristle nib: `marker-notes`,
  `strokes` and `pull`.
- Set text on a surface in perspective, from four points: `on-the-wall`, `plane`.

**Footage**
- Hide a shaky cut-out: average it over time, blur it wide, use it as light:
  `marker-notes`, `#lit`.
- Take the old room off a cut-out's rim: `one-word-lit`, `#feather`.
- Let the room's light spill over the person's edge: `hero-behind`, `#wrap`.
- Blur a room with no dark halo around the person: `quiet-pages`, the script.
- Depth in a flat shot, by moving room and person at different speeds:
  `one-word-lit`, `zoom`.
- Footage inside letters on any flat colour: `loud-tiles`, `#video` and `#wall`.
- Crop footage into a tile: `loud-tiles`, `data-view`; `quiet-pages`, `data-crop`.

**Light and material**
- Mix ink with the room in linear light: `light-behind`, the shader.
- Lamps that switch on and light the wall around them: `signs-in-the-room`, `lamp`
  and `shine`.
- Torn paper and scissor outlines: `paper-collage`, `tear` and `snip`.
- Film grain that does not smear under motion blur: `one-word-lit`, `#grain`.
