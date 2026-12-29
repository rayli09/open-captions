// What is counted, and how it counts. The rest of the board fills itself from what is said.
const TITLE = "THE SPRING OPEN";
const COUNT = ["SPRINGS", (w) => /^spring/i.test(w) && !/springboard/i.test(w)];          // each time this is said, one more
const ALSO = ["mousetraps", "guns", "exercisers", "hinges", "pogo"];                       // and for each of these
const PAR = 1, LISTENING = [["", 3], ["on with", 2], ["cigarette", 1], ["bother", 0]];     // [when these words are said, how many still listen]
const PAUSES = [2.9, 11.35, 15.3, 18.1, 33.1, 33.9, 42.25];                                 // where the talk was cut: the board starts afresh
const CLOSER = [[2.9, 11.35, 1.35, .42, .42], [11.35, 15.3, 1.3, .7, .4], [18.1, 27.8, 1, .5, .5], [33.75, 42.25, 1.12, .5, .5]];  // [from, to, zoom, x, y]
