// Everything that changes from one ad to the next.
const CAPTION = "texts from my niece after I asked her to post my bake sale “everywhere”";
// Said at the foot of the picture all the way through. People in it are invented.
const LABEL = "acted, invented people";
// `you` is the one whose phone it is. `wait` is the silence before it, in seconds: give the blows time to land.
// `card` shows what the product made: a picture's file in assets, or lines to be drawn.
const MESSAGES = [
  { from: "Kayla", say: "hi aunt linda!! that’s $35" },
  { you: true, say: "For what" },
  { from: "Kayla", say: "you said post it everywhere. it’s 5 per app", wait: 1 },
  { you: true, say: "It was one photo of a lemon loaf", wait: .6 },
  { from: "Kayla", say: "seven times", wait: .9 },
  { you: true, say: "I would have done Facebook myself", wait: 1.2 },
  { from: "Kayla", say: "facebook is the easy one so that’s only 5" },
  { you: true, say: "Your mother is going to hear about this", wait: 1.1 },
  { from: "Kayla", say: "she’s on the monthly plan", wait: .7 },
  { you: true, say: "I found a thing that posts to all of them at once", wait: 2.4 },
  { you: true, card: ["Lemon loaf, Saturday", "Posted to 7 of 7"], hold: 1.8 },
  { from: "Kayla", say: "oh", wait: 1.6 },
  { from: "Kayla", say: "that was my car", wait: 1.3 },
];
// Seconds after the last word. Short: stop before anybody explains.
const AFTER = 1.1;
// How fast it is sung when there is no song yet: seconds a word.
const PACE = .28;
const LOOK = { page: "#000", them: "#26262a", you: "#1f7cf5", word: "#ffffff", waiting: .42, name: "#8d8d95" };
