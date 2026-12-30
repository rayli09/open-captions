// ---------------------------------------------------------------- everything you would change for another product
export const NAME = "Thankfully", LINE = "Numbers that move themselves.";
export const LOGO = "";                                            // a file in assets/, used instead of the name at the end and on the screens
export const HALL = "HALL OF HUMANS";                              // over the exhibits
export const NUMBER = "4,812.50", BOXES = ["Sales", "Finance"];    // the number that moves, and from where to where
export const BACKLOG = ["1,190.00", "377.40", "9,025.10", "64.99", "2,308.75"];
// what stands under the glass: [name, line, line]
export const LABELS = {
  office: ["The Office Worker", "Moved numbers by hand", "2026"], monday: ["The Career", "Same number, better chair", "2026 to 2061"], meeting: ["The Meeting", "Nine adults, one number", "2026"],
  after: ["The Empty Chair", "Numbers move by themselves", "2027"], outside: ["Humans, Outdoors", "Rarely seen before 2027", "Please do not feed"],
};
export const YEARS = ["2026", "2035", "2048", "2061"], PROMOTED = ["SENIOR", "MOVER OF NUMBERS"], AWAY = ["GONE", "OUTSIDE"];
export const DONE = ["Monday, 06:00", "318 numbers moved", "0 humans needed"];
export const BRASS = "#d9a441", WALL = "#103833", INK = "#1b1a17", PAPER = "#f6eedd", HOT = "#ff6b3d";   // the frames, the wall, the writing, the labels, the number that moves
// The guide says the name "Thankfully" once, as an ordinary word. For another name: SOUND = "score-no-name.mp3", and the row "g8" becomes ["g0", "guide", 12.80, "Then one day, the number moved by itself."]
export const SOUND = "score.mp3";
// what is said: who, when (in bars of 1.8 seconds), words. The recordings are assets/sounds/voice/ID.mp3, js/voice.js holds how loud each moment is
export const SAID = [
  ["g1", "guide", 1.05, "This is an office. From the year 2026."], ["k1", "pip", 3.02, "What is it doing?"], ["g2", "guide", 3.52, "Moving a number. From this box... to that box."], ["k2", "bolt", 5.05, "But why?"], ["g3", "guide", 5.60, "We don’t know."],
  ["g4", "guide", 6.32, "And when it was finished, it did it again. Every Monday."], ["k3", "dot", 7.95, "Was it being punished?"], ["g5", "guide", 8.76, "No. It was promoted."], ["g6", "guide", 10.02, "Then nine of them sat down, and looked at the number."], ["k4", "pip", 11.52, "Was it right?"], ["g7", "guide", 12.05, "No."],
  ["g8", "guide", 12.72, "Then one day, Thankfully, the number moved by itself."], ["k5", "bolt", 15.0, "And the humans?"], ["g9", "guide", 15.62, "They went outside."], ["k6", "dot", 17.2, "What’s that one doing?"], ["h1", "guide", 18.1, "Lunch."],
  ["h2", "guide", 19.02, "Come along. The fax machines are next."], ["k7", "pip", 21.12, "It moved!"]];
