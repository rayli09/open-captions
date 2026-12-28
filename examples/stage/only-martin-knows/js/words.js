// Everything that is read, and when. Times are frames of the film, 30 a second.
const RED = { from: 0, till: 10, say: "WANTED" };
const POSTER = { over: "MISSING", under: "Knows how to deploy." };
const FEED = { who: "martin", what: "Out of office", more: "Back in two weeks. Maybe." };
const NEWS = ["NOBODY CAN DEPLOY", "Martin is on holiday"];
const TITLE = [["Only", 284], ["Martin", 293], ["knows.", 301]];            // one word on each hit of the band
const ASK = { say: "how do we deploy on a friday?", from: 342, each: 1.32 }; // typed, a letter every 1.32 frames; the key falls at 381
const STEPS = [["Wait for the green light.", 387], ["Don’t touch the blue button.", 400], ["Really. Don’t.", 418]];
const POINTER = [[398, 2000, 1130], [415, 1660, 800], [421, 1655, 790], [430, 1850, 940], [440, 1850, 940], [456, 1720, 850], [471, 1700, 838]]; // somebody's hand: goes for the button, is told off, tries again: [frame, x, y]
const FROM = ["Martin", "Written down while he worked"];
const PEACE = { say: "Let him swim.", from: 480, till: 518 };
const NAME = { say: "Knowingly", line: "Keeps what your people know.", from: 523 };
