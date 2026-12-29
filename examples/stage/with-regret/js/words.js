// Every word of the film. `BEATS` are the moments, in seconds, where the strings land: they were played by hand, so they sway.
const NAME = "Politely", LOGO = "", TAG = "It says no, so you don’t have to.";
// LOGO: a file in `assets` that is written on the paper in the place of the name, both times. The paper is CREAM. SEAL is the word pressed into the wax.
// DEEP and GREEN are the dark paper, CREAM the light one, INK what is written on it; WINE the seal and the sleeve; NEON what the internet looks like.
const GREEN = "#1b4a39", DEEP = "#0e2a20", CREAM = "#f7f0e0", GOLD = "#c9a24b", WINE = "#8e1b33", INK = "#1b3a2e", NEON = ["#ffe600", "#ff2fa0", "#18c8ff", "#ff5a1f", "#8cff2e"];
// Drawn icons, by name: cookie, letter, sale (a letter with a red number), hi, bubble (a question mark), star, screen, form, bell, wheel.
const PIPS = { sale: "9", hi: "Hi!", bubble: "?" };
const FIELD = "Dear internet,", REFUSED = "We said no to";
const TILES = ["cookie", "sale", "hi"];
const WANTED = [["They", "only"], ["wanted", "to", "improve"], ["your", "experience."]];
const INSTEAD = [["Instead,", "they"], ["asked,", "and", "asked."]], ACCEPT = ["Accept all", "ACCEPT ALL", "Yes to all", "Accept all"];
const THEN = "Then,", SURE = ["they", "asked", "if", "you", "were", "sure."];
const PLEAS = [["Are you sure?", "#ff2fa0"], ["Are you really sure?", "#ffe600"], ["Wait! Before you go!", "#18e0ff"], ["We miss you already", "#ff5a1f"], ["1,482 partners value your privacy", "#8cff2e"]];
const MAY = "May we introduce";
const WHAT = [["The", "app", "that"], ["says", "no"], ["for", "you,"]], TO = [["to", null], ["cookies,", "cookie"], ["newsletters,", "letter"], ["and “are you sure?”", "bubble"]];
const SHOP = { url: "megasocks.example", name: "MEGA SOCKS", line: "Socks. But mega.", ask: "We value your privacy!", small: "That is why we share it with 1,482 partners.", yes: "ACCEPT ALL", tiny: "manage options" };
const COUNT = 1482, /* any number: the 1,482 switches count it down */ PARTNERS = "partners", NONE = ["All declined.", "With regret."];
const DEAL = { top: "WAIT!!", mid: "SPIN TO WIN", prize: "10%", yes: "YES! I LOVE DEALS", tiny: "No thanks, I hate saving money" }, CARD = "No, thank you.";
const YEAR = { title: "Your year of “Accept all”", rows: [["Accepted", 1204, 1], ["Regretted", 1203, .985], ["Read first", 0, 0]] };
const DECLINE = { say: "We decline", list: [["surveys", "form"], ["newsletters", "letter"], ["webinars", "screen"], ["five-star ratings", "star"], ["wheels of fortune", "wheel"], ["quick calls", "bubble"], ["push messages", "bell"], ["cookies", "cookie"]] };
const QUICK = "Quick question!!!", SEAL = "No";
const LAST = ["No,", "thank", "you."];
const BEATS = "0.04 0.32 0.61 0.88 1.19 1.49 1.78 2.07 2.37 2.67 2.96 3.24 3.54 3.85 4.13 4.42 4.72 5.01 5.31 5.60 5.90 6.20 6.50 6.78 7.07 7.36 7.67 7.97 8.25 8.54 8.85 9.14 9.44 9.73 10.03 10.32 10.62 10.90 11.21 11.50 11.79 12.10 12.38 12.66 12.96 13.25 13.55 13.85 14.14 14.45 14.75 15.07 15.40 15.75 16.08 16.39 16.70 16.98 17.29 17.60 17.89 18.19 18.50 18.79 19.09 19.38 19.69 20.00 20.29 20.60 20.89 21.19 21.49 21.79 22.09 22.39 22.69 23.00 23.29 23.58 23.89 24.19 24.47 24.78 25.08 25.38 25.67 25.98 26.27 26.58 26.87 27.16 27.47 27.78 28.05 28.35 28.66 28.98 29.29 29.62 29.94 30.28 30.60 30.88 31.19 31.48 31.79 32.08 32.38 32.68 32.98 33.29 33.57 33.88 34.19 34.50 34.82 35.13 35.45 35.79 36.12 36.43 36.71 37.02 37.32 37.63 37.92 38.21 38.58 38.93 39.28 39.61 39.94 40.27 40.58 40.89 41.20 41.50 41.79 42.07 42.34 42.60 42.88 43.21 43.53 43.85 44.15 44.44 44.74 45.06 45.38 45.68 45.97 46.27 46.56 46.86 47.15 47.45 47.74 48.04 48.33 48.63".split(" ").map(Number);
