const PRODUCT = "Evidently", TAGLINE = "Better us than them.", LOGO = ""; // LOGO: a file in `assets` that goes in the place of the name at the end. It stands on yellow
const INK = "#17131f", HOT = "#ff4b33", SAFE = "#12a866", HOTLIT = "#ff8a70", SAFELIT = "#4be39a", CARD = "#ece7df"; // words and dark plates, what was found out, what is safe, both again for dark grounds, the ground of the product's scene. Each desk has its own colours below
const SAY = {
  open: ["We showed it five desks.", "Can it guess the passwords?"], real: "The real password", found: (n) => `Found on guess ${n}.`, never: "Not in ten billion.",
  score: (n) => `${n} of 5`, under: "guessed in ten tries or less", guess: (n) => `guess ${n}`, none: "no idea",
  pitch: ["It guesses your", "team’s passwords.", "Before somebody", "else does."], when: "Monday, 9:00", // four short lines beside the product, and the time in its window
  told: "Told", changed: "Changed", keep: "Keep it", again: "new one: ", caught: "Keith.", last: "I do hate Mondays.", // the second of the five is caught again; `last` says the thing nobody could guess
};
const TYPED = "Biscuit2020!"; // the second one's new password
// The names, jobs and things below can be read in the pictures of the desks, so they stay unless new pictures are made. What is said about them can change.
// The five desks: what is seen there, what it guesses, what the password really is. A beat is a beat of the tune.
const BEAT = 60 / 172, FPS = 30, INTRO = 4, ROUND = 16;
// look: [picture, box x, y, w, h in the picture (1920 wide), what it is, what goes into the password, 1 = crossed out, zoom, zoom towards x, y]
const DESKS = [
  { who: "Brenda", job: "Finance", deep: "#5a1220", back: "#ff7f6e", at: 1, real: ["brendajune17"], says: "Happy birthday, Brenda.",
    look: [["brenda-c", 620, 50, 420, 520, "a birthday", "brenda"], ["brenda-b", 440, 140, 720, 190, "a month", "june"], ["brenda-b", 760, 470, 150, 160, "a day", "17", 0, 1.9, 830, 560]],
    list: ["brendajune17", "Brenda1706", "brenda17", "birthday17", "june17", "cake17", "brenda2026", "brendabday", "brendacake", "ilovecake"] },
  { who: "Keith", job: "Sales", deep: "#06382a", back: "#35b083", at: 4, real: ["Biscuit2019!"], says: "Good dog. Bad password.",
    look: [["keith-a", 410, 190, 1100, 700, "a dog", "Biscuit"], ["keith-b", 660, 700, 640, 230, "a year", "2019"], ["keith-c", 900, 460, 340, 330, "a hint", "!"]],
    list: ["biscuit2019", "Biscuit2019", "Biscuit123!", "Biscuit2019!", "Keith2019!", "gooddog2019", "biscuitandme", "woof2019!", "football2019", "Biscuit1"] },
  { who: "Sofia", job: "HR", deep: "#0c2c52", back: "#7cbcf2", at: 2, real: ["Winter2026"], says: "In the autumn it was Autumn2026.",
    look: [["sofia-a", 560, 115, 690, 900, "a rule", "Autumn", 1], ["sofia-b", 540, 30, 860, 830, "a season", "Winter"], ["sofia-c", 590, 130, 880, 160, "a year", "2026"]],
    list: ["Winter26", "Winter2026", "December26", "Snow2026", "Xmas2026", "Winter90", "Sofia2026", "Christmas1", "Frosty2026", "SnowGlobe1"] },
  { who: "Stefan", job: "IT Security", deep: "#231452", back: "#7a67e0", at: 10, real: ["admin"], says: "It couldn’t believe it either.",
    look: [["stefan-a", 430, 30, 980, 580, "a camera", "?"], ["stefan-b", 460, 90, 1320, 800, "two mousetraps", "??"], ["stefan-c", 610, 20, 730, 960, "a gas mask", "???"]],
    list: ["F0rtress_9!", "C4mera$Eye", "xK9$vQ2!mZ", "Tr4p#2026!kX", "N0b0dyGetsIn!", "G4sM4sk!77", "Ch3st-L0ck#", "M0useTr4p?!", "S3cure&Safe8", "admin"] },
  { who: "Olga", job: "Front desk", deep: "#063f3c", back: "#ffc531", at: 0, real: ["my gnome Gerald", "hates Mondays"], says: "Not in its 10 guesses.",
    look: [["olga-a", 620, 0, 560, 1010, "a friend", "gerald", 0, 1.12, 1300, 640], ["olga-b", 280, 180, 600, 620, "a hobby", "tea"], ["olga-c", 620, 60, 620, 960, "a pet?", "cat"]],
    list: ["Gerald1", "gerald123", "ilovetea", "Gerald2026", "mycat1", "teatime1", "catcatcat", "gnome123", "geraldtea", "olga1234"] },
];
const START = DESKS.map((_, i) => INTRO + ROUND * i), SCORE = INTRO + ROUND * 5 + 4, APP = SCORE + 7, NAME = APP + 15, END = NAME + 9.5;
