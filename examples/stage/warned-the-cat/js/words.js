// ---------------------------------------------------------------- everything the film says and shows. For another product, change this file and no other.

// Times, jumps, light, music and the size of the type are the film: they stay. If a line is too long, the film stops and says which.
const DARK = "dark", LIGHT = "light"; // the ink on a ground: dark on pale ones, light on deep ones
const FILM = {
  name: "Forthwith",
  tagline: "Say it once. It gets on with it.",
  first: "We're moving on Friday.", // what the user types or is asked: the one thing that sets everything off
  typing: { ground: "#2f59e8", ink: LIGHT },
  // Eleven landings, in the order they really happen. `say` is what has just been done, two to four words. `more` is the dry aside, true for these users.
  // `yaw`: how it is turned, -.6 to .6. `tile`: its name and one small line in the app. `wrong: true` marks a tile red. `sound` borrows another thing's noise.
  jobs: [
    { thing: "van", ground: "#83c9f4", ink: DARK, yaw: .42, say: "Booked the van.", more: "Friday at eight. Two people, one piano.", tile: ["Van", "Fri 8:00"] },
    { thing: "carton", ground: "#f9c3cd", ink: DARK, yaw: -.5, say: "Ordered forty boxes.", more: "The strong ones. You own books.", tile: ["Boxes", "40, strong"] },
    { thing: "key", ground: "#1c6a55", ink: LIGHT, yaw: -.25, say: "Told the landlord.", more: "Politely.", tile: ["Landlord", "Told"] },
    { thing: "plug", ground: "#ef5230", ink: LIGHT, yaw: .38, say: "Moved the electricity.", more: "Both meters read, both ends on.", tile: ["Power", "Both ends"] },
    { thing: "letter", ground: "#f6b83c", ink: DARK, yaw: -.3, say: "Forwarded the post.", more: "Even the bills. Sorry.", tile: ["Post", "Forwarded"] },
    // The pause: the music stops for two and a half seconds and the cat narrows its eyes. Somebody or something that has an opinion.
    { thing: "cat", ground: "#c9b7f3", ink: DARK, yaw: .12, say: "Warned the cat.", tile: ["Cat", "Warned"] },
    { thing: "router", ground: "#1b2552", ink: LIGHT, yaw: .35, say: "Got the internet in.", more: "Before the sofa.", tile: ["Internet", "Live"] },
    // Three quick ones, 1.25 s each: no `more`, few words.
    { thing: "cone", ground: "#9bd8c5", ink: DARK, yaw: .6, say: "Saved you a space.", tile: ["Parking", "2 spaces"] },
    { thing: "mug", ground: "#f8d552", ink: DARK, yaw: -.35, say: "Packed the good mug last.", tile: ["Good mug", "Packed last"] },
    { thing: "cactus", ground: "#f7906f", ink: DARK, yaw: .2, say: "Watered him.", tile: ["Cactus", "Watered"] },
    // The arrival: what the user has now. It has no tile, the app opens in front of it.
    { thing: "house", ground: "#30357c", ink: LIGHT, yaw: -.5, say: "You're home.", more: "It is Friday, ten past six." },
  ],
  // The app: its ten tiles, and the one thing it asks back. `yes.thing` stands beside the question and is what comes of the click.
  app: { title: "Moving house", ask: "Pizza on Friday night?", more: "Nobody will find the pans.", button: "Yes, please" },
  yes: { thing: "pizza", ground: "#1a8a73", ink: LIGHT, say: "On its way." },
  // After the name: one more thing is typed, and the cat, eyes wide, pays the joke back.
  again: "And we're getting a dog.",
  last: { ground: "#c9b7f3", ink: DARK, say: "Warning the cat." },
};
const USED = [...new Set(["bubble", "cat", ...FILM.jobs.map((j) => j.thing), FILM.yes.thing])];
