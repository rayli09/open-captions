# Films drawn with Bloodshot

How to make one is in [skills/bloodshot-films](../../skills/bloodshot-films/SKILL.md).

- `small-set`: a red train sets off at a green light, 3 seconds. One Python file writes the model and the movement. Start here.
- `underway`: the city of [why-did-it-stop](../stage/why-did-it-stop), 22.9 seconds, as an architect's model on a table in evening
  sun. `scene.json.gz` holds the lines, trains and camera that the page itself works out, so the page's words and sound fit.
  1. `mkdir plaster && python model.py plaster plaster` (numpy only, 10 seconds) builds the model: `city.glb` and `tracks.json`.
  2. `python looks.py plaster` writes `look.json`: light, lens and every material. Change numbers here, nothing has to be built again.
     `dusk` and `toy` are two other looks of the same city, the model at night and a wooden toy town.
  3. `/opt/bloodshot-films/build underway.blood`, then start `underway` in the folder `plaster`.
  4. `EDGE=-66,86,-56,61 node words.cjs ../../stage/why-did-it-stop words 0 686`, then `join.sh PICTURE.mp4 words SOUND OUT.mp4`.
