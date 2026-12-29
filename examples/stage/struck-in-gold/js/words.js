// ---------------------------------------------------------------- everything you change for your own product
// The coins: what is on them (a picture in assets/reliefs, how large, how far up), what is written round them, and the year or the small word below.
const COINS = [
  { of: "horse", round: "ALEXANDER · CONQUERED · EVERYTHING", below: "326 BC" },
  { of: "lion", round: "HERCULES · KILLED · A · LION", below: "TWICE", size: .95 },
  { of: "bust", round: "CAESAR · CAME · SAW · CONQUERED", below: "47 BC" },
  { of: "chair", round: "LEFT · THE · MEETING", below: "2026" },
  { of: "clock", round: "SNOOZED · ONLY · ONCE", below: "2026", size: .94 },
  { of: "plant", round: "KEPT · THE · PLANT · ALIVE", below: "2026" },
  { of: "phone", round: "CALLED · MOTHER · FIRST", below: "2026" },
  { of: "laptop", round: "CLOSED · FORTY-ONE · TABS", below: "2026", size: 1.04 },
  { of: "boots", round: "WENT · OUTSIDE", below: "TWICE" },
  { of: "cake", round: "SAVED · DAVE · A · SLICE", below: "2026" },
  { of: "plunger", round: "FIXED · IT · DON’T · ASK", below: "2026" },
  { of: "cat", round: "LET · THE · CAT · SPEAK", below: "2026" },
  { of: "duck", round: "ASKED · THE · DUCK", below: "2026", size: .95 },
  { of: "tea", round: "MADE · TEA · FOR · EVERYONE", below: "2026", size: 1.05 },
  { of: "bin", round: "DELETED · THE · DECK", below: "2026", size: .92 },
  { of: "bust", round: "WATCHED · THIS · TO · THE · END", below: "WELL DONE" },
];
// What is said. `COINS` numbers count from 0; the first three coins are the old heroes, 3 to 5 stand in the temple, 15 is the last one that spins.
const INK = "#122a99", SHEET = "#fffbee", GILT = "#e9c777", CREAM = "#f3e6c8";   // the ink and paper of the temple and of the app, the gold and the pale of the words
const OLD = ["Once, great deeds", "were struck", "in gold."], NOW = ["This year,", "you did things too."];
const CARDS = ["You left the meeting. That counts.", "You snoozed only once.", "Your plant is still alive."];   // the app speaks up before coins 3, 4 and 5 are struck
const TOTAL = 212, SUM = (n) => `${n} small victories.`, HUSH = "Nobody noticed.", BUT = "Duly did.";
const HEADLINE = ["A coin for", "every small", "thing you did."];
const LIST = [[3, "Left the meeting", "Tuesday, 10:40. Nobody stopped you."], [5, "Kept the plant alive", "Day 214. It has a leaf."], [7, "Closed forty-one tabs", "One of them was playing music."], [6, "Called mother first", "Sunday. She told everyone."]]; // a coin, what was done, when
const NAME = "DULY", TAGLINE = "See what you did this year.";
const LOGO = "";                                                   // a file in `assets` that goes in the place of NAME, on SHEET; the app's card shows it too, small
