// ---------------------------------------------------------------- everything you change for your own product: all words, names and colours (172 beats a minute)
export const NAME = "Firmly", LINE = "Says no to meetings. Keeps your afternoon.";
export const LOGO = "";                                   // a file in `assets`, dark on nothing: it is engraved in the place of NAME
export const WALL = "#1d4a3a", PADDLE = "#b3231d", ACCENT = "#1f7a55";   // the silk on the wall, the rim of the paddles, the good answer in the app
// what everybody wants
export const LOT = { small: "Lot 14", title: "Your Thursday afternoon", note: "Hardly used.", picture: "art/lot.webp" };   // `picture` is what they want: any wide picture in `assets`, 4 to 3
export const NEXT = { small: "Lot 15", title: "Your Friday." };
export const CALLS = { open: "What am I bid?", you: "You, madam!", all: "All hands!", once: "Going once.", twice: "Going twice.", what: "…no?", sold: "Sold!" };
// who bids what, one after the other. `who` is a portrait in assets/art. Keep `says` to three short words or so; `then` is on the back of the paddle
export const BIDS = [
  { who: "ruff", from: "Susan, Finance", says: "Quick call" },
  { who: "dutch", from: "Tieleman, Sales", says: "A sync" },
  { who: "watch", from: "Pieter, Legal", says: "Just 15 minutes", then: "Or an hour" },
  { who: "specs", from: "Nate, Growth", says: "Vibe check" },
  { who: "bored", from: "Mary, Brand", says: "Coffee?" },
  { who: "officer", from: "Jean, Support", says: "War room" },
  { who: "bonnet", from: "Ingrid, HR", says: "Cake for Greg" },
  { who: "hood", from: "Cosimo, Board", says: "Pick your brain" },
  { who: "novice", from: "Agnes, Design", says: "Sync before the sync" },
];
// these only shout when all hands go up
export const CROWD = ["Standup", "Retro", "Town hall", "Demo", "1:1", "Follow-up", "Fire drill", "Re-sync", "Kickoff"];
export const NO = { from: "Yolande, 7", says: "No." };
export const APP = { title: "Thursday, 2 to 5 PM", state: "Yours", answer: "No." };
