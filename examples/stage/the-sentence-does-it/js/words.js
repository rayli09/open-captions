// ---------------------------------------------------------------- everything the film says and shows. For another product, change this file and no other.

// The times, the wall, the light of the day, the buttons and the music are the film: they stay. If a line is too long, the film stops and says which.
// Before filling it in, decide the story: one user, one ordinary day, four things this product does for them without being asked again, each set up in one plain sentence. Jobs most of its users have, so nobody thinks it is for another trade.
// The first is set right, the second changed, the third is the one that is kind or funny, the last ends the day. Each has to be something the product really can do.
// The colours, red, green, blue: the letters, what is white, the [yellow] and the {red} button, the light in the letters; and the wall, from 0 to 1.
const INK = [91, 24, 32], CREAM = [255, 243, 220], BUTTER = [244, 184, 52], TOMATO = [214, 58, 38], LAMP = [255, 226, 176], WALL = [.60, .70, .50];
const FILM = {
  // Every sentence begins with this word, and it never moves. If the name begins and ends with its letters (When, Whereupon) it opens into the name; if not, it goes out and the name comes on.
  word: "When",
  name: "Whereupon",
  logo: "", // a file in `assets`: it lights up on the dark wall at the end in the place of the name, so take a light or a coloured one
  tagline: "Say when.", // what it does, or the joke that sums it up
  // Both may stay empty. A small line above the sentences, and one under the first when it has run. If one can't tell from the sentences alone who is being told and what the product is,
  // write them, as "You, to your assistant:" and "Set up on NAME.": people who don't know the product need its name long before the end.
  to: "",
  did: "",
  // [yellow] says when, {red} says what. Two lines each, one button of each kind in every rule, spoken language; the shorter, the larger. `ran` is the time it happened, on the page that lists them.
  rules: [
    // Early morning, dark. The red button is dragged through six steps, `from`, ending at what the sentence says: a time, a number, an amount. Then something starts up out of sight and glows.
    { lines: ["When it’s [below 4°],", "start the oven at {4:10}."], from: ["5:00", "4:50", "4:40", "4:30", "4:20", "4:10"], ran: "4:10" },
    // Midday. The yellow word is changed from `was` to `now` with one press, about as long as each other; the sentence has to be right with both. Then the red one is pressed and the sign turns round.
    { lines: ["When the last [bun] goes,", "{turn the sign}."], was: "loaf", now: "bun", ran: "11:32" },
    // Afternoon. The red one is pressed and a message goes out; three seconds later somebody answers.
    { lines: ["When [Edith] isn’t in,", "{ask after her}."], ran: "15:20" },
    // Evening, only on the page: the red one is pressed there and the light goes out, line by line. So it has to be what ends this user's day.
    { lines: ["When we [lock up],", "{lights out}."], before: "tonight", ran: "21:00" },
  ],
  // What the second rule changes, before and after: [large, small]. It is any two-sided thing with words: a shop sign, a status board, a label on a parcel.
  sign: { front: ["Open", "come in, it’s warm"], back: ["All gone", "back at six"] },
  // Written by the product for its user, and the answer. The answer is a person's, and pays the sentence back.
  message: { sent: "Hello Edith, it’s the bakery. All well?", back: "New hip! Could you send two?" },
  // How the day ends. null: the last rule puts out every light. If the point is that the work goes on without them, { title: "Closed. NAME keeps going.", ran: "still on" }: the page goes dark, the rules go on shining.
  stays: null,
  // If the name doesn't open out of the word, let the word finish one last sentence instead, before the name comes: "you close the chat, it still runs." Otherwise it just goes out, and leads nowhere.
  ends: "",
  page: { title: "Tilda’s Bakery", day: "Tuesday" }, // whose rules these are
};
