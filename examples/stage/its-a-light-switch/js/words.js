// ---------------------------------------------------------------- everything you change for your own product: all that is said, and the beat it is said on (160 beats a minute)
const BEAT = .375, FPS = 24;
const NAME = "Nightly", LINE = "Work has an off switch.";
const LOGO = "", LOGO_NIGHT = "";                                  // files in `assets` that go in the place of NAME: on a white wall, and when the light is off (without the second one it turns white)
const TAG = "WORK";                                               // the label under the switch: what it turns off, up to 8 letters
//            shot, from beat, to beat, words
const SAID = [
  [0, .8, 4, "Introducing something new."],
  [1, .2, 3.5, "Two screws."],
  [2, .2, 3.5, "One moving part."],
  [3, .2, 3, "No screen."],
  [4, .2, 3, "No notifications."],
  [5, .2, 3, "And it does exactly one thing."],
  [7, .9, 3.5, "It’s a light switch."],
  [8, .9, 3, "For work."],
  [9, 0, 3, "Your inbox."], [9, 3, 4, "Off."],
  [10, 0, 3, "Your meeting."], [10, 3.5, 4, "Off."],
  [11, 0, 3, "“Quick question.”"], [11, 3, 4, "Off."],
  [12, 0, 5, "Your office."], [12, 5, 6, "Off."],
  [13, 0, 4.5, "Everybody’s office."], [13, 4.5, 6, "Off."],
  [14, 0, 2.5, "Tuesday."], [14, 2.5, 4.5, "Off."],
  [15, 0, 2.5, "The sun."], [15, 2.5, 4.5, "Off."],
  [16, .6, 3, "Who is that?"],
  [17, .2, 2.8, "Dave."],
  [17, 3.3, 5, "Good night, Dave."],
  [20, .4, 2, "9:00."], [20, 3.0, 5, "Good morning. Sorry."],
];
const MAILS = ["Re: Re: Re: Fwd: Budget", "Just bumping this", "Following up", "Did you see my last email?", "URGENT: lunch order", "Per my last email", "Circling back", "Reminder: reminder", "Action required (still)", "Re: that thing", "Synergy workshop", "You were mentioned 31 times", "Invoice, again", "Quick sync?", "FYI", "Re: FYI", "Thoughts?", "Any thoughts?", "???"];
const CHAT = [["Quick question", 0], ["Got a sec?", 1], ["Hey", 0], ["You there?", 0], ["Circling back on this", 1], ["No rush", 0], ["But today", 0], ["Can you hop on a call", 1], ["It’ll be five minutes", 1], ["Ping", 0]];
const PEOPLE = ["Carol", "Tom", "Priya", "Tom’s iPad", "You", "Lena", "Marcus", "Joan", "Notetaker"];
const INBOX = ["Inbox", "unread"], MUTE = "You’re on mute";
const APP = { before: "5:59", at: "6:00", name: "Nightly", done: "Nightly is on. Work is off.", rows: ["Inbox", "Meetings", "Chat"], until: "until 9:00", on: "#ff9f43" }; // your product on a screen: three things go off, one after the other
