const LOGO = ""; // a file in `assets` that stands in the place of the name at the end, on a warm red sky
const TALL = innerHeight > innerWidth, pick = (wide, tall) => (TALL ? tall : wide), SW = pick(1920, 1080), SH = pick(1080, 1920); // a tall page has its own cameras, and the balloons hang over each other
// Every word and time of the film. b is a beat: BEAT seconds. The tune in tune/make.py uses the same beats.
const BEAT = .42, END = 72, INK = "#2a1233", RED = "#ff2f4f", PINK = "#ff7fb8", HOT = "#f2358c", BLUE = "#2f6bff", ORANGE = "#ff8a1f", YELLOW = "#ffc91f", MINT = "#19c79a", VIOLET = "#8b4dff", WHITE = "#fffaf4";
// What you ask: [typing starts, typing ends, sent (0 is never: the next one takes its place), words, colour]. What is sent becomes a balloon.
const ASKS = [
  [-.5, 1.3, 1.6, "Plan our wedding.", RED], [2.6, 3.6, 3.9, "Something small.", HOT], [7.4, 8.7, 0, "actually one more thing", ORANGE], [9, 9.7, 10, "200 guests", ORANGE], [13, 13.8, 0, "one more thing", BLUE], [14.1, 14.6, 14.9, "a horse", BLUE],
  [17, 18.1, 18.4, "can the horse sing?", HOT], [24, 24.4, 24.6, "swans", MINT], [25.4, 25.9, 26.1, "a castle", VIOLET], [26.9, 27.5, 27.7, "a bigger castle", YELLOW], [28.4, 29.1, 29.3, "my ex is coming", RED], [30, 30.5, 30.7, "hide my ex", BLUE],
  [40.6, 41.6, 0, "actually", HOT], [42.6, 43.4, 43.9, "let’s elope", HOT], [63.8, 64.8, 0, "actually one more thing", RED], [65.2, 65.8, 66.2, "tell Mum", RED],
];
const REPLIES = [[4.6, 7, "Done."], [18.9, 21.4, "It can now."], [35.6, 39.6, "Anything else?"], [50.4, 53.4, "The horse is ready."], [67.2, 71.2, "You tell Mum."]]; // [from, until, words]
const COUPLE = 4.2, ARCH = 4.9, FEW = 5.6, MANY = 10.1, HORSE = 15, SING = [20, 24], SWANS = 24.7, CASTLE = 26.2, BIGGER = 27.8, EX = 29.4, HIDE = 30.9, LIFT = 32.4, POPS = 45, LAND = 50, MOUNT = 51.4, RIDE = 53, NAME = [56, "Additionally"], TAG = [58, "Change your mind. It keeps up."], ENDING = 63;
