// Every word and time of the film. b is a beat: BEAT seconds.
const BEAT = .25, NAME = "Constantly", TAG = "Ask once. Then just look.";
const ASK = "How many people are using my app right now?", NOT_ME = "Not counting me.", IS_ME = "Is that me?";
const NIGHT = [ // [the beat a question comes, the question, its tile, the clock]. The tile lands three beats later
  [18, "Did anybody open my email?", "mail", "00:12"], [24, "What is Mum doing?", "mum", "00:40"], [30, "Is the server OK?", "server", "01:25"],
  [36, "Who else is awake?", "fiji", "02:03"], [42, "Should I change the headline?", "no", "03:31"], [47, "Should I change it back?", "no2", "03:32"],
];
const DAWN = "05:58", ONE = 57, NO = 62.75, BAND = 64;
const GROWS = [[68, "2"], [70, "3"], [72, "8"], [74, "21"], [76, "34"], [80, "55"], [84, "89"], [92, "144"], [100, "377"], [104, "610"], [108, "987"], [112, "1,204"], [128, "1,203"]]; // how many use it, from which beat
const CLOSE = [[84, "sale"], [86, "mumbuys"], [88, "hot"], [90, "berlin"]]; // one look at each of these in the morning
