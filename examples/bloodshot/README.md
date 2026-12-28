# Films drawn with Bloodshot

How to make one is in [skills/bloodshot-films](../../skills/bloodshot-films/SKILL.md).

- `small-set`: a red train sets off at a green light, 3 seconds. One Python file writes the model and the movement. Start here.
- `underway`: the model city of [why-did-it-stop](../stage/why-did-it-stop), 22.9 seconds, with real light. `scene.json.gz` holds the
  houses, lines, trains and camera that the page itself works out, so the page's words and sound fit to the picture.
  1. `python glb.py 0 run/city.glb 685` (needs `pip install bpy numpy`) builds the city and writes `run/city.glb` and `run/tracks.json`.
  2. `/opt/bloodshot-films/build underway.blood`, then start `underway` in `run`.
  3. `node words.cjs ../../stage/why-did-it-stop words 0 686`, then `join.sh PICTURE.mp4 words SOUND OUT.mp4`.
