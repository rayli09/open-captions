// ---------------------------------------------------------------- everything you change for your own product: all words, names, numbers and colours (168 beats a minute)
export const NAME = "Elsewhere", LINE = "See who has it.";
export const LOGO = "";                                           // a file in `assets` that goes in the place of NAME, on NIGHT
export const BRAND = "#ff5a3c", INK = "#231c47", NIGHT = "#120e2e", YES = "#0fa958";   // BRAND: your own colour, white must be readable on it
export const ASK = "Where’s my invoice?", ASK2 = "Who’s Kevin?";
// the thing that goes round the world: what is written on it, and the stamp it gets
export const THING = { title: "INVOICE", total: "$1,240", stamp: "APPROVED" };
export const DAY = "DAY";
// who has it, on which day, and what they say. The place is always the same: a village, a castle, a bank in the snow, a desk in the desert, a maze, a lighthouse, a camp fire, a boat
export const STOPS = {
  home: { who: "Ada", says: "I sent it in March.", colour: "#e58a00" },
  legal: { who: "Legal", day: 1, says: "Not ours. Try Finance.", colour: "#7a5cff" },
  finance: { who: "Finance", day: 9, says: "Looks good! Not my call.", colour: "#2f62f5" },
  desert: { who: "Procurement", day: 23, says: "Please take a number.", colour: "#e23a62" },
  maze: { who: "Compliance", day: 31, says: "You’re nearly there!", colour: "#1f9a48" },
  it: { who: "IT", day: 44, says: "Try sending it again?", colour: "#0f9c88" },
  camp: { day: 58 },
  party: { who: "Marketing", says: "Love it! Not us.", colour: "#e0408a" },
  far: { who: "Kevin", day: 59, says: "Oh. That.", then: "Approved.", colour: "#d6402a" },
};
export const NOT = "Not us.", KNOWS = "Ask Kevin.";
export const PAID = "Paid.", TRIP = "8 stops, 59 days";
