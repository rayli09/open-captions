// The words over the pictures. The plate on the plinth is in `blender/main.py` (`text(...)`), because it is part of the room.
const FOUND = "Found a bug.", NAME = "Accidentally", TAG = "Breaks your app before your customers do.", AGAIN = "Found another.";
const LAST = 443, STEP = 1, KIND = "webp"; // the number of the last picture
const BEAT = .4451, at = (n) => Math.round(n * BEAT * 24) / 24; // the band's beat
const PLATE = at(6), NEAR = at(9), WIDE = at(15), NUDGE = at(11), HIT = at(19), CRASH = 9.635, BUG = at(25), LEAVE = at(29), CRASH2 = 16.135; // as in blender/main.py
