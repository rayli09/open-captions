// ---------------------------------------------------------------- everything the film says and shows. For another product, change this file and no other.

// Times, jumps, light, music and the size of the type are the film: they stay. If a line is too long, the film stops and says which.
const LOGO = ""; // a file in `assets` that stands in the place of the name near the end, on the colour of `yes`
const TALL = innerHeight > innerWidth, pick = (wide, tall) => (TALL ? tall : wide), SW = pick(1920, 1080), SH = pick(1080, 1920); // on a tall page long lines stand on two rows and the app has four tiles in a row
const DARK = "dark", LIGHT = "light"; // the ink on a ground: dark on pale ones, light on deep ones
const FILM = {
  name: "Forthwith",
  tagline: "Say it once. It gets on with it.",
  first: "We launch on Friday.", // what the user types or is asked: the one thing that sets everything off
  colours: { ink: "#17152a", cream: "#fff6e6", done: "#17946f", doneSoft: "#d5efe3", doneInk: "#0d6b4d", grey: "#7b7689" }, // the type on pale and on deep grounds, the ticks, the small lines in the app
  typing: { ground: "#2f59e8", ink: LIGHT },
  // Ten landings, each caused by the line above, in the order they really happen: nothing the customer decided or set up earlier. `thing` is a name in `shelf.js`. `say` is what has just been done, two to four words.
  // `more` is the dry aside, true for these users. `yaw`: how it is turned, -.6 to .6.
  // `tile`: its name and one small line in the app, how it is turned there, and the tile's colour (left out, it is a pale one of `ground`).
  // Show the job itself: a thing that needs explaining (a cat for a firewall) costs the line its joke, and one that comes back must mean the same.
  jobs: [
    // The first one is opened later and shows its proof: see `opened`.
    { thing: "bug", ground: "#a9dcc6", ink: DARK, yaw: -.55, say: "Fixed the login.", more: "Emails with a plus sign. Of course.", tile: ["Login", "Fixed", -.5, "#d3efe4"] },
    { thing: "card", ground: "#f7b7c6", ink: DARK, yaw: .34, say: "Switched on payments.", more: "Tested with one real dollar.", tile: ["Payments", "On", .34, "#fde0e6"] },
    { thing: "letter", ground: "#f6b83c", ink: DARK, yaw: -.3, say: "Wrote to the waiting list.", more: "All 2,140 of them, by name.", tile: ["Waiting list", "2,140 sent", -.25, "#fdeac2"] },
    { thing: "lock", ground: "#1c6a55", ink: LIGHT, yaw: .38, say: "Did the security form.", more: "212 questions. You're welcome.", tile: ["Security", "212 answers", .35, "#d3ebe2"] },
    { thing: "plug", ground: "#ef5230", ink: LIGHT, yaw: -.35, say: "Hooked up the analytics.", more: "You'll be refreshing it by ten.", tile: ["Analytics", "Counting", -.3, "#fddbd2"] },
    // The pause: the music stops for two and a half seconds and the duck narrows its eyes. Keep the duck; it is the one with an opinion.
    { thing: "duck", ground: "#8fc9f2", ink: DARK, yaw: .12, say: "Explained it to the duck.", tile: ["Duck", "Convinced", .1, "#dcedfb"] },
    // Three quick ones, 1.25 s each: few words, and `more` only on the first of them.
    { thing: "camera", ground: "#f3dcae", ink: DARK, yaw: .35, say: "Filmed the demo.", more: "Nobody said um.", tile: ["Demo", "1 min 10", .35, "#f8ecd2"] },
    { thing: "watch", ground: "#c9b7f3", ink: DARK, yaw: -.4, say: "Made it load faster.", tile: ["Speed", "0.8 s", -.3, "#dbe0f6"] },
    { thing: "horn", ground: "#f8d552", ink: DARK, yaw: -.45, say: "Told everyone.", tile: ["News", "Everywhere", -.4, "#fdf0b9"] },
    // The arrival: what the user has now. It has no tile, the app opens in front of it.
    { thing: "rocket", ground: "#30357c", ink: LIGHT, yaw: .35, say: "You're live.", more: "It is Friday, ten past nine." },
  ],
  // The tenth tile: also done, but it never lands.
  alsoDone: { thing: "globe", ground: "#f7906f", tile: ["Domain", "Moved", .2, "#fddccf"] },
  // The app: what stands at the side, with its count, who said the first line, and the one thing it asks back.
  app: {
    done: "done", // after "4 of 10"
    title: "Launch on Friday", said: "You, on Tuesday", side: [["Launch", "10"], ["Onboarding", "3"], ["Hiring", "1"], ["Taxes", ""]],
    ask: "Nora is your first customer.", more: "Shall I send her something?", button: "Yes, please", pressed: "#b02c53", // the button has the colour of `yes`, and this one while it is pressed
  },
  // The first tile, opened: what was wrong, the one line that changed (any small text, not only code), and three things that prove it.
  opened: {
    title: "Fixed the login", more: "It turned away every email with a plus.",
    file: "login/email.ts", before: "name: /^[a-z.]+$/", after: "name: /^[a-z.+]+$/",
    proof: ["nora+work@mail.example", "148 tests pass", "Live since Tuesday, 14:02"],
  },
  // `yes.thing` stands beside the question and is what comes of the click.
  yes: { thing: "cake", ground: "#d8436c", ink: LIGHT, say: "Sent Nora a cake." },
  // After the name: one more thing is typed, and the duck, eyes wide, pays the joke back.
  again: "Great. Let's rewrite it.",
  last: { ground: "#8fc9f2", ink: DARK, say: "Telling the duck." },
};
const USED = [...new Set(["bubble", "duck", ...FILM.jobs.map((j) => j.thing), FILM.alsoDone.thing, FILM.yes.thing])];
