// ---------------------------------------------------------------- everything you change for your own product
const BEAT = 60 / 168;                                              // 168 beats a minute. Every change is on a beat.
const INK = "#1a1411", PAPER = "#fff6e2", RED = "#ff5a3c", SUN = "#ffbf1f", SKY = "#2fa8ff", MINT = "#1fbf7c", ROSE = "#ff7db4", PLUM = "#8c6bff", ORANGE = "#ff8a1f", DARK = "#2a211d"; // keep them about as light as this, or the cuts flash
const SIGN = "TAKE A TICKET";                                       // on the machine (tall) and on the first ticket (wide)
const OPENING = { head: "WELCOME", rows: ["WHAT", "ARE YOU", "AT WORK?"], foot: "No. 0001", ground: RED };
const TOP = "MOSTLY";                                               // over every animal
// the animal's name, what it says (one or two short lines), its ground. Order, side and gag are in `animals.js`.
const WHO = {
  mole: ["A MOLE.", ["“DEEP WORK.”"], SUN],                          // drills itself into the ground
  snipe: ["A SNIPE.", ["“QUICK QUESTION.”"], SKY],                   // pokes with a syringe, three times
  owl: ["AN OWL.", ["“IT’S IN THE DOCS.”"], MINT],                   // turns its head all the way round
  rooster: ["A ROOSTER.", ["“SENT AT 5:04 AM.”"], RED],              // crows
  toad: ["A TOAD.", ["“LET ME", "CIRCLE BACK.”"], ROSE],             // walks in a circle
  cat: ["A CAT.", ["“JUST BUMPING", "THIS.”"], ORANGE],              // pushes an envelope at you, twice
  chameleon: ["A CHAMELEON.", ["“YES.”"], MINT, [["“NO.”"], RED], [["“BOTH.”"], SKY], [["“WHAT DAVE SAID.”"], SUN]], // takes the colour of the ground, which changes three times
  crocodile: ["A CROCODILE.", ["“MY DOOR IS", "ALWAYS OPEN.”"], PLUM], // opens its jaws, snaps
  porcupine: ["A PORCUPINE.", ["“OPEN TO", "FEEDBACK.”"], SUN],      // shoots its quills into the words
  heron: ["A HERON.", ["“DOUBLE-BOOKED.”"], SKY],                    // hurries one way, then the other
  rabbit: ["A RABBIT.", ["“WHO FINISHED", "THE COFFEE?”"], ROSE],     // shakes an empty can
  peacock: ["A PEACOCK.", ["“CAMERA OFF.”"], MINT],                  // asleep in an armchair
  fox: ["A FOX.", ["“PER MY", "LAST EMAIL.”"], ORANGE],              // looks round
  frog: ["A FROG.", ["“THOUGHT", "LEADER.”"], SKY],                 // swells
  elephant: ["AN ELEPHANT.", ["“AS I SAID", "ON 4 MARCH 2019”"], ROSE], // trumpets
};
const DAVE = { number: "No. 0014", ask: "AND DAVE?", says: "DAVE IS MOSTLY", answer: "LUNCH.", ground: SUN }; // everything stops for him; he is the turkey
const PARADE = [["EVERY TEAM", "IS A ZOO.", SKY], ["KNOW", "WHO’S WHO.", ROSE]];
const PRODUCT = { words: ["THREE", "QUESTIONS."], end: "ONE ANIMAL.", ground: MINT, end_ink: SUN, head: "MOSTLY",
  asks: [["DO YOU REPLY ALL?", ["NEVER", "ONLY TO SAY THANKS"], 0], ["IS YOUR CAMERA ON?", ["YES", "IT’S BROKEN"], 1], ["LUNCH?", ["UNDERGROUND"], 0]], // question, answers, which one is ticked
  so: "YOU ARE MOSTLY", result: "A MOLE" };
const NAME = "MOSTLY", TAGLINE = "FIND OUT WHAT YOU MOSTLY ARE.", END = SUN;
const LOGO = "";                                                    // a file in `assets` that goes in the place of NAME. It stands on END
const LAST = { so: "YOU ARE MOSTLY", big: "HUMAN.", small: "SORRY.", ground: RED };
