// Everything one changes for another product: the words, who stands for what, and the beats at which they come.
const GROUND = "#eaeaea", DISC = "#e3b23c", TEXT = "#0b0b0d", RED = "#d9384a";
const OPEN = ["Your alerts are boring.", "Now it’s a goose."];
const PLAIN = ["CRITICAL", "Threshold exceeded", "svc-7f3a · p95 > 400"];
const COUNT = [21, "ways to break"]; // as many as there are animals
const ALONE = [[12, "elephant", "Memory leak"], [15, "sloth", "Slow query"], [18, "dog", "Infinite loop"], [20, "turtles", "Stack overflow"], [22, "goats", "Deadlock"], [24, "ostrich", "404 not found"], [26, "spider", "Off by one"]];
const GROUPS = [ // [beat, [animal, words, how it is], ...]; each comes a beat after the last
  [28, ["hares", "Race condition"], ["cat", "Timeout"], ["chameleon", "Null pointer"]],
  [32, ["hamster", "CPU at 100%"], ["octopus", "Merge conflict"], ["crab", "Panic"]],
  [36, ["parrots", "Duplicate event"], ["goldfish", "Cache miss"], ["hedgehog", "Access denied"]],
  [40, ["penguin", "Zombie process"], ["snake", "Python error"], ["beetle", "An actual bug"]],
  [44, ["duck", "On your machine", { cool: true }], ["duck", "In production", { wet: true }]],
  [48, ["goose", "Warning", { size: .55 }], ["goose", "Critical", { size: 1.55, open: 1 }]],
];
const ALL = ["You see it,", "you know what broke."];
const INBOX = { title: "Tonight", rows: [["goose", "Checkout is down", "checkout-api", "now"], ["elephant", "Memory leak", "cart-worker", "2 min"], ["sloth", "Slow query", "orders-db", "9 min"], ["ostrich", "404 on /pricing", "website", "14 min"], ["cat", "Timeout", "mailer", "31 min"]],
  open: 1, left: "open", name: "Memory leak", where: "cart-worker", facts: [["Grows by", "38 MB an hour"], ["Since", "Tuesday’s deploy"], ["Look at", "carts.ts, line 118"]], why: "Every cart is kept, and none is let go." };
const MANY = ["2,316 alerts.", "One goose.", "× 2,316"], LOUD = ["It honks", "until it’s fixed."];
const NAME = "Wildly", TAGLINE = "Alerts you can tell apart.";
const LOGO = ""; // a file in `assets` that goes in the place of NAME
const CALL = "HONK";
