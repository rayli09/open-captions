// Everything that is said, by the beat (10 pictures, 180 a minute). A rule comes on a torn strip; what it does to the password follows on its beat.
const BEAT = 1 / 3, END = 77, NAME = "Simply", TAG = "You are the password.", ASK = "Choose a password.", FIRST = "fluffy";
const RULES = [[3.5, "Needs a capital letter."], [6.5, "And a number."], [9.5, "And a symbol."], [12.5, "A different symbol."], [15.5, "Not your cat’s name."], [21, "Too short."], [24.2, "Too long."], [26.5, "You used this one in 2014."], [29, "Expires in"]];
const PATCH = [[5, 0, "F"], [8, 6, "1"], [11, 7, "!"], [14, 2, "$"]];                       // beat, place in the word, the letter that is stuck on
const SECOND = ["Br0cc0li!", 18.6], MORE = ["Br0cc0li!", 22.2], CAT = 16.6, COUNT = [29.9, 30.6, 31.3], RIP = 32; // the next try, a letter every seventh of a beat
const SHOUTS = ["NO", "MORE", "PASS", "WORDS"], WAY = { ask: "Put your thumb here.", hello: "Welcome,", who: "Fluffy" };
const VIEW = [[0, 960, 470, 1.18, 0], [3.5, 810, 430, 1.44, -.02], [6.5, 1200, 450, 1.5, .02], [9.5, 990, 460, 1.16, -.012], [12.5, 960, 470, 1.24, .014], [15.5, 930, 560, 1.12, -.012], [18.5, 960, 560, 1.2, .012], [21, 1010, 610, 1.16, -.008], [24.2, 850, 545, 1.32, -.026], [26.5, 1080, 545, 1.27, .018], [29, 960, 560, 1.22, -.01]]; // beat, the middle of the picture, how near, how tilted
const WALL = [51.5, 53, 54.5], QUIET = 57.6, THUMB = 58.4, TITLE = 60, LINE = 62, DOOR = 67.4, PAW = 69.4, HELLO = 72;
