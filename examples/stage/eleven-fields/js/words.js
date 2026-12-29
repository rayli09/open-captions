// ---------------------------------------------------------------- everything you change for your own product
const BAR = 60 / 92; // the music is a jig: one bar of three quick steps. Every change is on a bar.
const LOOK = { paper: "#ecdcb6", ink: "#2b2118", red: "#c22a1c", sea: "#7fa6a0", wood: "#8f9c5c", rock: "#a98d68", bog: "#8a9468", table: "#3a281b", board: "#f4e8c9", good: "#4c6a2c" };
const SAY = [ // [from bar, to bar, words]
  [.15, 3, "The road to your product."], [3, 4.8, "This is Anna."], [4.8, 8, "She looks at the prices. Twice."], [8, 12, "She fights through eleven fields."],
  [12, 15.5, "Her password needs a rune."], [15.5, 19, "The email never comes."], [19, 21.2, "Here Anna turned back."],
  [21.7, 25, "So did 612 others."], [25.3, 29, "Build one bridge."],
];
const PLACES = [ // [name, x, z, what the panel says, size of the lettering]
  ["Landing", 27, 80, "Landing page", 1.15], ["Pricing Pass", 56, 56.5, "Prices", 1.1], ["Forest of Forms", 92, 55.5, "Sign-up form", 1.3],
  ["Password Caves", 130, 45.5, "Password", .8], ["Marsh of Verify Your Email", 147, 76, "Verify email", .95], ["First Day", 184, 43, "First day", 1.3],
];
const SIGNS = ["First name", "Last name", "Company", "Company size", "Your role", "Phone", "Country", "Budget", "Heard of us?", "Fax", "Phone, again"]; // on posts in the forest
const RUNES = ["annie", "Annie", "Annie8", "Annie8ᛟ"]; // what she tries at the cave
const CAVE = ["Choose a password", "needs a capital", "needs a number", "needs a rune", "The gate opens."]; // the title, and the answer to each try
const SWAMP = ["Waiting for the email", "Inbox: 0 new", "3 minutes", "2 hours", "Tuesday", "Gone."];             // the title, and how long it takes
const HERO = "Anna"; // the name beside the red dot
const WHO = ["Anna, from a search", "Tom, from an ad", "Everybody, last week"];
const LOST = [["88", 56, 42], ["203", 92, 66], ["97", 121, 34], ["612", 147, 62]]; // how many turn back where, seen from above
const TOP = ["Visitors", "Follow someone"], NAME = "Astray", TAGLINE = "See where people get lost.";
const LOGO = ""; // a file in `assets` that goes in the place of NAME. It stands on pale paper, so take the dark one
