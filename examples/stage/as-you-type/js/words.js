// What is typed, and when: 160 beats a minute, 30 pictures a second.
const BEAT = 60 / 160, END = 82, NAME = "Immediately", TAG = "Pictures while you type.";
// from which beat, what stands in the box, what it shows, and where the cursor is (left out: at the end)
const TYPED = [
  [0, "a pea", "pea"], [2, "a pear", "pear"], [4, "a pearl", "pearl"],
  [6, "a ", ""], [6.5, "a c", ""], [6.75, "a ca", ""], [7, "a car", "car"], [9, "a carp", "carp"], [10.5, "a carpe", "carp"], [11, "a carpet", "carpet"],
  [13, "a ", ""], [13.25, "a p", ""], [13.5, "a pi", ""], [13.75, "a pin", "pin"], [15, "a pine", "pine"], [16, "a pinea", "pine"], [16.25, "a pineap", "pine"], [16.5, "a pineapp", "pine"], [16.75, "a pineappl", "pine"], [17, "a pineapple", "pineapple"],
  [19, "a ", ""], [19.25, "a b", ""], [19.5, "a be", ""], [19.75, "a bee", "bee"], [21, "a beet", "beet"], [22.5, "a beetl", "beet"], [23, "a beetle", "beetle"],
  [25, "a ", ""], [25.25, "a c", ""], [25.5, "a co", ""], [25.75, "a cor", ""], [26, "a corn", "corn"], [27.25, "a corn", "corn", 2], [28, "a ucorn", "corn", 3], [28.25, "a uncorn", "corn", 4], [28.5, "a unicorn", "unicorn", 5],
  [31, "a ", ""], [31.25, "a b", ""], [31.5, "a bu", ""], [31.75, "a but", ""], [32, "a butt", "sign"], [34.5, "a butte", "sign"], [35, "a butter", "butter"], [36.5, "a butterf", "butter"], [36.75, "a butterfl", "butter"], [37, "a butterfly", "butterfly"],
  [39, "a ", ""], [39.25, "a h", ""], [39.5, "a ha", ""], [39.75, "a ham", "ham"], [41, "a hams", "hams"], [42.25, "a hamst", "hams"], [42.5, "a hamste", "hams"], [43, "a hamster", "hamster"],
  [44.5, "a hamster i", "hamster"], [44.75, "a hamster in", "hamster"], [45, "a hamster in a", "hamster"], [45.25, "a hamster in a h", "hamster"], [45.5, "a hamster in a ha", "hamster"], [46, "a hamster in a hat", "hat"],
  [48, "a hamster in a ha", "after"], [48.25, "a hamster in a h", "after"], [48.5, "a hamster in a ", "after"], [49, "a hamster in a p", "after"], [49.5, "a hamster in a pa", "after"], [50, "a hamster in a pan", "pan"],
  [57, "a hamster in a pand", "pan"], [58, "a hamster in a panda", "pan"], [58.75, "a hamster in a panda s", "pan"], [59.1, "a hamster in a panda su", "pan"], [59.5, "a hamster in a panda sui", "pan"], [60, "a hamster in a panda suit", "panda"],
  [61.5, "a hamster in a panda suit", "panda", 1], [62, " hamster in a panda suit", "panda", 0], [62.4, "1 hamster in a panda suit", "panda", 1], [63.2, "10 hamsters in panda suits", "ten", 2], [64.4, "100 hamsters in panda suits", "hundred", 3], [65.8, "1000 hamsters in panda suits", "thousand", 4],
  [75, "", ""], [75.25, "t", ""], [75.5, "th", ""], [75.75, "the", ""], [76, "the e", ""], [76.25, "the en", ""], [76.5, "the end", ""], [77.75, "the endi", ""], [77.875, "the endiv", ""], [78, "the endive", "endive"]];
const PAN = 50, SUIT = 60, SAY = 68, LOGO = 71, LAST = 75, BACK = 79, HELP = "Keep typing.";
// one ground for each family of words, all about as light as each other
const GROUND = [[0, "#d8ecc4"], [6, "#cfe3f6"], [13, "#ffe3c2"], [19, "#ead9f7"], [25, "#fff0b8"], [31, "#cdeee6"], [39, "#ffd9d3"], [60, "#ffe08a"], [LAST, "#e4efc9"]];
