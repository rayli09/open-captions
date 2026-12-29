// All that is said in the film. A beat is 12 pictures: 150 a minute at 30 pictures a second.
const BEAT = .4, NAME = "Previously", LOGO = ""; // LOGO: a file in `assets` that is printed on the last sheet in the place of the name. The sheet is white
const INK = "#1c1730", GREEN = "#13a457", RED = "#e5383b", SHEET = "#fffdf8"; // GREEN is the button and the app, RED the answer. The napkin shows a green button, so the question stays about that button
const ASK = "Why is this button green?", BUTTON = "Book a demo", SITE = "Acme"; // the question everybody has and nobody can answer
const REPLIES = [[2.5, "No idea."], [3.5, "Before my time."], [4.5, "Ask Kevin."], [5.5, "Kevin left."]];
const LINES = [[9.3, 11.1, "Somebody wrote it down."], [11.1, 13, "Somewhere."]];
const MAIL = { from: "Marta", to: "Everyone", about: "Re: Re: Fwd: Re: the button", text: ["Please stop asking.", "The button stays green.", "Kevin was very clear."] };
const INVITE = { about: "Button colour", when: "Thursday, 9:00 to 12:00", who: "14 people", ends: "Outcome: ask Kevin." };
const NAPKIN = ["Keep it", "RED", "Kevin"]; // the reason. The three letters land last
const ANSWER = ["Kevin is colour-blind.", "He asked for red."], SOURCES = ["Napkin", "Mail", "Invite"], DATE = "4 March 2021";
const COUNT = "scraps"; // beside the number of papers found so far
const PRINT = { // what else stands on the papers
  site: "Do more.", mail: ["From", "To"], menu: ["Canteen", "Mon", "Tue", "Wed", "Thu", "Fri", "Lasagne", "Closed"], budget: ["budget_FINAL_final_v7", ["Snacks", "1,204"], ["Plants", "310"], ["Cloud", "88,120"], ["Cloud (other)", "91,400"], ["Kevin", "?"]],
  fine: ["PARKING", "FINE", "Kevin", "again"], card: ["Bye,", "Kevin!", "Marta", "good luck", "Jo", "who?", "Ben", "bye x", "Li"],
};
const TAG = ["Ask why.", "Somebody wrote it down."], LAST = ["Kevin", "Wait. It’s green?"];
