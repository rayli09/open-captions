// ---------------------------------------------------------------- everything you would change for another product
export const NAME = "HEARTILY", LINE = "Answers every customer.";
export const LOGO = "";                 // a file in assets/, used instead of the name at the end
// What is sung. One string is one row of letters. A dot · shows where a new note starts inside a word; without it the notes are shared out evenly.
// Rows are stretched to fill the picture, so a longer word simply gets narrower letters. Keep a row under about 14 letters.
export const SONG = {
  ask: ["WHAT DID", "EV·ERY·BO·DY", "ASK US"], year: ["IN 20·2·6·?"],
  h1: ["MOST ASKED", "QUES·TION"], q3: ["WHERE’S MY OR·DER?"], q2: ["WHERE IS IT NOW?"], q1: ["AND NOW?"],
  many: ["3·8,·0·00", "OF THEM"], all: ["ALL", "AN·SWERED!"],
  h2: ["LONG·EST", "MES·SAGE?"], four: ["4 PA·GES"], spoon: ["A·BOUT A", "SPOON"],
  h3: ["BUSI·EST", "HOUR?"], three: ["3 A.M."], bed: ["GO TO BED,", "LIN·DA."],
  h4: ["LOUD·EST", "MES·SAGE?"], where: ["WHERE IS", "MY KET·TLE"], kettle: ["KET·TLE!"],
  h5: ["NIC·EST", "MES·SAGE?"], thank: ["THANK YOU."], who: ["GER·ALD?"],
  t1: ["THANK YOU,", "GER·ALD!"], t3: ["THANK YOU, GER·ALD!"],
  every: ["EV·ERY·BO·DY", "GETS AN", "AN·SWER."], even: ["E·VEN GER·ALD."],
};
export const LETTER = "Dear Sirs, it is about the spoon.";     // the first line of the very long letter
export const SPOON = "spoon", KETTLE = "kettle";               // things held up: spoon, kettle, box, phone, heart or cup
// the colours: [behind, rings behind, letters 1, letters 2, letters 3, under the letters, gowns]
export const LOOK = {
  ask:   ["#f3a712", "#f7b32f", "#fff3da", "#47194f", "#fff3da", "#c4700a", "#a3243b"],
  most:  ["#0f6b66", "#16776f", "#fff3da", "#ffb54d", "#ff8d9b", "#084643", "#f0592a"],
  many:  ["#e9573f", "#ef6a50", "#fff3da", "#47194f", "#ffd25e", "#a8311f", "#1f7f79"],
  long:  ["#86b98d", "#93c49a", "#47194f", "#b02f1c", "#fff3da", "#4f8158", "#47194f"],
  night: ["#2a2358", "#322a66", "#b9a7e8", "#ffd98a", "#f6efff", "#17123a", "#5a4b9c"],
  loud:  ["#a3192f", "#b32438", "#fff3da", "#ffc23d", "#fff3da", "#650b1c", "#25174a"],
  hush:  ["#1a1030", "#1f1438", "#8f7fb8", "#fff3da", "#b9a7e8", "#0c0619", "#33245c"],
  joy1:  ["#ffc83a", "#ffd257", "#a3192f", "#47194f", "#0f6b66", "#d18c0c", "#a3243b"],
  joy2:  ["#f79fb2", "#f9adbe", "#47194f", "#a3192f", "#0f6b66", "#cf6680", "#1f7f79"],
  joy3:  ["#8fcbe6", "#9fd4eb", "#47194f", "#a3192f", "#0b5d66", "#5b9fc0", "#f0592a"],
  every: ["#fff0d2", "#fbe5bd", "#a3192f", "#0f6b66", "#e07a10", "#dcc08a", "#a3243b"],
};
export const SOUND = "score.mp3";       // with other words use score-la.mp3: the same choir on "la"
