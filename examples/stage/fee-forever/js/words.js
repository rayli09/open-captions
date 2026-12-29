const LOGO = ""; // a file in `assets` that stands on a white tile in the place of the name at the end
const UP = innerHeight > innerWidth, pick = (wide, tall) => (UP ? tall : wide), SW = pick(1920, 1080), SH = pick(1080, 1920); // a tall page breaks the lines in two and has its own cameras
// Every word and time of the film. b is a beat: BEAT seconds. The tune in tune/make.py uses the same beats.
const BEAT = .4, END = 72;
const DAY = ["#6a4bff", "#a04cf0", "#ff5a7a", "#ff6a4a", "#ff7f32"], NIGHT = ["#2b178f", "#4a1c9c", "#a02058", "#a83028", "#b04a10"]; // the ground and its shadows from morning on
const WALLS = [["#3a1fb8", "#7a2aa8", "#b03a50"], ["#a996ff", "#f0a0d8", "#ffc09a"]], DARK = "#170b3f", ALARM = "#ffe14a", HOT = ["#a3104f", "#e0246f", "#ff2f7d"], CLIPS = ["#6b2bd9", "#c04bff", "#ff5fa8"]; // letters at the foot and at the top; bubbles; a wrong letter; the button; the paper clip
const VESTS = ["#ffd21f", "#2de0c0", "#ff5fa8", "#ffd21f", "#38b6ff", "#ff5fa8", "#2de0c0", "#ffd21f"];
// The email. A line is [before, after, from, until]: between the two beats the wrong letters go and the right ones come.
// In the second line two letters change places, in the third one letter is carried in, in the others any letters sink and rise. A "|" is where a tall page breaks the line; without one it finds a place itself.
const MAIL = [
  ["Dear |[First name],", "Dear |Anna,", 4.6, 6.4],
  ["We love our |costumers.", "We love our |customers.", 12.6, 15.4],
  ["It is fee |forever.", "It is free |forever.", 24.2, 26],
  ["See |attached.", "See |attached.", 0, 0],
  ["Sale ends |31 June.", "Sale ends |30 June.", 38.6, 40.2],
  ["Kind regards, |Tom", "Kind regards, |Tom", 0, 0],
];
const LAST_LINE = "Sent from |my fridge.";
// What the crew says: [from, until, line, letter it stands at (the first is 0, a "|" does not count), words]
const SAYS = [[1.6, 4.2, 0, 8, "Who is First name?"], [6.8, 8.6, 0, 6, "Hi, Anna."], [10, 12.4, 1, 14, "Costumers?"], [18.4, 20.6, 2, 7, "FEE?!"], [20.8, 23, 2, 8, "Get an R!"], [29.4, 31.6, 3, 9, "Attached what?"], [36.2, 38.4, 4, 11, "June has 30."], [62.6, 65, 6, 6, "Did we check that one?"], [65.4, 67, 6, 13, "Yes."], [67.6, 71.2, 6, 13, "It’s true."]];
const CLIP = [31.4, 34], SEND = 46.6, AWAY = 47.6, NAME = [50, "Carefully"], TAG = [52.4, "Reads it before 40,000 people do."], ENDING = 61, BUTTON = "Send", CLOCK = ["8:41", "9:00"], TO = "to 40,000 people at 9:00";
