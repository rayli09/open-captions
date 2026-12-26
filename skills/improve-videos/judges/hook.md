# Which opening stops the thumb

Your folder holds pairs, NN-left and NN-right: the first seconds of two videos, as a sheet of pictures (.png), and a text with the
time of each picture and the words said. Grey patches cover labels; ignore them. Read only your folder and this file. Judge each pair
alone, by what a tired person scrolling a phone would do.

A stop needs a reason: something happening that is strange, risky, funny or unfinished, or a line that opens a question
about the viewer. A pleasant face starting to talk, a caption that sets a scene, or quick graphics are no reason by
themselves, however well made.

For each pair:
- `stop`: "left" or "right", the one more thumbs stop for. "same" only if you can see no difference at all
- `sure`: 50 to 100
- `left` and `right`: for each, finish "I need to see what happens with ..." in under ten words, or null if nothing is left open

Write only JSON to your answer file, `{"01": {"stop": "left", "sure": 70, "left": "...", "right": null}}`, then reply "done".
