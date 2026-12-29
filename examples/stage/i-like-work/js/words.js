// The cut: when each piece of old film starts, and the ink it is printed in.
const SHOTS = [[0, "#ff5a36"], [1.35, "#ffb000"], [2.75, "#1f9e8f"], [6.05, "#ff7aa8"], [8.15, "#ff5a36"], [10.25, "#e8345c"], [12.45, "#3b7de0"], [15.2, "#ffb000"], [18.05, "#1f9e8f"], [21, "#1f9e8f"], [22.86, "#ff7aa8"], [25.6, "#3b7de0"], [27.65, "#ffb000"]];
// The labels: [first words said, what is punched, x, y, tilt, height, colour]. x and y are where the left end sticks.
const R = "#c4161c", B = "#1c49a8", G = "#0d6b45", K = "#17171a", Y = "#c87f00", V = "#5b2a86";
const LABELS = [
  ["I like", "I like", 90, 1210, -7, 190, R], ["work", "work.", 270, 1410, -4, 250, R],
  ["It fascinates", "It fascinates", 60, 1330, 5, 142, B], ["me", "me.", 560, 1530, 5, 190, B],
  ["I can", "I can sit", 60, 330, -3, 150, K], ["and look", "and look at it", 90, 520, -3, 132, K], ["for hours", "for hours.", 60, 1500, 4, 180, R],
  ["I love", "I love to", 70, 250, 3, 160, V], ["keep it", "keep it", 330, 440, 3, 190, V], ["by me", "by me.", 260, 1230, -8, 220, R],
  ["The idea", "The idea of", 70, 1180, -5, 130, G], ["getting rid", "getting rid", 90, 1340, -5, 158, G], ["of it", "of it", 420, 1520, -5, 190, G],
  ["nearly", "nearly", 80, 300, -6, 160, K], ["breaks", "breaks", 90, 1290, 6, 220, R], ["my heart", "my heart.", 130, 1530, 4, 180, R],
  ["My study", "My study", 80, 260, 2, 160, B], ["is so", "is so full", 200, 440, -2, 170, B], ["of it now", "of it now", 90, 1510, -3, 170, B],
  ["that there", "that there is hardly", 40, 1010, -88, 96, G], ["an inch", "an inch", 250, 230, 0, 210, R], ["of room", "of room", 250, 455, 0, 210, R], ["for any", "for any more.", 160, 1610, 2, 142, G],
  ["some of", "some of the work", 60, 240, -2, 112, K], ["that I", "that I have by me", 80, 380, 1.5, 106, K], ["now has", "now has been in", 60, 1430, -2, 118, B], ["my possession", "my possession", 90, 1580, -2, 132, B],
  ["for years", "for years", 70, 260, -4, 178, R], ["and years", "and years,", 230, 470, 3, 168, R],
  ["and there", "and there isn’t a", 50, 1330, -4, 122, V], ["finger-mark", "finger-mark", 60, 1480, -4, 162, V], ["on it", "on it.", 480, 1670, -4, 180, V],
  ["I take", "I take it down", 60, 270, 4, 136, G], ["now and", "now and then,", 90, 1610, -3, 144, G],
  ["and dust", "and dust", 90, 320, -5, 190, R], ["it", "it.", 640, 520, -5, 220, R],
];
// Drawers get their own years while "years and years" is said.
const DRAWERS = [21.1, 22.9, 1889];
