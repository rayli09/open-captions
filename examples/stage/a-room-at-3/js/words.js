const LOGO = ""; // a file in `assets` that stands in the place of the name at the end, on a blue sky
const TALL = innerHeight > innerWidth, pick = (wide, tall) => (TALL ? tall : wide), SW = pick(1920, 1080), SH = pick(1080, 1920); // a tall page has a narrower heap, its own cameras, and the two friends under the sentence
// Every word and time of the film. b is a beat: BEAT seconds. The tune in tune/make.py uses the same beats.
const BEAT = .375, END = 74, INK = "#1d2340", RED = "#ff4d4d", BLUE = "#3478ff", YELLOW = "#ffc928", GREEN = "#1fbf75", PURPLE = "#8a5cff", PINK = "#ff6fae", ORANGE = "#ff8a30", TEAL = "#12b5c9";
// The windows one climbs: [the pointer lands on it, colour, words, what stands in its field, its button]
const WINDOWS = [
  [0, BLUE, "A room at 3", null, "Book"], [4, PURPLE, "Sign in first", "you", "Sign in"], [6, RED, "Wrong password", "••••••", "Again"], [8, ORANGE, "It needs a number", "room3", "Again"], [10, TEAL, "And a capital", "Room3", "Again"], [12, PINK, "And a bird", "Room3", "Again"],
  [15.4, GREEN, "Are you a robot?", null, "robot"], [18, YELLOW, "Cookies?", null, "Yes"], [19, BLUE, "More cookies?", null, "Yes"], [20, RED, "Update now", null, "Later"], [21, PURPLE, "Rate us", null, "stars"], [21.5, TEAL, "Which room?", null, "Any"], [22, ORANGE, "How big?", null, "Any"], [22.5, PINK, "Why?", null, "Because"], [23, GREEN, "Sure?", null, "Yes"], [23.5, YELLOW, "Really sure?", null, "Yes"], [24, RED, "Session expired", null, "Sign in first"], [25, BLUE, "Skip all this", null, "Skip"],
];
const HEAP = [["Oops", "OK"], ["Allow?", "Allow"], ["1 of 214", "Next"], ["Try again", "OK"], ["Sign in", "Go"], ["Agree?", "Agree"], ["Wait", "Wait"], ["Still there?", "Yes"]], COUNTER = "window"; // the windows behind, and the word before the number
const HIGHEST = { wait: "Wait", taken: "Room 4 is taken.", you: "By you.", ok: "OK" }, HINT = "Say what you need", DONE = ["Room 4, 3 pm", "You and a bird. Booked."], DOOR = "Room 4", RATING = "How was the room?";
const BIRD = 12.9, FLY = 25.7, TOP = 33, TAKEN = 35, YOU_DID = 37.6, FALL = 41, GROUND = 42.7, STUCK = 44, PERCH = 44.9, FREE = 45.9;
const ASK = [46.4, 48.4, "a room at 3, for me and a bird"], SENT = 48.9, BOOKED = 49.3, TIMBER = 52, NAME = [56, "Merely"], TAG = [58, "Say it once. It fills in the rest."], ROOM = 64, RATE = 66.4, KICK = 69;
const COUNT = [[0, 1], [24, 17], [25, 18], [32.6, 214]];
