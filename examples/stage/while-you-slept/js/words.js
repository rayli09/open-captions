// Everything one changes for another product: the words, the times on the clock, the colours of the light.
const LOGO = ""; // a file in `assets` that stands in the place of the name at the end, on the evening colours of `sky`
const TALL = innerHeight > innerWidth, pick = (wide, tall) => (TALL ? tall : wide), SW = pick(1920, 1080), SH = pick(1080, 1920); // on a tall page the mail stands over and under the clock
const WORD = "OVERNIGHT"; // written in light on the wall
const CLOCK = Array.from({ length: 25 }, (_, i) => `${String((18 + Math.floor(i / 2)) % 24).padStart(2, "0")}:${i % 2 ? "30" : "00"}`); // rolls by, first to last
const MAIL = [ // [beat, side, what a customer asks, what the product did]
  [.5, -1, "Where is my order?", "Answered in 40 seconds"], [1.5, 1, "Can I pay by invoice?", "Answered in 25 seconds"], [2.5, -1, "It won’t let me log in", "Fixed at 21:14"],
  [3.5, 1, "¿Tienen factura?", "Answered in Spanish"], [4.5, -1, "I ordered two by mistake", "Refunded one at 01:32"], [5.5, 1, "How do I add my team?", "Answered with a video"],
];
const LINES = ["While you slept,", "1,204 customers wrote to you.", "1,201 are answered."];
const LEFT = ["Good morning.", "3 are left for you."], OPEN = ["A contract to sign", "A journalist, on deadline", "Your mum"];
const NAME = "Overnight", TAGLINE = "Answers your customers while you sleep.";
const LOOK = {
  road: (i) => i < 5 ? ["#ffd9a0", "#fff1d6", "#ffc46b"][i % 3] : i > 5 ? ["#ff3b30", "#ff6a4d", "#ff2747"][i % 3] : "#8a5cff", // headlights towards us, tail lights away
  left: [255, 176, 72], right: [255, 48, 74], strong: "#ffb648", fog: "#3a1f8f", card: "rgba(22,14,52,.86)",
  sky: ["#1c1247", "#6a2c78", "#e8636a", "#ffb56b"], // the morning, from the top down
};
