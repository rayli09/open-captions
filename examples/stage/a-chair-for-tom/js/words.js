// Every word, number and time of the film. A time is a beat: BEAT seconds. The tune in tune/make.py uses the same beats.
const BEAT = .375, END = 78;
// Day 0 is the first page. Every other day is counted from it.
const TODAY = Date.UTC(2026, 11, 28), HAVE = 212400;
// What somebody asks: [from, typed until, words, ground, what comes of it, from when, money out each month from then]
const ASKS = [
  [0, 2.4, "How long does your money last?", "#ffc928", "", 7, 85000],
  [10, 12.4, "What if we hire Tom?", "#4fd39c", "−10 days", 15, 98000],
  [18, 19.8, "And get Tom a chair?", "#ff9ec4", "−1 day", 21, 98000],
  [24, 26.6, "What if we launch with a brass band?", "#ff6a45", "−28 days", 31, 98000],
  [34, 36, "What if they only play one song?", "#5bbcff", "+2 days", 38.6, 98000],
  [41, 43, "What if we sell the ping-pong table?", "#b8a2ff", "+0 days", 45, 98000],
  [49, 52.6, "What if we charge for it?", "#2b3fe6", "", 99, 98000],
];
// The pages turn: [from, first day, last day, sheets, beats between two sheets]
const MOVES = [[3, 0, 76, 15, .2], [13, 76, 66, 10, .14], [20.4, 66, 65, 1, 1], [28.4, 65, 37, 13, .15], [36.6, 37, 39, 2, .8]];
const RUN = 54.6, OUT = 64, LIFT = [43.6, 45]; // the pages run away, there are none left; one page nearly turns
const SAYS = [[16, 17.8, "Sorry."], [22, 23.8, "It’s a very nice chair."], [46, 48.6, "Nobody wants it."]];
const TOM = 13, CHAIR = 21, BAND = 26, TABLE = 41, PRICES = [[41, "$600"], [44, "$60"], [45, "$6"], [46, "free"]];
const LASTS = "Your money lasts until", BANK = "In the bank", OUTGO = "Going out each month", DAYS = (n) => (n === 0 ? "today" : `in ${n.toLocaleString("en-US")} days`), NO_PAGE = ["That was", "the last page."];
const COMING = "Coming in each month", MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"], WEEK = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const CASH = (n) => `$${n.toLocaleString("en-US")}`, DATE = (month, day) => `${month} ${day}.`;
// The head of the calendar, one colour for each question; the ground of the end; the colours of a loss and a win.
const INKS = ["#e8452c", "#0f8f62", "#d63a7d", "#c2301a", "#1672c4", "#6a48d8", "#2b3fe6"], FINALE = "#4fd39c", LESS = "#ffd84a", MORE = "#7dffb2";
const LOGO = ""; // a file in `assets` that stands in the place of the name at the end, on FINALE
// Drawn and always there: Tom, who sits down in a throne; a brass band of five; a ping-pong table with a price; the calendar.
const NAME = [67, "Indefinitely"], TAG = [68.4, "See how long your money lasts."], LAST = [71.6, "And chairs for the band?"], CHAIRS = 74;

// Small helpers for all the files.
const TALL = innerHeight > innerWidth, pick = (wide, tall) => (TALL ? tall : wide), W = pick(1920, 1080), H = pick(1080, 1920), TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, ramp = (t, a, b) => clamp((t - a) / (b - a)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, out3 = (x) => 1 - (1 - clamp(x)) ** 3, spring = (x) => (x <= 0 ? 0 : 1 - Math.exp(-7 * x) * Math.cos(13 * x));
