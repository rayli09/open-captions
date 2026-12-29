// The story, cut into the sixteen squares of the maze, in the order they are walked. A "/" starts a new line.
// Every word is taken from the talk in order. Words in [brackets] are in flower.
const SQUARES = [
  "He said, / We’ll just go / [in here]",
  "so that you / can say you’ve / been, but it’s / very [simple.]",
  "It’s [absurd] / to call it / a maze.",
  "You keep on / taking the first / turning to / the [right.]",
  "We’ll just / walk round / for [ten / minutes]",
  "and then go / and get some / [lunch.]",
  "They met some / people soon / after they / got inside",
  "who said they / had been there / for [three quarters / of an hour]",
  "and had had / about [enough] / of it.",
  "Harris kept on / turning to / the [right,]",
  "but it seemed / a long way, / and his cousin / said",
  "he supposed / it was a / very [big] / maze.",
  "But he held on / until, at last, / they passed the / half of a / [penny bun]",
  "on the ground / that Harris’s / cousin swore / he had noticed / there [seven / minutes] ago.",
  "After that, / they simply / couldn’t get / [anywhere] else.",
  "Whatever way / they turned / brought them / back to the / [middle.]",
];
// Outside the hedge, when the whole maze is seen: [above or below, words].
const OUTSIDE = [
  ["above", "The man told them / to [stop] where they were"], ["below", "and he would / [come to them.]"],
  ["above", "He was a / [young] keeper,"], ["below", "as [luck] / would have it,"],
  ["above", "and when he got in / he couldn’t [find] them"], ["below", "and he wandered about / trying to get to them,"],
  ["above", "and then he got"], ["below", "[lost.]"],
];
