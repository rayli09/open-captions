// ---------------------------------------------------------------- everything you change first
export const NAME = "Soundly", LINE = "Security so good, it’s boring.";
export const LOGO = "";                                                 // a picture in assets, such as "logo.svg", instead of the name at the end
export const CHANNEL = "ZERO NEWS", BREAKING = "BREAKING NEWS", LIVE = "LIVE";
// headlines: the small label, black words, coloured words
export const HEADS = {
  anchor: ["BREAKING", "NOTHING HAPPENED", "LAST NIGHT"], duck: ["LIVE FROM THE SERVER", "STILL ON", "AT TIME OF REPORT"], split: ["LIVE FROM THE SERVER", "STILL ON", "SOURCES CONFIRM"],
  sheep: ["EYEWITNESS", "LINDA", "SAW NOTHING"], bear: ["NIGHT GUARD", "DAVE", "COULD NOT COMMENT"], hippo: ["EXPERT", "PROF. HOLT", "FLAT LINES"], but: ["JUST IN", "SOMEBODY TRIED", "ALL NIGHT"],
  raccoon: ["ANONYMOUS", "KEVIN", "WANTS A NAP"], who: ["DEVELOPING", "SO WHO", "STOPPED KEVIN?"], shown: ["EXCLUSIVE", "THIS DID", "NOBODY NOTICED"], weather: ["OUTLOOK", "NOTHING", "THEN MORE OF IT"], end: ["IN OTHER NEWS", "NO OTHER NEWS", "SEE YOU TOMORROW"] };
export const PLACES = { anchor: "STUDIO", duck: "SERVER ROOM", sheep: "ACCOUNTS", bear: "FRONT DOOR", hippo: "UNIVERSITY", raccoon: "SECRET PLACE", weather: "STUDIO" };
export const TICKER = ["SERVER STILL ON", "COFFEE MACHINE FINE", "PHONE DID NOT RING", "PASSWORDS WHERE WE LEFT THEM", "PLANT WATERED", "ALARM TESTED, WORKS, WENT BACK TO BED", "NO UPDATES TO THIS STORY"];
export const PANEL = { on: "ON", title: "Last night", tries: 41902, triesName: "tries", inName: "got in", foot: "You slept through all of it.", rows: [["23:14", "password123"], ["01:02", "Password123"], ["02:47", "password123!"], ["03:58", "please"], ["04:40", "PLEASE"], ["05:31", "kevin1"]], no: "No." };
export const MAP = [["Here", .33, .30], ["There", .60, .20], ["Accounts", .55, .60], ["The west", .30, .62], ["Everywhere else", .80, .44]], MAPS = "nothing";
export const CHART = ["Things that happened", "9 pm", "5 am"];
export const SUN = "#ffc917", INK = "#15161c", PAPER = "#fffaf0", MARK = "#e2411f";
// The recorded voice says "Soundly" once. For another name: SOUND = "score-no-name.mp3", and in SAID the row "d3" becomes ["d4", "duck", 13.86, "This did, Gordon!"]
export const SOUND = "score.mp3";
// what is said: who, when (in bars of 1.8667 seconds), words. The recordings are assets/sounds/voice/ID.mp3, js/voice.js holds how far each mouth opens
export const SAID = [
  ["a1", "walrus", 1.05, "Good evening. Last night, nothing happened."], ["a2", "walrus", 2.52, "We go live, to where it didn’t."], ["d1", "duck", 3.75, "Gordon! Behind me, you can see a server. It is on."],
  ["a3", "walrus", 5.32, "And now?"], ["d2", "duck", 5.96, "Still on, Gordon."], ["s1", "sheep", 6.62, "I was here all night. I saw nothing."], ["f1", "hippo", 8.72, "It was flat. And then, it stayed flat."],
  ["a4", "walrus", 10.17, "But somebody did try."], ["r1", "raccoon", 11.24, "I tried forty-one thousand passwords. I’m so tired."], ["a5", "walrus", 13.06, "So who stopped him?"], ["d3", "duck", 13.86, "This did, Gordon! It’s called Soundly."],
  ["a6", "walrus", 15.86, "Tomorrow: nothing. With more nothing from the west."], ["a7", "walrus", 17.62, "In other news... there isn’t any."], ["a8", "walrus", 18.98, "Good night."]];
