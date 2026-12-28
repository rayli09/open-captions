// All that is written in the film. The calendar pages, stamps and name plates are in `blender/tex.cjs`, because they stand on the table.
const BEAT = 14 / 30, NAME = "Mutually", APP = "My people";
const OPEN = ["Have your people", "call my people."];
const ASK = "Dana wants lunch this week. Shall I ask her people?", YES = "Yes, please.";
const TALK = [ // [from beat, to beat, whose, words]
  [15.15, 16.5, 0, "Tuesday?"], [18.15, 19.5, 0, "Wednesday?"], [20.9, 22.0, 0, "Friday?"],
  [23, 23.5, 0, "No."], [23.5, 24, 1, "No."], [24, 24.5, 0, "No."], [24.5, 25, 1, "No."], [26, 26.5, 0, "No!"], [26.5, 27, 1, "No!"], [31.5, 33.9, 2, "Deal."], [44.3, 45.9, 0, "Same time next week?"], [46.0, 47.9, 1, "Dentist."]];
const DONE = ["Lunch with Dana", "Thursday, 12:30"], NOTE = "It took 41 messages. You wrote one.", THUMB = "👍";
const LINE = ["They talk.", "You eat."];
const TAG = ["Assistants that settle it", "with each other."];
