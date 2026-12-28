// ---------------------------------------------------------------- everything you change for your own product
const BEAT = .5; // 120 beats a minute. Every change is on a beat.
const LOOK = { wall: "#ee7f6d", floor: "#f3d9bd", tile: "#e9c4a4", door: "#0f6a68", panel: "#0c5a59", frame: "#fbeeda", brass: "#e0a53a", paper: "#fffdf6", ink: "#1d2a33", mat: "#7b3b2e", stand: "#f6b83f", red: "#d3202c", say: "#fff4e2" };
const PAGES = 102;
const VOICE = [[0, 1.6, "Is that the report?"], [5.6, 8.9, "So?? What does it say?"], [28.6, 32.8, "Raise prices. Got it!"]]; // [from beat, to beat, words] from behind the door
const STEPS = [[9, 11, "Drop it in."], [11, 12, "Pick a length."], [25, 27.5, "Post it."], [27.5, 32.8, "Read."]];
const REFUSED = ["Too long.", "Limit: one page"], CHOICES = ["10 pages", "1 page", "1 line"], PICK = 1;
const HEAD = "THE WHOLE REPORT"; // what stands over them
const GIST = ["Sales are up.", "Costs are up more.", "Raise prices in May."]; // the one page that is left
const TICKS = ["Nothing made up", "Every number linked", "All 102 pages kept"];
const NAME = "Briefly", TAGLINE = "Nobody reads page 2.";
const LOGO = ""; // a file in `assets` that goes in the place of NAME. It and the line under it stand on END.ground
const END = { ground: LOOK.door, line: LOOK.stand };
