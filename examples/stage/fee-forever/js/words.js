// Every word and time of the film. b is a beat: BEAT seconds. The tune in tune/make.py uses the same beats.
const BEAT = .4, END = 72;
// The email. A line is [before, after, from, until]: between the two beats the wrong letters go and the right ones come.
const MAIL = [
  ["Dear [First name],", "Dear Anna,", 4.6, 6.4],
  ["We love our costumers.", "We love our customers.", 12.6, 15.4],
  ["It is fee forever.", "It is free forever.", 24.2, 26],
  ["See attached.", "See attached.", 0, 0],
  ["Sale ends 31 June.", "Sale ends 30 June.", 38.6, 40.2],
  ["Kind regards, Tom", "Kind regards, Tom", 0, 0],
];
const LAST_LINE = "Sent from my fridge.";
// What the crew says: [from, until, line, letter it stands at, words]
const SAYS = [[1.6, 4.2, 0, 8, "Who is First name?"], [6.8, 8.6, 0, 6, "Hi, Anna."], [10, 12.4, 1, 14, "Costumers?"], [18.4, 20.6, 2, 7, "FEE?!"], [20.8, 23, 2, 8, "Get an R!"], [29.4, 31.6, 3, 9, "Attached what?"], [36.2, 38.4, 4, 11, "June has 30."], [62.6, 65, 6, 6, "Did we check that one?"], [65.4, 67, 6, 13, "Yes."], [67.6, 71.2, 6, 13, "It’s true."]];
const CLIP = [31.4, 34], SEND = 46.6, AWAY = 47.6, NAME = [50, "Carefully"], TAG = [52.4, "Reads it before 40,000 people do."], ENDING = 61, CLOCK = ["8:41", "9:00"], TO = "to 40,000 people at 9:00";
