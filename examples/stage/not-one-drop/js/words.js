// What is said, by the beat (9 pictures): when it begins, how long it takes in seconds, and the words in the pieces they are shown in. *Stars* are yellow.
// The voice is assets/sounds/voice.mp3 (tune/voice.py says it, free, on your own machine). Words that hang on things (4 SPRINGS, DAVE) are `label()` in blender/main.py.
const BEAT = .3, NAME = "Obviously", TAG = "The simple way first.", INK = "#1b2036", WHITE = "#ffffff", YELLOW = "#ffd52e", TONES = { blue: "#1668f0", red: "#e8261c", green: "#0f9d58" };
const SAID = [
  [.6, 1.94, ["How do you carry", "*a coffee*", "without *spilling* it?"]], [8.6, 1.04, ["Well, you walk", "*slowly.*"]], [13.2, 1.14, ["But that takes", "*all day.*"]],
  [17.7, 1.38, ["So, you put it", "on *springs.*"]], [23.6, 1.08, ["But now", "it *bounces.*"]], [29.2, 1.66, ["So, you hang it", "in a *gyroscope.*"]], [35.6, 1.31, ["But that needs", "*both hands.*"]],
  [41.2, 1.14, ["So, you give it", "*wheels.*"]], [46.2, 1.44, ["But wheels find", "*every crumb.*"]], [52.2, 1.19, ["So, you lay", "some *rails.*"]], [57.2, 1.48, ["But the rails", "go through *Dave.*"]],
  [63.2, .97, ["So, you", "*move Dave.*"]], [68.4, 1.24, ["But the floor", "isn't *level.*"]], [73.2, 1.25, ["So, you tilt", "*the building.*"]], [79.3, 1.13, ["But the Earth", "is *spinning.*"]], [84.2, 1.07, ["So, you", "*stop the Earth.*"]],
  [94.2, 1.74, ["And there it is.", "*Not one drop.*"]], [102, .7, ["“It's *cold.*”"]], [105.6, 1.1, ["Or…", "you use *a lid.*"]],
  [121.6, 1, ["But what about", "*milk?*"]],
];
const LID_ON = 109, NAME_AT = 111.5, TAG_AT = 114.6;
