// Every word, colour and time of the film. b is a beat of 120 to the minute: BEAT seconds.
const BEAT = .5, NAME = "Gradually", TAG = "Ship it to Gary first.";
const INK = "#17122e", TOMATO = "#ff5535", PINK = "#ffb9d6", COBALT = "#2b3bff", BUTTER = "#ffdf70", MINT = "#b4f2cf", SKY = "#a6d3ff", PAPER = "#ffffff", FOG = "#e9e7f2";
const FEATURE = "New checkout", GROWS = [[0, 1], [.5, 10], [1, 100], [1.5, 1000], [2, 214806]]; // [beat, how many people the button would reach]
const DOUBT = [[2.9, "You"], [3.9, "uhh"], [4.75, "maybe not"]];
const FIRST = [[6, "Ship it"], [7, "to Gary"], [8, "first."]];
const GARY = ["Gary", "looks fine", "I liked the old one."];
const STEPS = [0, 1, 5, 10, 25, 50, 100];                             // where the slider can stop, in per cent
const DRAG = [[20, 1], [21.5, 2], [23, 3], [24.5, 4]];                // [beat, which of the STEPS]
const RINGS = [0, 1, 2, 3, 5];                                        // rings of people around Gary who have it by then
const CRASH = ["−31%", "And it’s only Germany."];
const PAY = ["Buy now", "Jetzt", ["zah", "lungs", "pflich", "tig"], "bestellen"], PAYS = [32, [33, 33.25, 33.5, 33.75], 34.5]; // too long for its button, on a beat each
const LANDS = [["Brazil", BUTTER, INK], ["Japan", PINK, INK], ["France", COBALT, PAPER], ["Germany", TOMATO, PAPER], ["Kenya", PAPER, INK], ["Canada", INK, PAPER], ["India", "#ff9a3d", INK]], LATE = 3;
const WAITS = "Germany can wait.", COUNT = [[45, "50%", PINK, INK], [46, "75%", BUTTER, INK], [47, "99%", COBALT, PAPER]];
