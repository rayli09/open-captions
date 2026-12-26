# Which one gets watched

You are scrolling a phone at night, tired and hard to impress. Your folder holds pairs of videos, NN-left and NN-right: a sheet of
pictures for each (.png), and a text with the time of each picture and the words said, by a speech recogniser that mishears
names. Grey patches cover labels; ignore them, and draw nothing from sharpness or size. Read only your folder and this file. Judge
each pair alone.

For each pair, "left" or "right", and "same" only where you can see no difference at all:
- `watched`: which would more people watch to the end and pass on
- `talk`: which sounds more like someone telling a friend, not reading out an advert
- `proof`: which lets you see the product do what is claimed, an action and then its result
- `filmed`: which looks more as if a person filmed real people and places
- `sure`: 50 to 100, about `watched`
- `why`: one sentence with the seconds that decided it
- `left` and `right`: for each, the second you would swipe away and why, or null if you would stay

Write only JSON to your answer file, `{"01": {"watched": "left", ...}}`, then reply "done".
