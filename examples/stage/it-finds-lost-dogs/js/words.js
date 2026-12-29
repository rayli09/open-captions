// Every word and time of the film. b is a beat: BEAT seconds. The tune in tune/make.py uses the same beats.
const BEAT = .4, END = 81, DARK = "#0a0612", PALE = "#fff6ea", GOLD = "#ffc25c";
const BORED = { a: "#ff8a4a", z: "#b04cff", rim: "#ff7a5e", glow: "#ff6a5a", light: ["#f5334d", "#ff8f29", "#80149e", "#3d1ab3"] }; // the bar, the outlines, new words, and the light itself, before
const AWAKE = { a: "#d2ff5e", z: "#23d6a0", rim: "#b8f05a", glow: "#c8ff5a", light: ["#b8f233", "#0dc78c", "#05669e", "#1af29e"] };  // and after the one good answer
const METER = "Attention"; // what the bar measures
const PRESS = 1.6, HINT = "Practise your pitch", ARRIVE = [2.6, 7]; // the microphone, then the audience opens its eyes
// The founder in the film pitches an app that finds lost dogs, and a dog comes to sit in front: that is the story and can stay. Yours is the app that listens: HINT, METER, NAME, TAG.
// what is said: [from, to, words, who: 0 the founder, 1 the audience]. Words come one after another, a STEP apart
const SAID = [[7.6, 11.9, "It all began in 1987."], [12, 15.9, "My grandfather had a farm."], [16, 18.4, "Next slide."], [18.5, 20.9, "Slide 4 of 96."], [21, 24.9, "The market is 4.2 trillion."], [25, 27.9, "This is our team."], [28, 31.2, "All 41 of them."],
  [37, 40.8, "What does it do?", 1], [42, 48.8, "It finds lost dogs.", 0, 1], [49, 51.9, "Press once,"], [52, 56.8, "and everybody nearby looks."], [57, 61.8, "Found in 9 minutes."], [62, 64.7, "Slide 1 of 1."], [73.8, 82, "Wait. What happened in 1987?", 1]];
// the camera: [beat, whom it looks at (row, seat; row -1 is everybody), how close, how long it takes to get there; 0 is a cut]
const VIEW = [[0, -1, 0, 1, 0], [12, 2, 2, 1.95, 0], [16, -1, 0, 1, 0], [21, 3, .5, 1.5, 0], [25, -1, 0, 1, 0], [28, 2, 4, 2.3, 0], [34.3, -1, 0, 1, 1.8], [36.3, 3, 1, 1.7, 1.2], [44.8, -1, 0, 1, .9], [46.4, 3, 3, 1.75, 0], [49, -1, 0, 1, 0], [57, 3, 2.6, 1.45, 0], [62, -1, 0, 1, 0], [71.4, 1, 8, 3, 1.5]];
const STEP = .42, YAWN = [12.5, 32.5], LAST = 34, ASK = 36.4, WAKE = 45, DOG = 46.6, BUTTON = [49, 51, 56.6], HAPPY = 57, NAME = [65, "Convincingly"], LOGO = "", /* a file in `assets` in the place of the name; the ground is dark and green */ TAG = [67.4, 73.4, "Bore us first."], KEVIN = [71.6, 73.2];
