// ---------------------------------------------------------------- everything you change for your own product: all words, names, numbers and colours (152 beats a minute)
export const NAME = "Readily", LINE = "Checkout in one turn.";
export const LOGO = "";                                                 // a file in `assets` that goes in the place of NAME, on WALL
export const WALL = "#f5b32c", INK = "#2b1a12", BRAND = "#e2412e";      // WALL: the colour behind everything, INK must be readable on it. BRAND: socks, crank, stripes
export const PRIZE = "socks";                                            // what hangs on the string: these socks, or any one or two words, then it is a parcel with those words on it
export const WANT = ["Socks,", "please."], SURE = ["Sure! Just a", "few steps."];
// what the machine asks for. The first six get four beats each, the next eight one beat, the rest is on its small signs. The animal is always the same:
// a hen types, a pigeon brings a letter, a woodpecker knocks, a bear eats cookies, an owl looks at a traffic light, a donkey says no
export const STEPS = [
  ["Make an", "account."], ["Confirm", "your email."], ["Pick a", "password."], ["Accept all", "cookies."], ["Find the", "traffic lights."], ["Get our", "newsletter?"],
  ["Username."], ["Taken."], ["Postcode."], ["No spaces."], ["Birthday."], ["Mother’s", "birthday."], ["Enable", "location?"], ["Rate us!"],
  ["Card number"], ["Old card number"], ["Are you sure?"], ["Really sure?"], ["Phone number"], ["Why no phone?"], ["Title"], ["Other title"], ["Get the app"], ["Update the app"], ["Enter the code"], ["New code sent"],
  ["Same address?"], ["Same planet?"], ["Shoe size"], ["Left foot too"], ["Gift wrap?"], ["Gift?"], ["Turn on alerts"], ["Tell a friend"], ["Name a friend"], ["Robot?"], ["Prove it"], ["Read the terms"], ["Scroll down"], ["All the way"],
];
export const AGAIN = [null, null, ["Not that", "one."], null, null, ["Are you", "sure?"]];   // what it says two beats later
export const ODD = ["Nobody knows", "what this", "one does."], ALL = ["40 steps.", "2 socks."];
export const EXPIRED = ["Your session", "has expired."];
export const WHATIF = ["What if it", "was one?"], GOT = ["Socks."], KEPT = ["We kept", "the duck."];
