// ---------------------------------------------------------------- everything the film says and shows. For another product, change this file and no other.

// The shape of the line, the times, the cuts and the music are the film: they stay. If a line is too long, the film stops and says which.
// Before filling it in, decide the story: which three things does THIS product show its user, on the way from "How come?" to the answer? Those are the three held pictures. In the
// original they come out of the world, because a chart that answers has the whole day to choose from. A product that finds a cause shows its own evidence, step by step (what the user
// saw, where it broke, why), and then what it does about it. Three things that merely happened to the customer make a nice day in which the product is not seen.
const FILM = {
  name: "How come?",
  logo: "", // a file in `assets` that goes in the place of the name, on `ground`
  look: { ground: "#f6c945", ink: "#1b1508", accent: "#d8311f", paper: "#fff7e0", good: "#1d7a3e" }, // the chart's colours. The pictures keep their own
  tagline: "Charts that can answer.", // what it does, in plain words: whoever has understood nothing so far understands it here
  // One number people of this trade watch, over ten marks. The line rises a little, rises a lot, and falls off a cliff at the end: say what does that.
  chart: {
    title: "Cones sold, Saturday", titleAfter: "", // `titleAfter` only if the number means something else after the second question
    ticks: ["10", "11", "12", "13", "14", "15", "16", "17", "18", "19"], // hours, days, weeks, versions
    total: 312, after: 402, // the number now, and without the third reason. Larger: the cliff goes. Smaller: the hill gets flatter
    write: (n) => `${Math.round(n)}`, // how it is written: `$${...}`, `${...}%`, n.toLocaleString("en-US")
  },
  // What is typed, in the user's words. The second line is the turn of the film: the product does something about the third reason, and the line moves because of it.
  // So `then` asks for what the product really does: fix it, block it, leave it out, undo it. "And without ...?" only for a product that can work that out.
  ask: { empty: "Ask this chart", first: "How come?", then: "And without the gull?" },
  done: "", // what stands at the third reason once the line has moved, if something was done: "Fix merged", "Blocked"
  // The answer, in three. They hang together: the third follows from the first two and is big enough to explain the whole cliff. Don't let the product count what it doesn't count: `sum` may be "". They sit on the line at marks 2.7, 5.25 and 7.7 of the ten, so `when` must agree with `ticks`: the first at the small hill, the second as it climbs,
  // the third at the cliff. The third is the surprise and the joke: the one thing somebody would like to take away. Where `sum` is a number,
  // the third's is exactly `after` minus `total`, turned round.
  // `picture` is held for about two seconds and must be that reason, seen; `quick` are only the beat before it, 6, 5 and 6 of them, and may be anything with this shape;
  // one or two from this product's own world (a log, a queue, a receipt) keep the rest from looking left over.
  // Pictures are in `shelf.js`. Held: sun, ferry, gull, mail (newsletter sent), chat (an assistant recommends you), bots. Quick: ridge, knit, dune, melon, whale, leaf, cat, wave,
  // coaster, scoop, quilt. For another reason draw its picture there; one drawn for the product is worth more than three that nearly fit. Its own noise goes into `sound.js`, beside the others.
  reasons: [
    { when: "11:40", say: "The sun came out.", label: "Sun", sum: "+64", good: true, picture: "sun", quick: ["ridge", "knit", "dune", "melon", "whale", "leaf"] },
    { when: "14:15", say: "The ferry came in.", label: "Ferry", sum: "+171", good: true, picture: "ferry", quick: ["cat", "wave", "coaster", "scoop", "quilt"] },
    { when: "16:40", say: "A gull.", label: "Gull", sum: "−90", good: false, picture: "gull", quick: ["dune", "whale", "melon", "cat", "ridge", "scoop"] },
  ],
  chat: "yoursite.com", // only for the picture `chat`: who is recommended
  // After the name the third reason comes back and sits down on the line. With `undoes` the line gives way under it, as it did before; without, give it a last
  // word in `visitorSays`, or the film ends on nothing.
  // If it isn't the gull, take the two `cry` out of the last line of `sound.js` that has them.
  visitor: "gull", visitorSays: "", undoes: true,
};
