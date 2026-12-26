# Which shots are there for the sake of it

Your folder holds videos, 01, 02 and so on: a sheet of pictures (.png), and a text with the time of each picture and the words said, by a
speech recogniser that mishears names. Grey patches cover labels; ignore them. Read only your folder and this file.

In each, find every cutaway: any shot, screen, prop or graphic that leaves the people talking or the main action. Captions don't
count. For each one, imagine it deleted, with the words still running underneath.
- `at`: the second it starts
- `shows`: what it shows, in a few words
- `lost`: what the viewer no longer knows, feels or laughs at. If the words already said it, the picture only illustrates a noun, or
  it shows a result without the action that caused it: null
- `needed`: true or false, following from `lost`

Then `flow`, 1 to 10: is each shot there because of the one before it. And `worst`: the second where that chain breaks
most, with a sentence why. A video without cutaways gets an empty list.

Write only JSON to your answer file, `{"01": {"cutaways": [...], "flow": 5, "worst": {"at": 9.7, "why": "..."}}}`, then reply "done".
