// ---------------------------------------------------------------- everything the film says and shows. For another product, change this file and no other.

// The times, the crowd, the one in the dark coat, his faces and the music are the film: they stay. If a line is too long, the film stops and says which.
// The story: somebody is in the middle of something. The same kind of thing keeps interrupting, until nothing else is left. The keeper hushes them all, because
// not one of them matters now. The work goes on. Then one comes that looks like all the others and does matter, and he lets it through at once.
// Before filling it in, decide the story: what is this user busy with, what is the noise of this trade, and which one message is worth breaking in for? Show what the
// product really does with the noise (hold it, group it, answer it, block it) and say that in the pill, not only that it is quiet.
const LOGO = ""; // a file in `assets` that stands in the place of the name at the end, on `paper`; the keeper lands behind it
const TALL = innerHeight > innerWidth, pick = (wide, tall) => (TALL ? tall : wide), SW = pick(1920, 1080), SH = pick(1080, 1920); // on a tall page the letter has one line more and the heap is twice as high
const FILM = {
  name: "Unless", // he becomes the full stop behind it, or lands where a • stands: "incident•io"
  lines: ["Keeps your phone quiet.", "Knows when not to."], // what it does, and what makes it worth having. The second is in colour
  // What the user was doing, large on the page. The first two lines are there when it starts, broken off in the middle of a sentence; `rest` is typed in peace later, in
  // three goes: a start, the word that counts, the full stop. It has to be this product's user at their real work, and the end of it needs the quiet.
  letter: ["Dear Rosa,", "I have been meaning to"],
  rest: ["say ", "yes", "."],
  // What interrupts: [who says it, what]. Six are read, one after another, so these carry the joke: each true, each a little sillier, none urgent. The first stands alone for a second.
  first: [["Pictures", "Someone liked your photo of soup"], ["Chatter", "Your cousin is live"], ["Sockdrawer", "Socks are 20% off"], ["Pictures", "You have memories"], ["Snooze", "Rate your nap"], ["Sockdrawer", "Still thinking about these socks?"]],
  // Twelve more flash by in the flood, and three come late, when it is already quiet: they are answered with a "shh" and fall asleep. Bring old ones back.
  more: ["Your parcel is a parcel", "Gary posted", "Gary posted again", "Update available", "Update your update", "7 people looked at you", "It is Tuesday", "Don't lose your streak", "We miss you", "New terms, same as the old", "Congratulations?", "You were tagged in a wall"],
  late: ["Gary posted", "Last chance for socks", "Your soup has 2 more likes"],
  hush: "Shh.", // what he says to them, one short word
  // The product itself, in one pill, the only place it is seen working before the name: its name or state, and what it did with the rest. 546 is how many fell; three more are counted while one watches.
  app: { state: "Quiet.", count: 546, wait: (n) => `${n} can wait until 6` },
  // The one that counts. It must be plain from the message alone why this one could not wait, and that the product could tell. `sign` is one letter or a short sign.
  // Nobody has decided anything yet, so it says what is wrong, not what was found out later; `when` must not make the product look late.
  // `yes` is pressed, so it is what the user does about it; `answer` is then typed on the empty page and closes what the first two lines opened. It follows a second later, so it can't say that all is
  // solved: what the user goes off to do, or a dry word on what they were writing.
  card: { from: "Rosa", when: "now", say: "My train gets in at 6:10, not 7.", yes: "On my way", no: "Later", sign: "R" },
  answer: "See you at 6:10.",
  // `them` is the crowd's colour and `keeper` his, on buttons and the pill; `balls` are the same as light on a ball, 0 to 1. Keep the crowd bright, the sleepers pale, him dark.
  colours: { paper: "#f6f2ea", ink: "#1a1f38", them: "#ff5030", strong: "#e5401f", keeper: "#1e2650", balls: { RED: [1, .315, .185], ASLEEP: [.925, .775, .725], NAVY: [.118, .145, .30] } },
};
