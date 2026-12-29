// Every word, number and colour of the film. Times are frames, 24 a second. Lines that are too long get smaller, so short ones look best.
const FPS = 24;
const NIGHT = "#07080e", PAPER = "#f1f3ea", GREEN = "#2fe08a", AMBER = "#ffb02e", PINK = "#ff3d8b";
// GREEN is before, AMBER when it goes wrong, PINK when it is bad. NIGHT is the ground. The eye at the start is a picture and stays green, at the end pink
// The server's log that everybody falls past. CLOCK is the hour and minute in front of each line
const CLOCK = "16:59";
const GOOD = ["GET /checkout 200 31ms", "POST /cart 201 18ms", "GET /search?q=lamp 200 44ms", "GET /login 200 12ms", "job:email sent 1 of 1", "GET /orders/8812 200 27ms", "PUT /profile 200 21ms", "cache hit products:44", "GET /health 200 1ms", "POST /pay 200 212ms"];
const BAD = ["POST /pay 500 cart is undefined", "TypeError: cart is undefined", "GET /checkout 500 2ms", "retry 3 of 3 failed", "    at total (checkout.js:41)", "GET /login 503 upstream gone", "job:email failed: no order", "GET /search 502 bad gateway"];
// What is said while they fall
const WORDS = [ // text, first frame, last frame
  ["Friday, 4:59 PM.", 0, 25], ["You", 26, 40], ["You pressed", 41, 61], ["You pressed Deploy.", 62, 80], ["Tested?", 81, 94], ["Mostly.", 95, 107], ["Reviewed?", 108, 120], ["By me.", 121, 134],
  ["1 error.", 155, 167], ["Rollback plan?", 168, 196], ["No.", 197, 203], ["It’s 5:00 PM.", 263, 289], ["Have a nice weekend.", 290, 312]];
// How many errors there are at which frame. FULL is what the badge says when it can't count further
const COUNT = [[204, 48], [207, 312], [210, 907], [214, 1288], [219, 2041], [226, 2904], [230, 3310], [236, 4872], [242, 6120], [249, 7755], [256, 9034], [262, 9999]];
const UNIT = "errors", FULL = "9,999+", ROLL = "Rolling out";
const TAGS = ["checkout", "search", "login", "payments", "emails"]; // the parts of the product that fall, one on each diver
const LABEL = "Deploy"; // the button that starts it, and on which he stands in the end
const AFTER = ["0 errors.", "Taken back in 4 seconds.", "Go home."];
const TITLE = "Softly", TAGLINE = "Releases that undo themselves.";
const LOGO = ""; // a file in `assets` that goes in the place of TITLE, on NIGHT, so take the light one
