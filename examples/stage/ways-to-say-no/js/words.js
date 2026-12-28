// Everything that is said and shown, by the beat (12 pictures). from, to, who (nina, them, room), the lines. The boards' small words are in blender/no.json.
const BEAT = .4, NAME = "Probably", TAG = "Tells you which no you got.";
const SAID = [
  [.5, 3, "nina", ["Would you", "like one?"]], [3, 4, "them", ["Hmm."]], [4, 4.5, "them", ["Well…"]], [4.5, 5, "them", ["So…"]], [5.1, 7, "them", ["Let’s", "circle", "back."]], [7.1, 9, "nina", ["Is that", "a yes?"]],
  [9.5, 10, "room", ["No."]], [10, 10.5, "room", ["No."]], [10.5, 11, "room", ["No."]],
  [15, 17, "room", ["Let’s", "circle", "back."]], [17, 19, "room", ["I’ll loop", "in Dave."], 640], [19, 21, "room", ["Not this", "quarter."]], [21, 23, "room", ["Love it!"]],
  [27, 29, "room", ["Interesting."]], [29, 31, "room", ["We must", "have lunch."]], [31, 33, "room", ["Quite."]],
  [37, 39, "room", ["Asleep"], 620], [39, 41, "room", ["Behind", "a plant"]], [41, 43, "room", ["Moonwalk"]], [43, 45, "room", ["On the", "phone"]],
  [49, 51, "room", ["Off the", "table"], 600], [51, 53, "room", ["Sits on it"]], [56, 58, "room", ["No."]], [61, 63, "room", ["Dave."]],
  [70.1, 73, "nina", ["Which one", "did I get?"]], [85.1, 88, "them", ["Oh, go", "on then."]], [88.1, 90, "nina", ["Is that", "a yes?"]], [90, 92, "nina", ["Probably."]],
];
// the boards: from, to, title, how many ways. Together they make ALL
const ALL_WAYS = 412, BOARDS = [[23, 27, "At work", 96], [33, 37, "In Britain", 141], [45, 49, "Without a word", 88], [53, 56, "Cats", 60], [58, 61, "Under fives", 1], [63, 66, "Dave", 26]];
const CARD = [["They said", "“Let’s circle back.”"], ["Which no", "No. 1 of 412"], ["It means", "Ask again in March."]];
