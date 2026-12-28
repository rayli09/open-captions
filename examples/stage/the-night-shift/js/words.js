// All that is written over the film. What stands on the table (the list, the invoice, the letters, the drafts) is in `blender/tex.cjs`.
const BAR = .9, NAME = "Quietly", TAG = ["Does the small jobs", "while you sleep."];
const JOBS = [ // [from bar, to bar, when it is done, words]
  [9, 11, 10.36, "Chase the invoice"], [11, 13, 12.34, "Say hello to Priya"], [13, 15, 14.36, "Fix the file name"], [15, 17, 16.66, "Answer 43 emails"],
  [17, 18, 17.8, "Bin the old drafts"], [18, 19, 18.66, "Mend the broken link"], [19, 21, 20.06, "Shorten the meeting"], [21, 22, 21.7, "Water the cactus"]];
const SAID = [ // [from bar, to bar, words, x, y, size]. The person is never seen, only heard
  [.35, 2.42, "I’ll do it all tomorrow.", 1545, 190, 66], [26.55, 27.75, "Hello?", 1560, 330, 150], [28.12, 28.72, "Huh.", 1590, 330, 130],
  [31.3, 32.4, "Huh.", 1545, 200, 130], [32.4, 33.95, "I already did it all.", 1545, 200, 74], [37.25, 38.95, "Why does the cactus smell of coffee?", 960, 130, 78]];
