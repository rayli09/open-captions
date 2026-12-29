// ---------------------------------------------------------------- everything you change for your own product: all words and colours
export const NAME = "Wholly", LINE = "Ask. It has read everything.";
export const LOGO = "";                                                 // a file in `assets` that goes in the place of NAME, on TABLE
// eight documents go into the shredder. what is said while the first three do, and then one line for the other five
export const SAID = ["The answer is in the contract.", "Or in the handbook.", "Or in a chat from March.", "Or on Kevin's napkin."];
export const HEAP = "Nobody has read all of it.";
// [what somebody asks, the answer, the rest of the answer, where it was found]
export const ASK = [
  ["Can we send the chairs back?", "Yes.", "Until Friday.", "Contract, page 31. Chat, March 4."],
  ["Who has the key to the roof?", "Dana.", "Since 2019.", "Handbook, page 8. Napkin."],
  ["What did we promise Norway?", "Blue ones.", "Forty of them.", "Slide 47. Email 212."],
];
export const MORE = [["Is it vegan?", "No."], ["Which room?", "4B."], ["Who said so?", "You did."]];
export const CAT = "This was in there, too.";
export const LAST = [14, 1];                                           // the one strip of the cat that stays behind: 20 across, 7 down
export const BACK = "Everything is back where it was.";
// the documents. kind, title, and what it says. The words in *stars* get a yellow marker
export const PAPERS = [
  ["contract", "Purchase Agreement", ["The Buyer shall receive forty (40) chairs, hereinafter “the Chairs”, in a condition fit for sitting.", "The Buyer *may return the Chairs* within ninety days, provided that nobody has eaten on them.", "The Seller is not liable for chairs that are bought by mistake, in the dark, or after lunch.", "Any dispute shall be settled standing up."]],
  ["handbook", "Employee Handbook", ["8. Keys and doors", "The key to the roof is kept by *Dana*. Please don’t ask Dana why.", "The door on the third floor opens towards you. It always has.", "9. The coffee machine", "It is not broken. It is resting."]],
  ["chat", "#chairs", [["Ines", "are the chairs supposed to do that"], ["Hugo", "do what"], ["Marta", "*friday* is the last day to return them"], ["Hugo", "which friday"], ["Ines", "anyway, they fold"]]],
  ["napkin", "Kevin", ["roof key → Dana!!", "40 × blue", "buy milk"]],
  ["slide", "47", ["Norway", "*Forty blue ones*", "Promised by: Sales", "Known by: Sales"]],
  ["sheet", "chairs_final_v7_FINAL.xlsx", [["Item", "Qty", "Price"], ["Chair, blue", "40", "79.00"], ["Chair, other blue", "0", "79.00"], ["Milk", "1", "1.20"], ["Room *4B*", "1", "0.00"], ["???", "12", "12.00"], ["Total", "", "3,305.20"]]],
  ["email", "RE: RE: RE: FW: RE: Norway", ["Hi all,", "As per my last email, please see my last email.", "*Norway wants blue.* I have told everybody. I am telling everybody again.", "Best (not really),", "Marta"]],
  ["receipt", "CANTEEN", [["Soup of the day", "4.50"], ["Soup of yesterday", "2.00"], ["Bread", "0.80"], ["*Contains: fish*", ""], ["Total", "7.30"]]],
];
export const TABLE = "#e4a32f", INK = "#1d1812", PAPER = "#f6efdf", MARK = "#ffd94a", MACHINE = "#23201c", LIGHT = "#ff4b2b";   // the table and the wall, the words, the answers, the marker, the shredder and its lamp
