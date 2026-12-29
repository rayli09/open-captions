// Everything the film says. Change this first.
const LOGO = ""; // a file in `assets` that stands in the place of the sign and the name at the end, on PAPER
const UP = innerHeight > innerWidth, pick = (wide, tall) => (UP ? tall : wide), SW = pick(1920, 1080), SH = pick(1080, 1920); // a tall page stacks what stands side by side on a wide one
const DARK = "#0d2b22", NIGHT = "#050f0b", PAPER = "#f7f4ec", INK = "#12241d", HOT = "#ff6a3d", LILAC = "#cbbcff", MINT = "#8fdcb4", GREY = "#8b9690", GO = "#1f9d63", FRESH = ["#a9ecc8", "#4fc48b", GO]; // HOT: the cursor and the product; GO: paid
const BEAT = 60 / 124; // the band's tempo
const NAME = "Whenever";
const BIG = "STILL UNPAID";
const WAITS = ["1 day", "3 days", "7 days", "14 days"], WAIT_NOTE = "of being polite";
const ASK = [`@${NAME}`, " be nicer about it"];
const THINKING = `${NAME} is thinking`;
const WAIT = "Wait", FIRST = { day: "Day 1", says: ["Dear Dana, please find", "attached our invoice."] };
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
const HELLO = "Hi Dana,", TONE = "Tone", ROWS = [["Sends on", "Tuesday, 9:00"], ["Stops when", "It is paid"], ["From", "You"], ["Sign-off", "Love,"], ["Emoji", "None. This is serious."]], PAY = "Pay now", SEND = "Send";
const LOVE = `Love, ${NAME}`, TYPING = "Dana is typing", WOOF = "Woof.";
const CHIP = "Unpaid invoice", EMPTY = "What else do you keep chasing?", MORE = [`@${NAME}`, " do this for everything I chase"];
const CHASED = [["Deposits", "Back"], ["Timesheets", "All in"], ["The plumber", "Tuesday!"], ["Reviews", "12 new"], ["Signed contract", "Signed"], ["Feedback by Friday", "Friday"], ["Lunch money", "€11.50"], ["Your nephew", "Called"]];
const PAID = "PAID";
const LINE = "Stop chasing.", TAG = "It asks again, so you don't have to.";
