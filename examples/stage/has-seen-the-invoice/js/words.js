// Everything the film says. Change this first.
const BEAT = 60 / 124; // the band's tempo
const NAME = "Whenever";
const BIG = "STILL UNPAID";
const WAITS = ["1 day", "3 days", "7 days", "14 days"], WAIT_NOTE = "of being polite";
const ASK = [`@${NAME}`, " be nicer about it"];
const THINKING = `${NAME} is thinking`;
const NUDGES = [
  { day: "Day 7", title: ["A TINY", "NUDGE"], says: ["Hi Dana! Just floating", "this back up."], ground: "#cfeedd", ink: "#0d2b22", art: "sun" },
  { day: "Day 14", title: ["STILL", "HERE!"], says: ["Hi Dana! Me again.", "Same invoice."], ground: "#cbbcff", ink: "#1c1147", art: "eyes" },
  { day: "Day 21", title: ["HELLO??"], says: ["Dana.", "Dana. Dana."], ground: "#ffd34d", ink: "#3a2600", art: "rings" },
  { day: "Day 30", title: ["MEET", "BISCUIT"], says: ["This is my dog.", "He has seen the invoice."], ground: "#ff6a3d", ink: "#3b0d00", art: "dog" },
];
const OWED = "€2,400", OWED_NOTE = "41 days late";
const SEEN = [["A tiny nudge", "opened 4 times", "sun"], ["Still here!", "opened 11 times", "eyes"], ["Hello??", "opened 19 times", "rings"]];
const TONES = [
  { name: "Polite", says: ["Whenever", "suits you!"], ground: ["#e9fff3", "#8fdcb4"], ink: "#0d2b22" },
  { name: "Firm", says: ["Friday,", "please."], ground: ["#ffe08a", "#ff8a3d"], ink: "#3b1700" },
  { name: "Your mum", says: ["I'm not angry.", "I'm disappointed."], ground: ["#ff5f7e", "#8a1257"], ink: "#ffffff" },
];
const LOVE = `Love, ${NAME}`, TYPING = "Dana is typing", WOOF = "Woof.";
const CHIP = "Unpaid invoice", EMPTY = "What else do you keep chasing?", MORE = [`@${NAME}`, " do this for everything I chase"];
const CHASED = [["Deposits", "Back"], ["Timesheets", "All in"], ["The plumber", "Tuesday!"], ["Reviews", "12 new"], ["Signed contract", "Signed"], ["Feedback by Friday", "Friday"], ["Lunch money", "€11.50"], ["Your nephew", "Called"]];
const PAID = "PAID";
const LINE = "Stop chasing.", TAG = "It asks again, so you don't have to.";
