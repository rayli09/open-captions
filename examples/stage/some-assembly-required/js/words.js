// ---------------------------------------------------------------- what is written over the pictures
const BEAT = .48, FPS = 25, PER = 6; // 125 beats a minute, and six pictures to a beat
const PICTURES = 246, FIRST = 23, FLOW = 28.4, FAST = 2.4; // in beats: the first order rolls, then all the others, and how long each takes
const SIGNS = [ // [from beat, to beat, words, clock in minutes]
  [7, 9.5, "Some assembly required."],
  [18, 19.5, "4 minutes|later", 4], [19.5, 21, "9 minutes|later", 9], [21, 22.8, "12 minutes|later", 12],
  [32.2, 34, "And nobody|typed a thing."], [34.6, 38, "Also fits one cat."]];
const COUNT = ["order|in the books", "orders|in the books"], TAGLINE = "Big setups, one step at a time.";
