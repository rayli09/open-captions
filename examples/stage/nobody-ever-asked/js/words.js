// ---------------------------------------------------------------- everything you would change for another product
export const NAME = "Cordially", LINE = "When people leave, their keys do too.";
export const LOGO = "";                                            // a file in assets/, used instead of the name on the card and at the end
export const COUNT = 41;                                           // how many strangers live in the house. There are places for 41, a smaller number leaves some empty
export const REVEAL = ["people who left", "still have a key"];     // under the big number, when the whole house is seen
export const LABELS = {                                            // the tag that hangs from a key: [who, since when]
  gary: ["Gary", "left in 2019"], agency: ["The agency", "one project, 2022"], interns: ["Interns", "every summer"],
};
export const CARD = { top: "You are all", name: "invited to leave.", inside: true, other: ["You are all warmly", "invited to leave."], rows: [["Gary", "left 2019"], ["The agency", "ended 2022"], ["Interns", "3 summers"], ["Everybody else", COUNT - 5 + " more"]], button: "Send" };
export const BACK = "keys back";                                   // under the counter on the key board
export const LEAF = "#2f5d50", BRICK = "#c65a43", CREAM = "#fbf1dc", INK = "#2b1d18", BRASS = "#e0aa3e", NIGHT = "#131a3a";   // the house front, the roof, the paper, the writing, the keys, the night
// Ana says "cordially" once, as an ordinary word. For another name: SOUND = "score-no-name.mp3", and the row "a8" becomes ["a0", "ana", 15.12, "You are all warmly invited... to leave."]
export const SOUND = "score.mp3";
// what is said: who, when (in bars of 1.6 seconds), words. The recordings are assets/sounds/voice/ID.mp3, js/voice.js holds how loud each moment is
export const SAID = [
  ["a1", "ana", 1.25, "Ben. Who is that?"], ["b1", "ben", 2.30, "That’s Gary. He left in 2019."], ["a2", "ana", 4.34, "He’s eating."], ["b2", "ben", 5.05, "Well, he still has a key."],
  ["a3", "ana", 6.05, "And her?"], ["b3", "ben", 6.52, "The agency. We did one project."], ["a4", "ana", 8.08, "And them?"], ["b4", "ben", 8.52, "The interns."], ["a5", "ana", 9.18, "From which summer?"], ["i1", "interns", 9.80, "All of them."],
  ["a6", "ana", 10.65, "Good night, Ben."], ["b5", "ben", 11.32, "Good night, Ana."], ["g1", "gary", 12.12, "Good night, Ana."], ["a7", "ana", 13.34, "How many are there?"],
  ["a8", "ana", 15.10, "You are all cordially invited... to leave."], ["g2", "gary", 18.12, "Oh. Nobody ever asked."], ["b6", "ben", 22.30, "It’s so quiet."], ["g3", "gary", 23.58, "I forgot my spoon."]];
