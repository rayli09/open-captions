// Every word and time of the film. b is a beat: BEAT seconds. The tune in tune/make.py uses the same beats.
const BEAT = .45, END = 78, YOU = "#ff6a4d", IT = "#35e6b0", GOLD = "#ffc94a", INK = "#12142b";
const TYPED = { // what stands on a card: [from beat, until, text], typed letter by letter
  when: [[1, 3.2, "a customer complains"]], then: [[5.7, 6.7, "say sorry"], [9.5, 10.1, "", "say sorry"], [10.2, 11.6, "send a cake"]], how: [[16, 17, "how angry?"]], dave: [[50, 51, "is it Dave?"]],
};
const BUILD = { when: .2, drag: [3.9, 5], then: 5.2, spark: 7.2, agent: 8.1, land: 12, move: 15, how: 15.6, ghosts: 16.4, one: 17.2, cake: 17.9, three: 18.6, tower: 19.3, shift: 48.6, dave: 49.6, no: 50.6, salad: 51.4, bowl: 52.2, grow: 29.4 };
const LABELS = { when: "WHEN", then: "THEN", if: "IF", yes: "YES" }, SALAD = "send a salad", WHO = ["YOU", "AGENT"]; // small labels, the card for the one who spoils it, the two cursors
const LEVELS = [["one", "a bit", "cupcake"], ["cake", "quite", "cake"], ["three", "very", "bigger cake"], ["tower", "IN CAPITALS", "all the cake"]];
const MAILS = [ // [arrives, goes in or null, who, what, how angry 0 to 3]
  [20.7, 22.3, "Ms Holm", "My parcel is a little late.", 0], [25.9, 27.4, "Mr Lund", "WHERE IS MY PARCEL", 3],
  [33.3, null, "Kim", "I’m furious. Chocolate, please."], [34.8, null, "Ana", "It’s my birthday. I’m furious."], [36.3, null, "Office 4", "We are 8 people. All furious."], [37.8, null, "Dave", "Furious. Lemon?"], [39, null, "Dave", "Still furious."], [40, null, "Dave", "Same address."],
  [53, 54.2, "Dave", "Furious again!", 0], [68, 69.8, "Dave", "It’s my birthday. I’m furious.", 0],
];
const DOTS = { Dave: "#ff5a3c", Kim: "#8f5bff", Ana: "#ff5fa8" }; // the colour beside a sender, blue for the others
const REPLY = [31.2, 33, "Mr Lund", "I forgot what it was about."], FAIR = [57, 60, "Dave", "Fair."];
const COUNT = [[41.2, 12], [42, 96], [42.8, 611], [43.6, 2418]], COUNTED = "complaints today", HUSH = 46;
const SAYS = [[8.9, 11.9, 1, "Or…"], [13, 14.9, 0, "A whole cake?"], [14, 15.8, 1, "Depends."], [46.6, 48.8, 1, "2,406 of them are Dave."]]; // [from, until, 0 you or 1 the agent, words]
const NAME = [60.4, "Accordingly"], TAG = [62.4, "When something happens, it does something."], CANDLE = 72, LIT = 73.5;
const LOGO = ""; // a light logo as a file in assets, drawn in place of NAME; "" writes the name
