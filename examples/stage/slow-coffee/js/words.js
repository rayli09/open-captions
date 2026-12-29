const LOGO = ""; // a file in `assets` that stands in the place of the name at the end, on NAVY
const TALL = innerHeight > innerWidth, pick = (wide, tall) => (TALL ? tall : wide), SW = pick(1920, 1080), SH = pick(1080, 1920); // a tall page has its own cameras: cards on top, the building below
// Every word, number, colour and time of the film. b is a beat: BEAT seconds. The tune in tune/make.py uses the same beats.
const BEAT = .4, END = 82, NAVY = "#15193d", CREAM = "#fff7ea", HOT = "#ff4b26", COLD = "#3157e8", PAPER = "#ffffff";
const HINT = "Ask your office", IDEA = ["idea", "ideas"], DAYS = ["Monday", "Tuesday"];
const ASK = "Where do good ideas happen?", TYPED = [.5, 4.4], ENTER = 5.1, OPENS = 6, MAP = 10.8;
// what each floor says: [beat, until, which floor, its name, the counts as [beat, number], a line that comes later]
const FLOORS = [[13.2, 18.9, "Floor 3", "Innovation Lab", [[13.2, 0]], [15.8, "Cost: 2.1 million"]], [19.4, 24.9, "Floor 2", "Brainstorm room", [[19.4, 0], [21, 1]], [22, "“Shorter meetings.”"]], [25.4, 33.4, "Floor 1", "Coffee machine", [[25.4, 0], [27, 12], [28, 48], [29, 97], [30, 163], [31, 214]], null]];
const WHY = [34, "Why there?"], SLOW = [36.6, "It takes", "4 minutes.", 240 /* seconds on the clock over the machine */], TALK = [[38.4, 40.9, 0, "What if we just ask them?"], [40, 42.4, 1, "Ooh."]], PICK = [42.6, 43.8, 45.4, 47], CHOICES = ["Buy a faster one", "Buy 3 more slow ones"];
const FALL = [48.5, 50, 51.5], ALLDAY = ["Good ideas", "today"], TOTAL = [[48, 214], [50, 611], [51, 902], [52, 1204], [53, 1486], [54, 1715], [55, 1902]], NAME = [62, "Internally"], TAG = [65.4, "See what really works."];
const MORNING = [69.4, 71.4], NEWS = [72, "Facilities", ["Good news! We fixed all", "the coffee machines."]], COOL = 75.4, HOME = 76, NONE = 78.6;
const HOURS = [[0, 9], [7, 9], [13, 13], [25, 14.7], [34, 15.6], [47, 16.5], [54, 18.5], [69.4, 18.5]]; // the clock of a Monday in winter; Tuesday is always 8:02
