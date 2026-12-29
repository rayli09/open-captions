// Every word of the film. `BEATS` are the moments, in seconds, where the piano and the beatbox land: they were played by hand, so they sway.
const NAME = "Apparently", TAG = "Your website texts you.", SITE = "Your website";
const LIST = [["Kevin", "it works on my machine", "2:14"], ["Mum", "did you eat", "1:50"], ["The bank", "we should talk", "Fri"], ["Dana", "is the shop slow or is it me", "Fri"]];
const HELLO = ["hey. it’s your website.", "i feel weird."];
const HURTS = { ask: "Where does it hurt?", rows: [["Front page", "0.3 s", 0], ["Search", "0.4 s", .1], ["Cart", "0.6 s", .2], ["Checkout", "9.4 s", 1], ["Blog", "nobody goes there", .1]], pick: 3, says: "ow." };
const CHAT = { since: "since friday, 4:58 pm", touch: "who touched something?", who: ["Me", "Kevin", "The intern", "The cat", "Nobody, obviously"], pick: 1, me: "Kevin", knew: "knew it.", look: "can i see what he did?", awake: "is he awake?", me2: "asleep", found: "found it.", waits: "he told me to wait 9 seconds.", on: "on it.", me3: "be gentle", better: "oh. that’s better.", sorry: "he sounds sorry." };
const CAUSE = { note: "“tiny fix, no risk”", by: "Kevin, Friday, 4:58 PM", file: "checkout.js", old: "wait(9)", now: "wait(9000)" };
const CURE = { ask: "Pick a cure", rows: [["Ignore it", "worked for the blog"], ["Off and on again", "a classic"], ["Undo the tiny fix", "4 seconds"], ["Wake Kevin", "please don’t"]], pick: 2 };
const VOICE = { from: "Kevin", said: "“It worked on my machine.”" };
// what else it texts about: title, message, how warm it is
const TEXTS = [["Slow page", "i’m out of breath", .8], ["Broken link", "i’ve lost a door", .6], ["Old certificate", "my passport runs out friday", .9], ["Full disk", "i ate too much", .7], ["4,000 visitors", "what did you post??", 1], ["Typo", "you spelled “public” wrong", .75], ["All good", "just checking in", 0]];
const OTHERS = { rows: [["the shop", .1], ["the blog", .5], ["the one from 2011", .9]], line: "add your other ones, too" };
const UI = { title: "Messages", chart: "Temperature", keys: ["Awake", "Asleep", "Unclear"] }; // the phone's own words
const LOGO = ""; // a file in `assets` that goes in the place of NAME
const BEATS = "0.06 0.46 0.89 1.28 1.71 2.11 2.55 2.96 3.36 3.79 4.18 4.57 4.95 5.36 5.84 6.24 6.63 7.03 7.48 7.89 8.29 8.71 9.11 9.53 9.96 10.34 10.76 11.14 11.58 12.01 12.43 12.86 13.26 13.66 14.07 14.48 14.90 15.31 15.74 16.15 16.53 16.92 17.34 17.75 18.15 18.52 18.94 19.30 19.71 20.09 20.51 20.90 21.27 21.66 22.09 22.43 22.84 23.26 23.67 24.06 24.45 24.86 25.29 25.67 26.08 26.50 26.90 27.32 27.68 28.07 28.51 28.89 29.28 29.68 30.12 30.52 30.91 31.33 31.73 32.18 32.58 33.00 33.41 33.81 34.22 34.60 35.06 35.45 35.87 36.24 36.71 37.12 37.54 37.94 38.36 38.80 39.21 39.59 40.04 40.47 40.85 41.23 41.66 42.09 42.54 42.96 43.37 43.80 44.20 44.60".split(" ").map(Number);
