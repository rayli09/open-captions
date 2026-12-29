// ---------------------------------------------------------------- everything the film says and shows. For another product, change this file and no other.

// The times, the flight into the mark, the page, the pile, the snow and the music are the film: they stay. If a line is too long, the film stops and says which.
// Before filling it in, decide the story: what small sign stands for the trouble this product takes away, and what does it find that the user would have missed?
// Then: we made it (and there is the mark), it finds three things in one press, how much there was to look through, the one find that is funny, the mark falls on somebody, the name.
// It is one story: the pile is the rest of what lies on the card, its find belongs to the same matter, and the saying sums it up. Three separate jokes are weaker than one.
const LOGO = ""; // a file in `assets` that stands in the place of the name at the end, on `night`
const TALL = innerHeight > innerWidth, pick = (wide, tall) => (TALL ? tall : wide), SW = pick(1920, 1080), SH = pick(1080, 1920); // on a tall page the sentences stand on more lines and the small print lies under the numbers
const FILM = {
  name: "Supposedly",
  tagline: "Reads the fine print, so you don’t have to.", // under the name the first time: what it does, in plain words
  short: "Reads the fine print.", // under the name at the end
  last: "*Really.", // and the last word, small

  // The one shape of the film: asterisk, dot, comma, cross, plus, bang (an exclamation mark), bug, bell. It ends the first sentence, fills the screen, marks every find and falls from the sky. Dot, comma and bang stand on the line, so what goes before them has no full stop; a comma can be the comma of the saying.
  mark: "asterisk",
  // Four pieces, on beats 0, 1, 1 and 2. A line breaks after the second. Together one sentence, spoken, and the mark comes behind it.
  opening: ["We made an app", " that", "reads ", "the fine print."],

  // The product at work, on something of its user's. One press on the button, and every line gets what is really the matter with it: [what it says, what the product found]. The short answer is the joke. All three answers are of one kind, and something the product would really say.
  card: {
    title: "Your new phone plan",
    button: ["Read it", "Reading…", "Done"], // before, during, after
    lines: [["Free forever", "until the 14th"], ["Unlimited data", "up to two photos"], ["Cancel any time", "in person, by fax"]],
    verdict: "So, a phone. For two weeks.", // under it, when all three are found
  },

  // How much there was to look through: a page of small letters pours past, the number runs up. Then it stops at one line, and that is the best joke of the film. It has to be plain at once what is wrong with that line.
  pile: {
    title: "One phone plan",
    shown: ["Big print", "7 words"], // what anybody sees
    hidden: ["Small print", 11206], // what they don't, and how many. Invented numbers need the note below; a real one is better.
    note: ["*We made this plan up.", "Not by much."],
    text: "The word “forever” means a period chosen by us. “Unlimited” has limits, listed on page 61, which is missing. You may cancel on any day that ends in a full moon. By reading this you agree to have read it. By not reading this you agree as well. Our support team is a drawing of a phone. Prices may go up, and up. The first month is free, the second month is two months long.", // repeated to fill the page. Lines of a log: put \n between them.
    // Seven lines out of it, large. The fourth is the find.
    near: ["may be listed on page 61, which is missing.", "Prices may go up, and up. The first month is", "free, the second month is two months long.", "Our support team is a drawing of a phone.", "By reading this you agree to have read it. By", "not reading this you agree as well. You may", "cancel on any day that ends in a full moon."],
  },

  // The first part stands there with the mark behind it, then the second is typed and the marks fall on `place` until it is gone: a house, or a bed with somebody asleep in it. It goes under, so the saying warns of too much of something, never "all is well".
  // weather: "snow" buries it ("Don't get snowed in."), "flood" pours and drowns it while a paper boat floats ("When it rains, it pours.").
  weather: "snow", place: "house",
  saying: ["Don’t get snowed", " in."],

  // Night writing stands on the mark's colour, so the mark is a bright one. The rest are paler and darker sisters of these four.
  colours: {
    paper: "#d3e3f3", ink: "#13204a", mark: "#ff5a1f", night: "#101a3c",
    wall: ["#f2470b", "#e24a12"], // the pattern behind the name: a little darker than the mark, and the mark on the night
    greys: ["#7a86a8", "#a9b4cd", "#5a6a96", "#8d9abb", "#dde4f0"], // small title, lines that are dealt with, labels, small print, small print that isn't the find
    sky: "#7ea6d8", hills: ["#c3d8ef", "#e2edf8", "#ffffff"], falling: "#ffffff", // sky when it snows, the hills from far to near, what falls and piles up
  },
};
