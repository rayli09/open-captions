const LOOK = { ground: "#8f877c", kerb: "#a89c8a", houses: ["#e6dccb", "#d8cbb6", "#efe7d9"], park: "#93a86b", tree: "#6f8c4e", water: "#4f86a0", deck: "#4a4a52", stilt: "#cdbfa9", platform: "#efe7d9", haze: "#ddd3c0" };
const LINES = [ // [colour, letter, height, points on the map, [name, x, z] of its stops]
  ["#ee4e34", "C", 1.7, [[190, 128], [130, 84], [88, 58], [58, 34], [30, 12], [4, 2], [-30, -8], [-64, -22], [-110, -30], [-190, -44]], [["Gateway", 88, 58], ["Cart", 30, 12], ["Payments", -30, -8], ["Receipts", -64, -22]]],
  ["#2f6fe0", "S", 3.1, [[-24, 190], [-14, 110], [-10, 62], [-4, 24], [-10, -30], [-16, -80], [-26, -190]], [["Search", -10, 62], ["Ranking", -10, -30]]],
  ["#1f9d62", "L", 4.5, [[190, -66], [110, -40], [60, -26], [14, -20], [-22, -26], [-66, 4], [-120, 24], [-190, 40]], [["Login", 60, -26], ["Sessions", -66, 4]]],
  ["#f2b01e", "J", 5.9, [[120, 190], [84, 116], [56, 66], [34, 34], [8, 12], [-22, 6], [-44, -34], [-54, -84], [-70, -190]], [["Jobs", 56, 66], ["Stock", 8, 12], ["Mailer", -54, -84]]],
  ["#8a4fd0", "P", 4.5, [[-190, 104], [-110, 72], [-58, 42], [-26, 26], [6, 32], [46, 44], [104, 26], [190, 10]], [["Profiles", -58, 42], ["Photos", 104, 26]]],
];
const BEAT = 60 / 105; // every change is on a beat of the music
const SAY = [ // [from beat, to beat, words]
  [.5, 5.5, "This is one checkout."], [5.5, 10, "Every stop is a service."], [10, 14, "So why did it stop?"],
  [14.5, 18, "This is your whole app, live."], [19, 22.4, "Here is the queue."], [22.4, 26, "Payments is stuck."],
  [26.6, 30, "One lock holds them all."], [30, 34, "Undo it, and off they go."],
];
const TRIP = { name: "POST /checkout", stops: ["Gateway", "Cart", "Payments", "Receipts"], moving: "Moving", waiting: "Waiting for Payments" };
const FAULT = { name: "Payments", what: "Waiting for a lock", facts: [["Held by", "invoice-export"], ["Since", "the 14:02 deploy"], ["Behind it", "38 requests"]], button: "Roll back", done: "Rolled back" };
const NAME = "Underway", TAGLINE = "Watch your software run.";
