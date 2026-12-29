// ---------------------------------------------------------------- everything you change for your own product: all words, names, numbers and colours (160 beats a minute)
const NAME = "Gamely", LINE = "Dull work, with extra lives.";
const LOGO = "";                                                   // a file in `assets` that goes in the place of NAME, on INK
const INK = "#17122b", DEEP = "#a8480f", PAPER = "#fbf8ff", SUN = "#ffd43b", DONE = "#1fbf62", FAIL = "#ff4b3e";   // SUN: your own colour, light enough for INK on it; DEEP: a darker one, the thickness of the big letters
const START = { day: "MONDAY", insert: "INSERT COFFEE", player: "PLAYER 1", who: "DAVE" };
// the games. `task` is the line on the to-do list; the rest is what the game says
const EMAIL = { task: "Answer 47 emails", count: 47, left: "UNREAD", shots: ["OK", "THX", "NOTED", "+1", "SURE", "LOL"], boss: "RE: RE: RE: FWD:", all: "ARCHIVE ALL" };
const MEETING = { task: "The 10:00 meeting", name: "MEETING", face: "10:00", level: "60 MIN", me: "DAVE", mine: "1 COFFEE", says: ["A MEETING", "blocks the way!"], moves: ["NOD", "SNACK", "MUTE", "RUN"], uses: ["DAVE tries NOD.", "It gets 30 min longer."] };
const REPLY = { task: "Don’t reply all", sign: "REPLY ALL", points: "+1000", phew: "PHEW" };
const FILE = { task: "Find the right file", fish: ["final", "final_v3", "FINAL_final", "final_NEW", "final_ok?", "final_v7"], caught: "YOU CAUGHT", what: "final_v2", again: "(again)" };
const PRINTER = { task: "Fix the printer", name: "The Printer", title: "Eater of Trays, Second Floor", lost: "PAPER JAM" };
const LEGAL = { task: "Get a yes from Legal", who: ["LEGAL", "FINANCE", "LEGAL AGAIN", "SOFIA"], ask: "ASK", yes: "MAYBE!", score: 4200 };
const TALK = { task: "Sit through the all-hands", slide: "SYNERGY", notes: ["NOD", "YEP", "SMILE", "CLAP"], good: ["PERFECT", "GREAT", "PERFECT", "SINCERE?"], combo: "COMBO" };
const STAPLER = { task: "Find the stapler", place: "BASEMENT, 11:48", scared: "Hello?", found: "Oh. Hi, Greg." };
const LUNCH = { task: "Get lunch", queue: "QUEUE" };
const ROOM = { task: "Book a room", days: ["MON", "TUE", "WED", "THU", "FRI"], kinds: ["SYNC", "1:1", "STAND-UP", "PRE-SYNC", "RE-SYNC", "WORKSHOP"], clear: "ROOM!" };
const LEAVE = { task: "Leave the 3:00 meeting", lines: [["You are in a meeting. It is 3:55.", "There is a door."], "LEAVE", ["You can’t. Linda has “one last thing.”"], "SAY THE WIFI IS BAD", ["Brilliant. You are fr"]] };
const EXPENSES = { task: "Do the expenses", plus: "+$4.20", more: "+$12.60", great: "REIMBURSED!" };
const RACE = { task: "Be on time", clock: "8:59", speed: "KM/H", late: "ROOM 4", drift: "OFFICE DRIFT" };
const HOME = { task: "Go home at 5", bubbles: ["GOT A SEC?", "QUICK ONE", "HEY DAVE", "TINY THING", "BEFORE YOU GO", "2 MINUTES?"], from: "4:59", to: "5:00", clear: "LEVEL CLEAR", door: "EXIT" };
const LIST = { title: "Monday", done: "13 of 14 done", late: "Tomorrow", say: ["It’s your", "to-do list."] };
const WIN = ["Same list.", "Now you win."];
const AGAIN = { day: "TUESDAY", more: "NOT ENOUGH COFFEE" };
