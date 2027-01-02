# Finished pages

Pages, each a folder and made for one clip. They are here to be read, not picked
from: a new video deserves its own idea, which may borrow from several of these
or from none. `oc examples WORDS` searches them, and the tricks below too.

| In a folder | |
|---|---|
| `index.html` | notes, styles and what is on the page; its scripts at the end |
| `js/film.js` | the film: its words, times, drawing and movement |
| `js/shaders.js` | the light and the stuff things are made of, where a graphics card draws them |
| `js/sound.js` | music and effects, all that `stage.score` needs |
| `assets/` | what was not made here: `fonts`, `pictures`, `sounds`, `models`; `credits.json` says who made it and under what licence |
| `cut.json` | the pieces of footage, for `oc cut` |

The scripts are plain ones and see each other's names. The comment at the top of each
`index.html` says when the idea fits, what to change first, and which layers and fonts it
needs. It opens with a line of labels, which `oc examples` lists and explains; a new page
needs one, and a line in this table. A new or changed page also needs a film without flashes:
render it as a whole, then `cargo run --release -p open-captions-cli --example flashes -- NAME film.mp4`
notes how many there are, and refuses more than three in a second. Fonts and pictures lie in `assets`. Pictures modelled in Blender or
Bloodshot are labelled so, and the notes say how to make such a film for other things without that tool: where videos are ordered there is
no graphics card. Times and places belong to the clip it was made for.
The label "winner" marks a page remade after a video that did well in public. Its line "After:"
names that video, how many saw it by when, and why we think they stayed. Only the idea is taken,
never a name, a picture, music or a layout.
The footage is not in this repository; a page that "needs no footage" can be made from its
comment alone.

| Page | Idea |
|---|---|
| [goes-above-the-bucket](goes-above-the-bucket) | Asked to fix the sink, the landlord sends a launch film for a bucket; for anything a product makes that one can send |
| [argued-by-text](argued-by-text) | A petty argument by text, sung over a black screen; for an app that makes songs, and only with a real song |
| [quiet-pages](quiet-pages) | Still magazine pages; crops of the shot act out the verbs |
| [footnotes](footnotes) | A podcast clip: calm captions, and a gold number that leads to a note beside him, a source, a name or a chart; wide or upright |
| [visual-evidence](visual-evidence) | A sentence is stopped and checked against its own picture: the words found on the wall, laid beside the sound, measured, and the hidden wall put together from 24 moments |
| [hero-behind](hero-behind) | One huge word rises behind the person |
| [signs-in-the-room](signs-in-the-room) | Words are neon and lit glass that belong to the place |
| [marker-notes](marker-notes) | Someone draws on the picture while he talks |
| [knock-knock](knock-knock) | A man who quit by accident hides in a cupboard, and every word he says shoves in and takes room from him, until somebody knocks; upright |
| [hes-got-an-earring](hes-got-an-earring) | Two bears take a car apart at night while a calm night desk takes the call: a box says PERSON 71%, and the damage report fills itself in, jewellery included; upright |
| [skip-skip-skip](skip-skip-skip) | A street interview with animals about ads: words chewed by an elk, dragged by a tortoise, bellowed by a seal, and a skip button that gets eaten; upright |
| [invoice-on-foot](invoice-on-foot) | A tortoise is Invoice 114 on day 41, and two commentators call it like a cup final: the rent drives past, accounts check, and two hands carry it over the line; upright |
| [is-that-italian](is-that-italian) | A mother’s voicemail about one post in five places, scribbled along in ballpoint on a legal pad: she concludes that the software is a woman and invites her for lamb; upright |
| [still-cropping](still-cropping) | A real screen called like a speedrun, with a clock, splits, a chat and shouting in pixels: five networks in ten seconds, while Dave is still cropping; upright |
| [the-one-im-wearing](the-one-im-wearing) | A bride has sold the dress she wears: paint on the car's roof and window, felt pen on the dress, and she is in front of all of it; upright |
| [open-to-sit](open-to-sit) | An armchair has to go on LinkedIn, told in cut paper with a new sheet at every thought, until the real garden is there; upright |
| [t-minus-cereal](t-minus-cereal) | A post from five phones, shown as a space launch: letters that lift off on fire, a phone that falls, splashdown in the cereal; upright |
| [not-kevin](not-kevin) | A man lost his cat and gets every other one: each line is a missing-cat poster with a hole that an animal looks through; upright |
| [never-in-your-drafts](never-in-your-drafts) | A man quit his job by accident: small calm words, and where the story turns a staircase of them out of a blur, the last one large and gold |
| [rockies-at-dawn](rockies-at-dawn) | A speaker says "the majestic Rockies" and the word rises behind him as mountains; the sun of his next sentence comes up on it |
| [five-hundred-thousand-for-a-plant](five-hundred-thousand-for-a-plant) | A man is angry about a price: it jumps up on a giant cash register, a receipt prints what he says, and the "plant" is a potted one that wilts |
| [under-more-pressure](under-more-pressure) | A man names his worries and each is blown up as a rubber balloon beside his head, until he says "reduce" and the letters whizz off |
| [may-stop-on-you](may-stop-on-you) | What two postal workers say rides past on parcels on a conveyor belt, and at the word STOP it stops |
| [a-mosquito-writes-it](a-mosquito-writes-it) | A mosquito writes in the air what a sleepless man says about it, and lands on his nose |
| [the-cord-says-it](the-cord-says-it) | The coiled cord of a red telephone writes the words that matter and is pulled straight when a thought is over |
| [corrected-in-red](corrected-in-red) | A quote is typed on a sheet beside the man who says it, and a red pencil underlines it, answers it and crosses it out |
| [edited-while-you-watch](edited-while-you-watch) | A mouse pointer edits the captions while a man speaks: types, stretches, drags, and at "history" the list of all it did opens |
| [fair-play-on-the-scales](fair-play-on-the-scales) | A cut-paper poster: the words of an argument are weighed on a pair of scales, and JUSTICE is too light to stay |
| [needs-no-introduction](needs-no-introduction) | A host's speech is printed on his own suit; then the curtain opens on a name in lamps, and the man it belongs to does not blink |
| [which-way-from-here](which-way-from-here) | A podcast clip without a picture: two voices are a scene in an old pixel game, with a box that types, menus, a quest and a step counter that all take the talk at its word |
| [a-maze-of-words](a-maze-of-words) | A story about a maze is the maze: every word is a hedge that grows as it is said, people walk along under it, and at the end the whole story is seen from above |
| [a-handbag](a-handbag) | Two voices as a shadow play: puppets of black card behind a lit sheet, and the words are holes in the same card |
| [i-like-work](i-like-work) | Old office films printed in two inks take every phrase literally, and the phrase is punched on a label maker and stuck on what it is about |
| [the-spring-open](the-spring-open) | A golf club's scoreboard counts how often a man says one word, and how many of his friends still listen |
| [a-bad-day-at-sea](a-bad-day-at-sea) | A man tells how he got seasick: he gets the wheel his fists are holding, the words float on the waves, and he goes green |
| [can-it-actually-post-it](can-it-actually-post-it) | A woman says what an app does: each thing she names is set as a small poster at her chest, and the rest runs in a white box |
| [hand-in-ice](hand-in-ice) | A woman posts a launch with one hand in ice: blocks of very wide capitals slide in from both sides, over a clock that counts her seconds |
| [that-was-hrs](that-was-hrs) | A founder talks to the camera and what she names is drawn beside her as a cast: a wiki page with a face, robots that believe it |
| [paper-collage](paper-collage) | People and words cut from paper act out the story |
| [loud-tiles](loud-tiles) | Words shove each other, and the footage, around the frame |
| [racing-clock](racing-clock) | A clock as big as the room races down, and its hour lights the room |
| [two-person-chat](two-person-chat) | Each speaker's words fill a bubble on their own side |
| [worn-words](worn-words) | The sentence is printed on people's clothes, and one print's ink runs into the next |
| [set-in-type](set-in-type) | Up close a line of type, from afar the face of the man saying it |
| [marked-transcript](marked-transcript) | A macro lens over the typed page while a highlighter follows the voice |
| [sliced-titles](sliced-titles) | People and words on five paper strips; the slices of a word meet when it is said |
| [voice-weight](voice-weight) | Loudness and pitch set each letter's weight, height and place; upright video |
| [out-of-the-sea](out-of-the-sea) | Letters rise behind the horizon and light the water; the clip is one still photo |
| [one-horizon](one-horizon) | One curve holds still while the world changes at every cut, from a cell to a planet, with something small alive in most; the page makes its own sound; needs no footage |
| [kaleidoscope](kaleidoscope) | Words unfold between mirrors over fruit, a leaf and a feather, until the pattern is a butterfly; needs no footage |
| [its-the-gym](its-the-gym) | The same tube over popcorn, coffee, flowers and vitamins, for an app that finds forgotten payments; the lovely pattern opens into a dumbbell in a spider's web |
| [log-of-a-film](log-of-a-film) | A drawn film that holds itself is unrolled into tiles, tilted and rolled up into a spiral, as a lesson in maths; needs no footage |
| [every-circle](every-circle) | Sixteen round things, photographed, swap round one black pupil that never moves; needs no footage |
| [one-dot](one-dot) | One dot is the caret, the guesses for the next word, a crowd and the dot of every "i" and "?"; the page makes its own sound; needs no footage |
| [the-next-word](the-next-word) | Film titles scratched by hand over close-ups of paper, blade, pins, pencil and rule, photographs that a drawn lens moves over; the last word of the title is a scrap of paper; the page makes its own sound; needs no footage |
| [fade-by-hand](fade-by-hand) | A macro lens over an invented lighting desk: one fade is drawn, checked and sent, and then the sun comes up on exactly that curve; needs no footage |
| [two-inks](two-inks) | One line as seven Swiss posters in red and blue ink, each made out of the one before, every move ending on the beat; the page makes its own sound; needs no footage |
| [open-secret](open-secret) | A film title in cut paper: a keyhole turns out to be somebody and tells everyone; two words, no font; the page makes its own sound; needs no footage |
| [drawn-to-scale](drawn-to-scale) | An argument in things one can count: one machine becomes 2,000, two files are marked and joined, and the difference is run along a ruler; needs no footage |
| [downhill](downhill) | How a model learns, as one drawing that only grows: misses become squares, a column, a valley, a bowl, and it all folds up again; captions wear the colour of the error; needs no footage |
| [dead-straight](dead-straight) | A catalogue film for a machine that says no: an invented object seen square on, turned by quarters, pulled apart and put to work on one monday; the page makes its own voice; needs no footage |
| [second-draft](second-draft) | An event's identity on three screens, wide, tall and square: the same words at the same times, set as three different posters, and every line is corrected before your eyes; the page makes its own sound; needs no footage |
| [seconds-minutes-hours](seconds-minutes-hours) | A story told by one chart: dots leave the frame, the scale runs after them, and then the ruler itself bends from equal steps to equal doublings; the ground is painted in the units; numbers in one table at the top; the page makes its own sound; needs no footage |
| [plain-characters](plain-characters) | Everything is a character in a cell, 128 by 36: log lines become a sea at night, a lighthouse finds the one that matters, and a bell rings in the day; one function puts any drawing or footage into the grid; the page makes its own sound; needs no footage |
| [the-day-goes-down](the-day-goes-down) | A loop with no seam: a sentence without an end on stairs that only go down and come back to the top, with one ball, one day and one scale that falls for ever; the page makes its own sound; needs no footage |
| [cut-open](cut-open) | A machine sawn open: from the Enter key through cable, glass, hall and cupboard into the chip and back with the first word, as one drawing to one scale, seventy metres to a millimetre; every part is sawn open in front of you, a red thread carries the question and the edge of the sheet is a ruler; colour only where the camera rests; the page makes its own sound; needs no footage |
| [cursors-at-work](cursors-at-work) | Named cursors type, carry in and swap the words on a whiteboard, and draw the whole plan |
| [one-valley](one-valley) | A map you fly into: from the countries that make chips to the one town whose quartz they need, on paper with real mountains under a low lamp; needs free map data, listed in its comment |
| [to-do](to-do) | A trailer whose title cards are a to-do list: a felt pen crosses out the picture, the sound and the music, each gone when the pen lifts, and then ten seconds of silence; cut with its `cut.json`; the page makes its own sound |
| [words-gone-by](words-gone-by) | An upright cut for the phone, 77 s down to 35: the words are painted on a road that rolls under the picture, and a lit sign counts them as they go by; clear of the buttons phone apps lay on top; cut with its `cut.json`; the page makes its own sound |
| [where-they-cross](where-they-cross) | Two languages at once, neither under the other: English runs across, Chinese runs down, and they cross at the word both have, which each puts at another place in the sentence; the two lines are the bars of a window onto the picture; for Chinese, Japanese or Korean with any language written across; cut with its `cut.json` |
| [after-midnight](after-midnight) | A night of neon: pictures held and smeared like long exposures, coloured light on people and room, flat cards with letters too big for them, a small white subtitle |
| [now-here](now-here) | Real type, set backwards, prints WE ARE NOWHERE; one blank piece of metal is dropped in and it prints WE ARE NOW HERE, and that piece is the only one that leaves no mark; needs no footage; the page makes its own sound |
| [late-edition](late-edition) | A small newspaper loses the moon: five front pages are set in metal, printed, folded and piled up on a photographed table, the headline shrinks from edition to edition, and the truth is four lines at the foot of the last; the page makes its own sound; needs no footage |
| [lit-by-sound](lit-by-sound) | Captions for people who do not hear: a kitchen at night has no light but its sounds, and each lights the place in the photograph it comes from, for as long as it lasts and as bright as it is loud; when the fridge stops, it is black; needs no footage; the page makes its own sound |
| [said](said) | Ink falls into clear water, is the word SAID for two seconds and spreads until nobody can read it; you cannot take it back, and then the film runs backwards; needs no footage; the page makes its own sound |
| [spinning-a-yarn](spinning-a-yarn) | A conversation of which only the sound exists: whoever speaks, their yarn writes the words, bigger when loud, higher when the voice is, and whoever listens lays a picture of it underneath; a laugh is loops by both, a cut in the recording is a seam in the cloth; for podcasts and calls; cut with its `cut.json` |
| [five-more-minutes](five-more-minutes) | Question and answer: a child on a swing asks why, and every WHY is pasted on a sunny brick wall, a photograph, as a wood-type bill, over the last one; the answers are small and calm, sunlight inside the parent's shadow; at dusk the child is the one who is asked; needs no footage; the page makes its own sound |
| [one-thread](one-thread) | A lyric video: letters of thread wound round brass pins, each swinging for as long as its note is held; words, tune, spacing and camera from one table of syllables; the page plays the song; needs no footage |
| [moths-of-the-page](moths-of-the-page) | At night the punctuation gets up and flies out of the book to the lamp; a field guide shows each kind, with photographed wings and real fur on every letter; in the morning one comma sits down in the wrong place, and "no more soup!" becomes "no, more soup!"; the page makes its own sound; needs no footage |
| [home-is-delayed](home-is-delayed) | A whole life as one day on a split-flap departures board: school, the sea, the city, you; the remarks come back meaning something else, HOME is always delayed, and the last leaf left is a lit window; the page makes its own sound; needs no footage |
| [one-sheet](one-sheet) | One strip of paper says I WILL NOT FORGET YOU; folding parts of it away makes it say the whole story first, from YOU to I WILL FORGET YOU, and the last fold that opens is NOT; needs no footage; the page makes its own sound |
| [one-thing-leads](one-thing-leads) | A small board that says hi. falls against a larger one, and so on, each 1.7 times as large, up to marry me. and yes.; behind that a very small one is standing already; needs no footage; the page makes its own sound |
| [pop-up-book](pop-up-book) | A pop-up book called A FIELD GUIDE: a field, in it a house, around it a street, around that a city; then the leaves go back, and there is a field; needs no footage; the page makes its own sound |
| [candle-clock](candle-clock) | A table of contents that is the timeline: the whole talk is printed round a candle, which burns as fast as the talk goes; a nail falls into the dish at the head of every chapter, and when it is over it is morning; needs no footage; the page makes its own sound |
| [turn-it-over](turn-it-over) | Iron filings on a red card show what two magnets do: ME pushes YOU away; turned over, ME is WE, and YOU comes; needs no footage; the page makes its own sound |
| [still-on-the-board](still-on-the-board) | How old is the Earth? Five answers from 1650 to 1956 on one blackboard, each wiped away with a dry felt, each still there to read under the next; needs no footage; the page makes its own sound |
| [one-more-try](one-more-try) | A small game: every failed jump falls into the hole and becomes a row of floor with its reason written on it, until he can walk across, and then the camera shows what all the other ground is made of; needs no footage |
| [not-responding](not-responding) | A program hangs, someone drags its dead message about, and the copies it leaves become a landscape while the message turns into an art critic; needs no footage |
| [when-you-have-said-it](when-you-have-said-it) | One sentence of a long talk becomes a poster: the talk is printed between letters pulled as long as it is, the sheet is folded so that all of it goes into the fold, and what is left is taped to the wall; needs no footage; the page makes its own sound |
| [true-as-you-read](true-as-you-read) | Release notes that come true on the page they are written on: it opens as a bare web page of 1994, "New typeface" sets it in one, dark mode comes at sunset, undo goes back to the first frame, and "20 times faster" plays it all again; needs no footage; the page makes its own sound |
| [only-the-code-knew](only-the-code-knew) | Three lines of code read aloud, and one number followed through them: each word of the code lights up as it is said, 32 lamps under every line hold the bits it has just made, and a counter says what the code takes them for; a 4 goes in, for one line it is a senseless billion, and it comes out as very nearly a half; needs no footage |
| [she-would-know](she-would-know) | A conversation with an assistant as a play for two chairs and a lamp: what the person says is a shadow on the lit table, and when the lamp answers the table goes dark and its words are the only light; asked to write to a sister it only asks back, then holds the light while a hand writes; for any talk between two unequal voices; needs no footage; the page makes its own sound |
| [leaving-out-leaving](leaving-out-leaving) | Every um, restart and slip kept: a sentence is written along its own tape, an editor cuts the slips out and plays what was meant, and then the pieces from the bench are joined and played as well; needs no footage; the page makes its own sound |
| [since-this-morning](since-this-morning) | A page of comics that is one house in twelve panels: an old man looks for his glasses from morning till night, everybody can see where they are, and a cat walks back through the gutters to the first panel; needs no footage; the page makes its own sound |
| [one-cat](one-cat) | A wall of statements about a missing cat, whom every house calls by another name; the red thread between them is read one pin at a time, until the lamps go down and it has drawn him; then somebody pulls it out; the page makes its own sound; needs no footage |
| [effortless](effortless) | EFFORTLESS is embroidered in gold; the back shows the tangle that made it; then LESS is unpicked, and the holes stay; needs no footage; the page makes its own sound |
| [worse-and-better](worse-and-better) | A very polite no is copied, larger each time, until nothing but no is left, huge and broken, on every colour of paper; needs no footage; the page makes its own sound |
| [are-you-up](are-you-up) | A voice message at a quarter past two: every version that is deleted slides off the phone and lies on the bed as light, still to be read; what is sent is "You up?"; needs no footage; the page makes its own sound |
| [same-five-stars](same-five-stars) | A planetarium show: five real stars are an M at six in the evening and a W at six in the morning, and then the lights go up and the sky was a ceiling; needs no footage |
| [late-for-lunch](late-for-lunch) | A nature film in one drop of rain: a water bear is after her lunch, the sea dries up, nine years go by, and it rains; needs no footage |
| [only-the-cards](only-the-cards) | A silent shadow film shown twice: the pictures are the same, but strips are pasted over the title cards, and the romance is a robbery; needs no footage |
| [one-breath](one-breath) | Three times "it's fine." with one brush, one breath to each: lightly, then so hard that it spits, then until nothing is left; and once, quietly, "it's not."; needs no footage; the page makes its own sound |
| [mind-the-gap](mind-the-gap) | A family as a metro map in enamel: lines are people, stations are what happened, the captions are the loudspeaker's, and the child's line turns out to be the stitch between two parted parents; the page makes its own sound; needs no footage |
| [the-rest-is-a-drawing](the-rest-is-a-drawing) | An app doing one job for somebody who needs a ladder, and only what one looks at is finished: the rest of its five screens is a pencil sketch, notes and arrows too, and colour, type and glass fill in stroke by stroke where the camera looks; for a product before there is a product; needs no footage; the page makes its own sound |
| [open-at-nine](open-at-nine) | The window of a clockmaker, where nineteen stopped clocks are each right twice a day, and the camera is there when they are; needs no footage |
| [blue-and-yellow](blue-and-yellow) | A launch film for a colour tool: on a screen, blue dragged over yellow is grey, #808080; the same two bars again in wet paint under a knife, and the last word of the sentence is another one; then a slider, a painting whose grass turns green, and a paint maker's chart in which grey is discontinued; the mixing is worked out as paint does it, and the page stops if its claim is not so; the page makes its own sound; needs no footage |
| [all-this-for-a-button](all-this-for-a-button) | A launch film for a design system that shows one button: as large as a car it is taken apart into its eleven layers, each with its true value, goes back to 160 by 48 on a white page, and somebody misses it by five pixels and it works, because of the layer nobody sees; needs no footage; the page makes its own sound |
| [in-the-tunnel](in-the-tunnel) | A train at dusk, a phone on the folding table writing what to say to somebody not seen for eleven years; the tunnel comes, the bars drop from four to none, the answer simply goes on, and when the signal is back it brings a person; needs no footage; the page makes its own sound |
| [the-goldfish-remembers](the-goldfish-remembers) | A launch film for a memory for assistants: a goldfish passes the same plaster castle and thinks "Oh, a castle.", three times; an assistant says the same hello three days running; then a switch goes over, the fish comes round again and knows the castle, and asks how your driving test was; bowl, water, light on the sill and fish are traced; needs no footage; the page makes its own sound |
| [read-the-small-print](read-the-small-print) | A launch film for insurance that covers AI agents, on one engraved certificate that asks to be read: its wavy lines are text, the hairline under one of them is text, and in the full stop of that, where the catch would be, it says "If it goes wrong, we pay."; one zoom of 80,000 times, all the way back, and a stamp; needs no footage; the page makes its own sound |
| [further-back](further-back) | A launch film for version history: one shopping list and one slider, which ends at 3 March until the hand leans on it; behind that lies the same list on a screen of 1998, typed, in pencil on an envelope, with a quill, in wax, and at last pressed into wet clay, while the line at the side goes on saying dryly who changed what; restoring it changes one word; the page makes its own sound; needs no footage |
| [warned-the-cat](warned-the-cat) | A launch film for an app that handles moving house: one vinyl toy jumps and lands as the next job, a van, forty boxes, a key, a plug, the cat, a house, each on its own colour with one short line, and then stands ten times in the app, ticked; needs no footage; the page makes its own sound |
| [told-the-duck](told-the-duck) | A launch film for software that gets a team's launch done, from "We launch on Friday.": one vinyl toy jumps and lands as the next job, a bug, a bank card, a letter, a padlock, a rubber duck, a rocket, each on its own colour with one short line, then stands ten times in the app, where one is opened and shows the line of code it changed; needs no footage; the page makes its own sound |
| [together-youre-close](together-youre-close) | A launch film for an app that averages a team's guesses: 412 people's bad circles draw together into a perfect one, then 306 bicycles, the sweets in a jar, a launch date in the app and the name, each on a sheet of coloured paper; needs no footage; the page makes its own sound |
| [count-the-croissants](count-the-croissants) | A launch film for an app that finds leaked passwords: you count croissants through a drawn office and miss the password in every room; it goes back for all seven, one click makes them dots, and the moon is the last croissant; needs no footage; the page makes its own sound |
| [five-legs](five-legs) | A launch film for an app that builds what you draw: a chair, a lamp and a dog are drawn badly with a felt pen, measured on a plan and come out real, mistakes and all, then an app with a crooked button; the camera goes through each thing onto the next sheet; needs no footage; the page makes its own sound |
| [the-undo-key](the-undo-key) | A launch film for undo that works on what an AI agent did: the red undo key hops off a keyboard and un-drops an ice cream, un-breaks a mug, stands 254 dominoes up again and brings back 4,812 deleted customers; one light and one table for the things and the app; needs no footage; the page makes its own sound |
| [quick-one](quick-one) | A launch film for an agent that does busywork: a Friday of "Quick one!", decks called FINAL_v2 and #REF!, cut on the beat between filmed screens and filmed rooms; then silence, one typed sentence whose first word turns out to be a name, one key, and an evening at the sea; the filmed shots are made with AI and come with it; the page makes its own sound |
| [decide-once](decide-once) | A launch film for software that ends meetings, as an animal cartoon of 1934: a walrus talks for ten weeks, the coffee grows roots, a tortoise grows a beard, all in scratched grey with a tinny band; an otter presses a button, colour spreads from his finger, a card says "Next meeting: none!", and they run out into the park; the page brings its own drawings, voice and band |
| [somebody-paying](somebody-paying) | A fast launch film for software that finds card fraud, all in one fine dust, black on white and white on black: a cloud in which every speck is somebody paying, threads that all say "it's me", everything sucked into one dot, the liar; the picture turns over, the dot goes off, a thief between a sock and a banana, one press holds 61 cards, and the dust becomes the name; ten cuts in 18 seconds, on the beats of a track at 144; needs no footage; the page makes its own sound |
| [some-terms-apply](some-terms-apply) | A 24 second launch film for a tool with one small idea, here an app that reads the fine print: one asterisk fills the screen, finds what three promises really mean ("Free forever", until the 14th), and falls as snow on "Don't get snowed in."; needs no footage; a tuba plays, and the page makes its own noises |
| [room-temperature](room-temperature) | A fast launch film for software whose news is numbers, told in butter: a stick of butter in a fridge says it used to get stuck, a knife takes a slice off it ("Rude."), and then 35 shots in 49 seconds on the beats of a country fiddle tune, 180 times quicker, 41,000 jobs, 100 crashes and 0 by hand, forty lines of code down to three, and a name that melts; needs no footage; the page makes its own voice and noises |
| [exactly-one-user](exactly-one-user) | A fast launch film for an app that builds small apps: one window keeps its place on a pink desk while the app in it changes 60 times in 7.4 seconds, first every third of a second and at last every tenth, 61 small apps with their own drawings, colours and letters, each for one person; needs no footage; the page plays its own cut of a finished tune |
| [it-starts-small](it-starts-small) | A launch film for software that finds errors early: one crack stays in its place through ice, glaze, an egg, a road, a leaf, lightning, cut fast on grainy film, "What if you saw it first?", until it reaches a declined card in a shop and straightens into that payment on the screen; one press, and every photograph is whole again; needs no footage; the page makes its own sound |
| [in-there-somewhere](in-there-somewhere) | A launch film for search: one lit window in a dark tower, then grid after grid in which one is different and always in the same place, "What if you just asked?", past a hand in the wrong drawers, until one document answers a typed question and the light stays on the right one everywhere; needs no footage; the page makes its own sound |
| [one-customer-two-stories](one-customer-two-stories) | A launch film for software that keeps two tools in step: the two halves of a disc are cut in turns and never fit, orange against wheel, until "agreed?", a pizza half as ordered and half as delivered, then two cards that differ in one line; one press, and every half falls in with the other; needs no footage; the page makes its own sound |
| [we-have-your-brand](we-have-your-brand) | A launch film for a brand kit, as a ransom note: letters that each come from somewhere else and will not keep still, eighteen looks for any letter; eleven fonts, nineteen blues and four logos as evidence, counted; "USE ONE.", and letter after letter gives up; through the hole of the O into the product, which is one page; under a tube screen that switches itself off; the page makes its own sound; needs no footage |
| [totality](totality) | A launch film for a dark mode, given out as an eclipse: a garden planner lies under a tree, today's list says that it gets dark in here at 14:06, all the spots of sun on the page turn into crescents, the hens on the plan walk home, and the round box of the task is ticked by the moon, which stays; the page makes its own sound; needs no footage |
| [fast-from-here](fast-from-here) | A launch film for a router for AI models: a block of cast concrete in a red court reads FAST, under "Engineering wants the AI model that is"; a quarter round it the same block reads CHEAP, under "Finance wants the AI model that is"; in the evening two lamps throw both words on the two walls at once, and in the morning Legal has seen it from above and asks what it is; real geometry, checked by the page; needs no footage; the page makes its own sound |
| [made-to-measure](made-to-measure) | A launch film for software cut for one team: off the peg it comes in two sizes, small business and enterprise, and Dora and Finn have four kayaks and a swan, so their tool is chalked, pinned, cut, basted, let out by two columns nobody else needs, ironed, and then used, still cloth; at the end the label in the collar gives the size as a name; the page makes its own sound; needs no footage |
| [the-fan-in-the-basement](the-fan-in-the-basement) | A launch film told as a small, very serious investigation: a fan has been running in a basement since 1974 and nobody knows what it cools; archive film, a switch marked DO NOT TURN OFF, bills, a board with red marker, then software that reads every meter; when the fan is switched off, the hum and the trembling of the whole film stop with it; rooms, paper and the view from above are all drawn; the page makes its own sound; needs no footage |
| [the-other-sock](the-other-sock) | A launch film for a tool that finds the people a customer list has twice: 812 knitted socks with names sewn on, seen from straight above, from one stitch up to the whole field; they sort themselves by colour, the paler, shrunken sock goes under the other because it is the same man, two that differ only in the heel are father and son and stay two, and the last of the 811 is a test; the page makes its own sound; needs no footage |
| [one-ring-each](one-ring-each) | A launch film for a shop whose records are pressed only when enough people want them: the record in the sleeve is blank, an order is one ring round its middle, and 300 orders are the record; then it turns for the first time, a needle comes down and there is music, where until then there were only clicks; 300 of it fill the picture and leave, the one that stays is the full stop, and from close up its rings have names; begins at full speed and carries one disc through every change; the page makes its own sound; needs no footage |
| [four-at-once](four-at-once) | A launch film for software that writes down who said what when everybody talks at once: a family dinner is printed on one sheet, each voice in its own ink, all in the same place, until nobody can follow a word; then only the light changes, in green, blue and red light one voice at a time is left, and the last lamp, a black light, shows a fourth that nobody had seen, "I can read now."; the page makes its own sound; needs no footage |
| [warm-at-the-back](warm-at-the-back) | A launch film for a server that heats: a black slab, one line of cold light and solemn numbers, then one walk round it with no cut while morning comes, and it stands in a greenhouse in the snow with twenty-three tomatoes at its warm back, four of them in beta; steamed panes with drops that run, light through leaves and fruit, plants that move in the air of the fans, all traced in one shader; the page makes its own sound; needs no footage |
| [ran-it-to-say-it](ran-it-to-say-it) | A launch film for a running app, tall: at night somebody runs, up a dead end and back, all the way round the old town, up a street he has just come down, and the app has a dry word for each; the camera rises without a cut from one wet street to three kilometres, and the run is handwriting, "sory"; the answer is "Two r's.", so he puts a mark under the line and runs the other one above it, and a second light comes to where he stands; distance, pace and clock are worked out from the line's length in metres; the whole town, its lamps and its river are made in the page, which also makes its own sound; needs no footage and a graphics card |
| [one-word-a-day](one-word-a-day) | A launch film, upright, for a weather app that says one word a day: one window over a harbour, photographs under drawn weather, on which the weather writes the word itself, "Umbrella." wiped into steam, "Scarf." grown in frost, "Soup." in drops, "Hat." thrown by the sun onto the blind; one day the window is open and light and leaves come in, and a year later the umbrella is still on the sill; needs no footage; the page makes its own sound |
| [snail-on-the-loading-bar](snail-on-the-loading-bar) | A launch film for a web host: a loading bar, and what one took for its end is a snail, whose trail the blue is; a nature film watches it ("Forthwith, a faster web host, presents: The average page. In its natural habitat."), from near, from below through the glass, and as a feeler touches 61 % and it hops to 62; a visitor's pointer gives up; the same page on the new host is there before the snail has turned its head; at 14:12, as promised, the snail arrives too; true speed, counted figures; needs no footage; the page makes its own sound |
| [for-people-who-count-whales](for-people-who-count-whales) | A launch film for free computing time for small research, one loop without a seam: under the name "Free computing" from the first frame; a humpback made of 60,000 points of light, each somebody's sighting, comes so close that her eye looks back and a point has a date, "14 March, 06:20. One tail, from the ferry."; back again it is "One whale.", until the camera looks from above and there is a small orange one beside her that had only been heard, "Two whales. Count again."; the calf is there in every frame, behind her mother where the film starts; square; the page makes its own sound; needs no footage |
| [nothing-is-on-fire](nothing-is-on-fire) | A launch film for server monitoring as a guided meditation: we lie on our back under a plaster rose with a smoke alarm in it, whose green light breathes; light off the water comes to rest and is 214 squares of sun, the servers, of which one has a moment; a passing car brings a thought and takes it away; then the green light misses a breath, and it is only the battery; needs no footage; the page makes its own sound |
| [two-shapes-forty-verbs](two-shapes-forty-verbs) | A launch film for a courier whose mark is a verb: a disc and a square, and a sentence whose end keeps changing, "Trundle is a courier", collects, carries, meets a dog, loses it, looks for it with the square's corners sticking out behind it, apologises; then the frame is the middle of a sheet on which forty verbs run at once, all come home to the mark, and the square "arrives. between 8 and 6"; a loop without a seam; the page makes its own sound; needs no footage |
| [call-my-people](call-my-people) | A launch film for assistants that arrange things with each other, in 3D: a tall blue one in a bowler hat and a round red one with a moustache hold a peace summit about a lunch date; Tuesday is Dentist, Wednesday is Yoga, pages of the calendar pile up under stamps, the band stops, one more page falls out, and they shake on it; the Habanera for bassoon and trumpet; two characters that act, to be posed by a few numbers; needs no footage |
| [keep-it-red](keep-it-red) | A launch film for an app that finds the reason: nobody knows why a button is green, a heap of shredded paper puts itself back together, strip by strip, into a mail, an invite, a fine, a goodbye card, and at last a napkin on which three scraps are missing; hundreds of paper strips with soft shadows, each landing on a note of the Flight of the Bumblebee; needs no footage |
| [ship-it-to-gary](ship-it-to-gary) | A launch film for an app that switches new features on for a few people first, told by the product's own parts, very large: a button nobody dares to press, a switch with Gary on it, a slider that lights up a crowd, a chart that falls, a German button that is too long for its phone, countries as cards in depth, a wall of tiles; flat colours, a cursor, 30 people made of a few shapes, all drawn in code; needs no footage |
| [not-counting-me](not-counting-me) | A launch film for an app that keeps one answer on your phone: "How many people are using my app right now?" 1, not counting me, so 0, until dawn; a phone and thick little tiles in 3D that land, turn over and fill a wall, from night to sunrise, drawn by a small WebGL renderer in the page; needs no footage |
| [it-was-better-before](it-was-better-before) | A launch film for a writing app that tells you when it was better: "We make chairs." is improved by Marketing, Brand, Legal, Growth and the CEO, cursors with names whose words keep their colour, and so is the chair, until notes cover it all; then one line, "It was better at 09:02", and everything flies off; four long sentences become one word each; all drawn in code; needs no footage |
| [gerd-has-a-fax](gerd-has-a-fax) | A launch film for an app that shows the people in your charts: four flat columns turn out to be towers, a crowd of small yellow people runs over them and falls off where the form asks for a fax number, and one of the 240 who got through is Gerd, who has a fax; then the gate falls and everybody jumps back up; drawn in WebGL without a library, with real shadows; needs no footage |
| [saturday-same-song](saturday-same-song) | A launch film for an app that answers everybody in a building: a small button grows into a window whose panes are flats, with a drummer, a broom on the ceiling, a bath that runs over, half a violin lesson and a dog that sings; one message, "Saturday, 8 pm. Same song, please.", and their noises are one tune, a roof lands on the window and it is the house; all drawn in code; needs no footage |
| [it-finds-lost-dogs](it-finds-lost-dogs) | A launch film for an app that listens to a pitch: a dark room full of eyes in front of flowing light, a founder who starts in 1987, and an attention bar that falls to 0% as one pair after another closes; "What does it do?" "It finds lost dogs.", and everybody is awake; all drawn in code; needs no footage |
| [slow-coffee](slow-coffee) | A launch film for an app that shows what goes on in an office: a building in 3D comes apart floor by floor, fills with small people and turns into a heat map; the Innovation Lab has 0 ideas, the queue at the slow coffee machine 214; machines fall in, night comes, the house glows, and then somebody repairs them; all drawn in code; needs no footage, but WebGL |
| [a-room-at-3](a-room-at-3) | A launch film for an app that takes one sentence instead of many forms: a mouse pointer with eyes wants a room at 3 and climbs a heap of windows, as in a jumping game ("It needs a number", "And a bird"), up into space, where "Room 4 is taken. By you."; then one sentence books it and the heap falls over; the Sailor's Hornpipe for a brass band; all drawn in code; needs no footage, but WebGL |
| [lets-elope](lets-elope) | A launch film for an app that keeps up while you change your mind: "Plan our wedding. Something small.", then "actually one more thing": 200 guests, a horse, "can the horse sing?" (it can now), a bigger castle, "hide my ex"; every message is a balloon on a string, until the whole wedding lifts off, and then "actually let's elope"; people, horse and castle all of glossy rubber; the wedding march for kazoos; all drawn in code; needs no footage, but WebGL |
| [fee-forever](fee-forever) | A launch film for an app that reads an email before it goes out: the letters stand on the page like houses, seen from above in the morning sun, and a crew in helmets repairs "Dear [First name]", "our costumers" and "fee forever" (an R comes at a run) before it goes to 40,000 people at 9:00; "Sent from my fridge" turns out to be true; the Funeral March of a Marionette on tiptoe; all drawn in code on a flat canvas; needs no footage and no graphics card |
| [a-chair-for-tom](a-chair-for-tom) | A launch film for an app that says how long a company's money lasts: a paper calendar shows March 14, and every "what if" turns its pages: "What if we hire Tom?" (ten days), "And get Tom a chair?" (it is a throne), a brass band (28 days), the ping-pong table (nobody wants it), until "What if we charge for it?" runs a century of pages down to the cardboard; the Toreador Song for that band; all drawn in code on a flat canvas; needs no footage and no graphics card |
| [everything-gets-a-cake](everything-gets-a-cake) | A launch film for an app that does something when something happens: a dark 3D canvas with glossy cards, glowing lines and two named cursors; you write "when a customer complains, say sorry", the agent makes it "send a cake"; everybody complains, above all Dave, who gets a salad; Für Elise as electronic music; all drawn in code; needs no footage, but WebGL |
| [cat-on-the-keyboard](cat-on-the-keyboard) | A launch film for an app that lets you use your laptop from anywhere: a phone and a laptop joined by one loose line; two orders work, then a cat sits down on the keyboard and writes "jjjjjj" to the whole team, who put it on a billboard; Chopsticks, played by the cat; all drawn in code; needs no footage |
| [who-approved-the-chair](who-approved-the-chair) | A launch film for an app that gets things approved, in 3D: two identical mint offices ask for the same chair; in one, three people tick a box and it drops in four seconds, then a sofa, a piano and fifteen chairs, a storey a bar, until the office is a tower; in the other the request goes from tray to tray, the plant grows, and on day 94 the chair comes on a crane and goes up again; the can-can on steel drums, and very slowly on a tuba; needs no footage |
| [it-fits-in-finnish](it-fits-in-finnish) | A launch film for software that translates software: one small dialog asks in fourteen languages whether to delete the photo of a dachshund, eastwards round the earth in one and the same minute; the box takes the room each language needs, the dog is as long as the sentence, and somebody always presses Keep; sun, moon and clocks are true; the page makes its own sound; needs no footage |
| [on-second-thought](on-second-thought) | A launch film for undo send, thirteen seconds: a letter "To everyone" goes into a pink pillar box whose plate counts down ten real seconds; a pigeon looks into the slot, the box coughs, and the letter climbs out again, now "To Ben", which a pigeon can carry; then another one jumps out behind it, in capitals and with a ring of red wine: "TO MY EX"; square, moved on twos like stop motion; needs no footage; the page makes its own sound |
| [the-sentence-does-it](the-sentence-does-it) | A launch film for an app whose rules are sentences, letters on a bakery wall in which the words one can change are real buttons: the time is dragged and the oven glows, the sign turns, somebody asks after Edith; the light of the shop window is the day, then all of it is one page, "lights out" is pressed, and "When" opens up into the name; needs no footage; the page makes its own sound |
| [can-i-see-the-first-one](can-i-see-the-first-one) | A launch film for software that keeps every version: a carton of oat drink obeys its client to the letter, the name bigger, bigger, less blue, "Can it pop?", a cow on oat milk, all the small print, and round, until he asks for the first one again; the row of small versions that fills up beside it is the product; needs no footage; the page makes its own sound |
| [how-come](how-come) | A launch film for charts one can ask: the line of one Saturday's ice cream stays where it is while fast cuts make it a ridge, knitting, a melon, a whale, a cat, a wave, and three times a reason, the sun, the ferry and a gull; "And without the gull?" is the first time it moves; needs no footage; the page makes its own sound |
| [not-now](not-now) | A launch film for an app that keeps a phone quiet: 546 red dots with faces fall on a letter somebody is writing and bury it, a dark one says "Shh." and sleep spreads through the crowd in a ring; late ones are asleep before they land, and only Rosa's message is let in; needs no footage; the page makes its own sound |
| [what-do-they-want](what-do-they-want) | A launch film for an app that reads customer feedback: 1,204 messages, and then dice, acorns, raspberries, keys, marbles, oat loops, daisies and eyes sort themselves into the letters of the answer, dark mode; one click and the film itself goes dark, with eyes in it; needs no footage; the page makes its own sound |
| [founder-to-camera](founder-to-camera) | A launch film told by its founder: a claim behind her head that a wood chipper really eats, two facts, a story from the side, the product in panels beside her while she explains it with her hands, and a joke once the machine has stopped; needs footage and a cut-out |
| [as-advertised-in-1974](as-advertised-in-1974) | A launch film, upright, for a calendar a whole family writes in, as a full-page magazine advertisement of October 1974, "shown here as furniture": the eye jumps from headline to picture to small print, and the print is alive, for "Dad: dentist" leaves Wednesday dot by dot and is printed on Thursday, and the copy puts itself right; then scissors cut out the coupon, which is as large as the telephone one is watching on, and Gran joins, with plans for Sunday; needs no footage; the page makes its own sound |
| [monday-by-itself](monday-by-itself) | A launch film for a scheduler of routine jobs, as a musical box: the brass cylinder is the week, every pin a job engraved with its hour, every tooth it plucks that job done; on Friday the tune stops short of its last note, the cylinder unrolls into a calendar, one pin is added ("17:00 Thank everyone") and Friday comes home; Sunday has no pins and a whole-bar rest, then Monday starts by itself and the film runs into its own beginning; one table gives cylinder, comb, engraving, sound and times; needs no footage; the page makes its own sound |
| [the-way-out](the-way-out) | A launch film for a billing tool one can really leave: "Cancel" in golden leaves in the middle of a clipped maze, signs at the corners that say what such pages say, a bench in loving memory of a free trial; then shears one only knows by their shadow cut one straight path from the button to the gate, hedge after hedge, 36 m instead of 710; and he comes back in for lunch; needs no footage; the page makes its own sound |
| [ninety-four-words](ninety-four-words) | A launch film for an editor that cuts, in type alone on flat green: a mail of exactly 94 words loses its hedges, which shuffle out small past the row below, its greetings, which bow, "circle back", which rolls off as a wheel, an apology that comes back once, and "key deliverables", which two short words have to carry; the rest closes up round the corners of the lines and grows, until the five words that stood there from the first frame walk together, "I miss working with you."; the count in the corner is true, and the page stops if it is not; the page makes its own sound; needs no footage |
| [the-keys-have-the-day-off](the-keys-have-the-day-off) | A launch film for a dictation tool: a mail is spoken and appears as text ("Hi Marta. I am typing this as fast as I can."), while the keys of the keyboard lie by a pool at noon; Shift has gone up a deckchair, Z sleeps on the space bar, "Tuesday, no, Wednesday" puts itself right, "It is very quiet here" and Caps Lock jumps in, the whole team is on it, namely on a towel; only Return has to come to the office, for one stroke, and is back before "Sent from my desk."; square; needs no footage; the page makes its own sound |
| [a-postcard-to-your-doctor](a-postcard-to-your-doctor) | A launch film for private e-mail: an ordinary e-mail is a postcard, so one goes to a doctor about a foot that has started to hum, and at every station somebody has read it and helped, in five handwritings, with stamps, a coffee ring and a voucher for socks, until there is hardly room for the address; then the same words in an envelope over the same four places, where all anybody can add is the time; the doctor has answered, and "We can't read it either."; needs no footage; the page makes its own sound |
| [many-small-hands](many-small-hands) | A launch film for small agents that finish a report: ants take a printed page apart letter by letter, walk it round in rings until it is in order, and walk it back in as words, with the missing bar and a total that is right; the last one is late with the full stop, and when all have gone one comes back and turns "Stolen by ants" into "Tested by ants"; needs no footage; the page makes its own sound |
| [ten-figures](ten-figures) | A launch film for a typeface of ten figures and no letters: it counts down from 9 to 0, and each figure stands in the same place at the same size while the world round it changes at every cut, from a shirt in the wind to skate lines in ice, the discs of a bus, a glass door, a wet road, enamel, a boat, a pool and a pitch; 0 is a candle on a cake, "She is 0 today", and then the ten stand together, each used once: 26.8, 7:05, 3.1 kg, 49 cm; the outlines of the typeface are a table in the page, free to lift; the page makes its own sound; needs no footage |
| [herein-is-the-api](herein-is-the-api) | A launch film for documentation: an API reference as a book of about 1400, with a gilded G for GET and a hand in the margin at "required"; then a knight in the margin fetches what is asked for: GET /foes/dragon is a hole in the vellum, 404, in which an eye opens once he has gone; GET /foes/snail is 200 and "undefeated"; for DELETE /foes/snail he charges, the lance bends over the snail and breaks on its golden house, he climbs down and kneels: 409 Conflict; a hare in the border keeps the score; the whole opening with all its gold; "Last updated: this morning.", still being written; no font at all, textura and capitals are drawn by the page; needs no footage; the page makes its own sound |
| [same-door](same-door) | A launch film for a library of easing curves: one pink door is closed eight times in the same frame, seven times in the same 1.2 seconds, each time with another curve, and each time one knows who it was: "Somebody who lives here", "Somebody who used to", somebody with two soups; the light on the floor keeps the curve when the door has long been shut; the last one stops a hand's breadth short, and a voice from the dark asks for a bit more; the page makes its own sound; needs no footage |
| [let-the-light-in](let-the-light-in) | A launch film for a calendar that protects free time: a full week seen from above throws shadows, tilts and is a town, one floor for every person for every hour, and dark at the bottom; the tool moves two meetings together, cuts one short and sends one away, the sun reaches the ground of Wednesday from two to four, and back up there it is an entry called "Nothing."; one table makes calendar, town and light, and the page stops if the sun does not do what is said; the page makes its own sound; needs no footage |
| [your-year-from-the-side](your-year-from-the-side) | A launch film for a tool that turns tables into shapes: 365 rows of sleep, rain and coffee become 365 glass beads on pins, a cloud that turns; the camera goes to the wall, where the coloured shadow of the year falls together into a line and stops dead, "You sleep better when it rains", with axes and r = 0.84; except for fourteen nights in June, over which the shadow of a name is written in red; the rows are made by a rule in the page, and the page stops if they do not bear the words out; a loop; the page makes its own sound; needs no footage, but a graphics card |
| [the-blue-door](the-blue-door) | A launch film for picture search in your own words: four hundred front doors, all different, and somebody who remembers one of them; with each remark all doors that do not fit turn round and are wall, 400, 61, 9, 2, 1, until one opens a hand's width and a cat comes out into the last sun and sits down; every remark is a true filter over one table, and the page stops if a figure is not so; the page makes its own sound; needs no footage |
| [written-inside-the-ring](written-inside-the-ring) | A launch film for a ring that keeps one sentence, engraved inside where only you look: it lies on a wash basin beside a green soap and says "Don't mention the boat"; its full stop is a small green ball that rolls the old letters flat and writes the next line; the soap gets thinner, which is the clock; and at the end a second, larger ring answers, since size 62 has room for a comma; metal, water, soap and the light thrown by the ring are traced; the page makes its own sound; needs no footage |
| [knows-what-time-it-is](knows-what-time-it-is) | A launch film for a lamp that takes over from the sun: one mint-green room, one day in seven seconds, and a cat that moves with the patch of sunlight; at seven in the evening the window has long been black, the patch lies on the floor as before, and the cat has not noticed; at eleven the lamp goes off and two eyes open; needs no footage; the page makes its own sound |
| [it-cannot-do-that](it-cannot-do-that) | A launch film for a writing machine that is praised for what it lacks: on a ferry bench in the sun, keynote words ask "Mail?" along a side with no sockets, "Notifications?" at a corner with no lamp, and each time its screen of electronic ink is wiped and answers "It cannot do that."; to "Dark mode?" it says "It is dark at night." and shuts; meanwhile somebody writes on it, a gull's shadow reads along, and when the page is whole the writer has a question too: "Can you make it any good?" "It cannot do that. You did."; needs no footage; the page makes its own sound |
| [kept-like-flowers](kept-like-flowers) | A launch film, upright, for a tool that keeps what one finds on the web, as a herbarium: a recipe grows a flower with a step on every petal, is picked with its links as roots, pressed, strapped down and labelled "Looking for: a dentist"; a sentence is a long grass, a chair too dear has gone to seed, a map is a leaf; years later a poppy of four sunsets falls out of the album onto a page that says "Not found."; the plants are painted once and lit in one pass; the page makes its own sound; needs no footage |
| [how-hard-to-hold](how-hard-to-hold) | A launch film for a skin for robot hands: a white hand takes a brick, an egg, a raspberry and a soap bubble at the same spot of a green set, and the force beside them falls from 25 N to 0.001 N; the bubble goes, 0 N, and a pink and yellow moth sits down on the open finger by itself, still 0 N; every force is worked out from weight and friction, the bubble's from the true shape of its film, and the page stops if a figure is not what the sums give; the page makes its own sound; needs no footage |
| [everything-but-the-bird](everything-but-the-bird) | A launch film for headphones with a dial for the street: the street lies there as a green carpet in which every thread is as long as its place is loud, the drill a forest of needles, the tram a cliff with windows, the neighbour's opinion a volcano; the dial clicks, and one source after the other sinks into the pile with its name and its decibels, the neighbour comes up once more, and then only a robin stands there, 44, which was behind the tram the whole time; its song runs through the wool in rings, a second one answers from far off; "Bird not included."; needs no footage; the page makes its own sound |
| [nobody-came](nobody-came) | A launch film for a calendar that cancels meetings nobody comes to: six note-taking machines, a pen, a felt speaker, a white bell, a telephone, a tape recorder and a microphone on a mug, hold the Tuesday sync at a red lacquer table, take notes, are on mute and send round a summary of the summaries, until the smallest asks "Is anybody here?"; six times "No.", and six people get 45 minutes back, every Tuesday; the lamps go out because nothing moved, and through the window are six mugs on a mossy wall in the sun, a football, and the shadows of people one never sees, one of whom jumps; an example of captions for several speakers; needs no footage; the page makes its own sound |
| [now-its-a-goose](now-its-a-goose) | A 34 second launch film for a product that sorts dull things into kinds, here an app that shows alerts as animals: a goose carries the old alert off, 21 drawn animals each play one failure (a memory leak is a dripping elephant), and 2,316 alerts become one goose; needs no footage; Bollywood drums at 160 beats a minute, and the page honks |
| [eleven-fields](eleven-fields) | A 27 second launch film for a tool that shows where people give up: the way to the product is an old map in ink, a red line follows Anna over Pricing Pass, through the Forest of Forms and into the Marsh of Verify Your Email, then 612 others appear, and one bridge brings them across; needs no footage; a tavern dance that stops dead when she turns back |
| [one-page-please](one-page-please) | A 20 second launch film for a tool that shortens things: a report of 102 pages bounces off a letterbox, a voice behind the door asks what it says, 101 pages fly out while the number falls, and the last one goes through the same slot; a small WebGL2 room, needs no footage; a tiki lounge band that stops dead at the second bounce |
| [some-assembly-required](some-assembly-required) | A 22 second launch film for a tool that sets things up step by step: flat boxes named LOGIN, WEBHOOKS and TAX land on one spot, one opens, 1,204 pieces rain out, lie down in rows and become a marble run that carries the orders into the books; stop motion, in a scene from Blender that the page draws itself; a marimba that waits while the pieces rain |
| [read-later-later](read-later-later) | A 23.5 second launch film, tall or wide, for an app that reads your open tabs so you can close them: sourdough, a chair, an angry cat and flights to Lisbon open fifteen a second until there are 212, a calendar loses its Saturdays, a button says "read later later later", then silence, and one click closes the lot; museum pictures printed as two inks on bright paper, whose cuts don't flash; a rag that speeds up and stops dead |
| [still-on](still-on) | A 42.5 second launch film for software that keeps watch: four worries over old NASA film, a word to a beat, "Will they make it home?", then everything runs backwards into one point of light, and plates, moons, a mushroom and a sun follow one another on one curve while ninety uptime bars grow under the rim; picture and music stop dead for the one outage; two hip-hop records, one spun back |
| [friday-at-five](friday-at-five) | An 18.6 second launch film for software that takes a bad release back: at 4:59 PM on a Friday somebody presses Deploy, and the release is a cliff dive, 58 cuts in 13 seconds, past a wall of log lines, down to 9,999 errors, "Have a nice weekend."; then the dive runs backwards and somebody stands dry on the button; cut-out swimmers in green, amber and pink on night, with ghosts of where they were; a horror orchestra that runs backwards too |
| [firstly-lunch](firstly-lunch) | An 18 second launch film for a desk printer that turns 214 to-dos into one: a box lifts off a desk full of notes, a knob turns, keys say Later, Not me and Why?, the lights go out and it prints "Firstly, lunch. The other 213 can wait."; drawn in a scene from Blender that the page draws itself, a hip-hop beat |
| [all-in](all-in) | A 21 second launch film for a tool that asks customers first, told as a showdown: cards shuffle themselves on red felt, a rubber duck in sunglasses goes all in on its roadmap against a piggy bank in a visor, the music stops, and the last card says CSV export; drawn in a scene from Blender that the page draws itself, a gambling bass line |
| [with-regret](with-regret) | A 48 second launch film for an app that says no to cookie banners and pop-ups: engraved stationery and a white glove against the internet in its loudest colours; buttons multiply, a basket swallows them, 1,482 switches go off in one wave, "All declined. With regret."; Boccherini's minuet, with one dead stop |
| [found-a-bug](found-a-bug) | An 18 second launch film for an app that breaks yours before customers do: a robot vacuum, a vase that survived nine wars, one bump too many, and a painted beetle among the pieces, "Found a bug."; a scene from Blender that the page draws itself, a foxtrot that stops dead at each crash |
| [i-feel-weird](i-feel-weird) | A 44 second launch film for a website that texts its owner: "hey. it's your website. i feel weird." It gets a thermometer, says where it hurts, blames Kevin and is cured, all in one chat with one camera; the colour of the room is its temperature, and a crowd of websites with faces looks on; jazzy piano and a human beatbox |
| [has-seen-the-invoice](has-seen-the-invoice) | A 40 second launch film for an app that chases for you: one cursor pulls open, draws, types, drops and drags everything, four letters fill themselves in, each a little less patient, until the dog has seen the invoice, and the tone goes from Polite to Your mum; house music |
| [how-was-tuesday](how-was-tuesday) | A 24 second launch film for a tool that shows everybody their own page: one question, "How was Tuesday?", a wall of pages, then one word slides on, sales, support, finance, engineers, the new hire, the office dog, and with it change the colour, the page and the 3D thing that jumps out of it, a phone, a lifebuoy, a pig, a duck; a Latin band |
| [why-did-it-stop](why-did-it-stop) | A 23 second launch film for a tool that shows software at work: every request is a train over a city as an architect's model on a table, the camera rides along until it stops, pulls out to the whole network, follows the queue to a red signal, and one click turns it green; needs no footage; a boogie piano that runs down and sticks with the trains |
| [spent-on-the-servers](spent-on-the-servers) | A launch film for cheap cloud storage, as the trailer of an epic: "BOXROOM, CLOUD STORAGE" over mountains at sunrise, "EVERY FILE" over the sea at night, "FOR EVER" over a planet, "FOR TWO EUROS"; then one step back, and the black bars are a card with a slot, the title stands on a sheet of film, and behind it are old invoices, cotton wool, a bin bag, a stapler and a tangerine; the light goes on, "This film cost 58 cents. The rest went on the servers.", the bill adds up, and in the last shot the planet has been lunch; one traced scene and one lamp for all of it; the page makes its own sound; needs no footage and a graphics card |
| [you-slept-through-it](you-slept-through-it) | A launch film for an on-call agent: a bedside table at night, a phone on its stand, a glass of water, spectacles and the edge of a quilt that breathes; "If the site breaks tonight, Eiderdown gets up. You don't."; from 02:14 to 02:26 the phone says that the checkout is down, why, that it is mended, and that somebody has bought an umbrella, and each message throws a net of light through the water in its own colour; the snoring stops once; then the sun comes through the same glass, and you slept through the alarm too; glass, water and light are traced; needs no footage; the page makes its own sound |
| [tuned-to-lena](tuned-to-lena) | A launch film for a radio that gets only the family: on the lit glass stand Lena, Tom, the twins, Aunt Bea and the dentist, set out by their kilometres from Grandma's armchair; she turns the knob through hiss and whistles ("I lost the tooth. It's in the soup."), and late in the evening, where no name stands, somebody breathes, and the name comes up: Ida, 3 days; the words are light behind the speaker cloth, smeared and doubled until she is on the station; the page makes its own sound, without a voice; needs no footage; no film made of this version, sound measured only in an older draft |
| [somebody-should](somebody-should) | A launch film for a thing with which people who cannot program make a small app: the name is written by its own rolling o, one line says what it is, and one goes in through the o; eight questions a word at a time over things from very near, whose last word drips, runs over, hops, ripens or is forgotten; a planet that is a pea on the kitchen floor; two dozen worlds from nearer still (milk as a glacier, a biscuit as a dry lake, a bus route as a town at night), each with the name of the tool somebody made there; "Somebody should fix that." until somebody did; forty-four photographs in `assets/`, generated as one film, and what moves in them is code; the page makes its own sound; needs no footage; no film made yet, sound not measured |
| [somebody-did](somebody-did) | A launch film for a thing with which people who cannot program make a small app: three questions a word at a time over a drip, boiling milk and four pawns, then the app is typed, made and stands as a phone in front of the same three things and answers them; eight more in the same phone, a shelf of all of them, "Somebody did."; screens and photographs go through one lens on to one grainy film; the page makes its own sound; needs no footage |
| [say-it-then-turn-it](say-it-then-turn-it) | A launch film for a tool that makes things and then gives you dials for them: one button becomes the box one types in, the paper turns to night at the word "Dark", and a chart of the sky over Whitby on 23 January 1991 puts itself together; the hour, the size of the names and night or paper are turned from very near and the whole picture answers; a tide clock in six paints, a folded sheet with two plates like old lithographs, a slide whose bars fall to beans, a menu of ways out; then thirty-six finished works on one wall, some of them still moving, which stands on a mantelpiece, which is the mark; one camera without a cut that stands still where there is something to see; the page makes its own sound; needs no footage and a graphics card |
| [up-again](up-again) | An opening of six seconds on old black and white film: a fuse, a rocket out of focus and then found, three looks into the workshop, and the lower edge of the fire becomes the edge of a planet; real photographs and generated pictures under one camera; one word flies past as large as the picture and stops beside the far-off rocket as a label, "again"; the page makes its own sound; needs no footage |
| [what-you-point-at](what-you-point-at) | A 36 second launch film for an app whose AI changes only what you point at: a goose, a white kitchen that gets its colours one thing at a time, a lamp, a coat and a scarf, a new picture every sixth of a second while everything else stays still; needs no footage, but its 98 pictures were drawn in Blender, scripts included; reggae horns at 120 beats a minute |
| [a-bug-called-dave](a-bug-called-dave) | A 40 second launch film for an app that finds bugs, told as a bedtime story: a small beetle called Dave looks like whatever he sits on, hides in fourteen places in two and a half seconds, and then a torch finds him in every one of them and on line 214; every word stands on another thing; needs no footage, but its 119 pictures were drawn in Blender, scripts included; brass funk at 176 beats a minute |
| [one-is-loose](one-is-loose) | A 28 second launch film for an app that looks after machines, in 3D: one fall from the whole Earth through a wind farm at sea to a single loose bolt; "Which one?", and it finds turbine 4,117; the hub puts itself together, a spanner turns, and a gull with a spanner in its beak turns out to have done it, as has the one on every other turbine. For anything that finds one thing among very many: monitoring, maintenance, search, security; needs no footage, its scenes come from Blender and the page draws them itself; a sea shanty as a jig at 120 beats a minute |
| [why-is-my-coffee-cold](why-is-my-coffee-cold) | A 27 second launch film for an app that looks things up: a round lens checks the cup, the coffee, the weather and the time through 77 museum pictures, one on every note, each matched to the one before; thirteen coffee pots pour one stream; a reader painted in 1769 looks up, "Oh.", and the answer is that you went to look something up 47 minutes ago. For anything that goes through a lot to give one short answer: search, research, assistants, support; needs no footage; Grieg's Mountain King, faster and faster |
| [it-eats-receipts](it-eats-receipts) | A 30 second launch film for an app that does the expenses: a small furry moth in 3D eats receipts, bites holes in the page to get to the next scene, eats the word CRUNCH and the receipts off a lunch belt, and gets fatter all the way, until it lands on the name and burps in the silence after the music. For anything that takes a dull job away: expenses, invoices, forms, inboxes; needs no footage; a comic busy tune at 135 beats a minute |
| [everything-is-urgent](everything-is-urgent) | A 30 second launch film for an app that sorts your tasks: a wall of 69 photographed things is red all over, a search bar opens into a slider from Now to Never, the wall turns over in each colour, and three red things are left among 4,812. For anything that sorts, filters or ranks; every thing in it takes any colour; needs no footage; accordion, then ukulele, 160 beats a minute |
| [one-ostrich-please](one-ostrich-please) | A 31 second launch film for software that connects systems: one ostrich is ordered, the order runs through ten systems, each draws the bird in its own way and loses a little, and a rubber duck arrives in an enormous box; then once more, properly. For integrations, sync, pipelines and logistics; 14 looks from one shader; needs no footage; the gallop from William Tell, 150 beats a minute |
| [nobody-remembers-tuesday](nobody-remembers-tuesday) | A 37 second launch film for a calendar that spreads the work: the seven days are characters in their squares, a tired stone with a mug, a camel, a mirror ball that has left, a fried egg; everybody books Monday until it is flat, then each day takes what it can and Friday lets the shutter down. For calendars, planning, queues and on-call; needs no footage; La Cucaracha for trumpets and tuba, 144 beats a minute |
| [can-it-be-wider](can-it-be-wider) | A 30 second launch film for an app that makes one ad fit every size: "Can it be wider?", asks the client, taller, smaller, rounder, odder, the word itself does it, and a flamingo folds itself into a billboard, a lighthouse, a stamp, a drum and a necktie, 41 in all; then somebody wants to see the first one again. For anything that adapts one thing to many places; needs no footage; Bach's Badinerie, resized as well, 150 beats a minute |
| [take-this-offline](take-this-offline) | A 31 second launch film for an app that says what office talk means: on the first day at work a ball with a tie takes everything literally, circles back, makes it pop, boils the ocean, and for "Let's take this offline" pulls the plug; in the dark it finds a switch, and all eight sentences are said again in plain words. For anything that turns jargon into sense; needs no footage; Mozart's Turkish March, as literal as the ball, 144 beats a minute |
| [who-ate-my-yogurt](who-ate-my-yogurt) | A 28 second launch film for an app that settles who does what: four housemates quarrel in sticky notes about a yogurt with INES on it ("I thought that was the flavour."), until the notes have covered the fridge, the kitchen and the cat; all fall, one list settles it, and the cat has yogurt on its nose. For anything that ends a quarrel or a mess of messages; needs no footage; The Entertainer, 150 beats a minute |
| [the-night-shift](the-night-shift) | A 35 second launch film for an app that does the small jobs while you sleep: at midnight twelve things on a desk open their eyes, one with each stroke, and do the list on the wall (the stapler chases the invoice, the calculator says hELLO on its head, the duck answers the emails), freeze when somebody looks in, and in the morning: "Huh. I already did it all." For agents, automations and anything that works while nobody looks; needs no footage; Danse macabre, a waltz at 200 beats a minute |
| [what-year-is-it](what-year-is-it) | A 35 second launch film for an app that opens old files: a computer from 1996 is switched on and asks "WHAT YEAR IS IT?", "DID THEY FIX THE PRINTER?" ("No."), then opens everything Kevin ever saved, a word as wide as the picture and a new screen for each (a novel of five words, a band with one member, high scores that are all Mum's). For archives, migrations, backups and anything that brings back what is old; needs no footage; Daisy Bell on floppy disk drives, 164 beats a minute |
| [ways-to-say-no](ways-to-say-no) | A 37 second launch film for an app that tells salespeople which no they got: there are 412 ways to say no, a few of each kind up close ("Let's circle back", asleep, behind a plant, a cat that pushes the contract off the table), then a whole board of small people, each on a tile with a name, while the number grows; "Is that a yes?" "Probably." For libraries, catalogues, integrations and anything with a great many of one thing; needs no footage; Beethoven's Fifth as a boogie, 150 beats a minute, with a choir that sings no |
| [a-house-please](a-house-please) | A 26 second launch film for an app that lets you change your mind: Derek in his armchair wants a house, bigger, pink, less pink, with two towers, on wheels, flying, as a cat, as a serious cat, and six small builders build each before he has finished; then he wants the first one. For design tools, builders with AI, version history and anything that makes revisions cheap; needs no footage; Brahms's Hungarian Dance no. 5, 150 beats a minute |
| [out-of-milk](out-of-milk) | A 35 second launch film for an app that writes in any voice: a glossy drop with two eyes says "We're out of milk" as a pirate, a lawyer, a poet, a satnav, a wine critic, the cat and nine others, and flows into a ship, scales, a swan and so on, each with its own type, colour and instrument; a cow has the last word. For writing tools, translation, brand voice and anything that gives one thing many forms; needs no footage, one shader; "Twinkle, twinkle" at 164 beats a minute |
| [no-more-passwords](no-more-passwords) | A 26 second launch film for an app that signs you in without a password: a polite form asks for one, every silly rule sticks a letter cut from a magazine over it, the page tears and punk posters say NO MORE PASSWORDS; then the cat signs in with a paw. For sign-in, forms, onboarding and anything that takes away rules people hate; needs no footage, paper drawn in code, a minute to render; Pachelbel's Canon for quartet, then punk band, at 180 beats a minute |
| [just-left](just-left) | A 30 second launch film for an app that opens a shop for anything: a sock sells left socks, lines become its shop, then holes, silence, sticks, used Mondays and bad advice, each with its own colour, type and seller; at the end somebody sells right socks. For shop, website and app builders, marketplaces and anything that suits every sort of customer; needs no footage, figures from a small Blender script, a minute to render; "Frère Jacques" as a round at 168 beats a minute |
| [as-you-type](as-you-type) | A 31 second launch film for an app that shows you things while you type: each letter changes the thing, pea, pear, pearl, car, carp, carpet, and a hamster in a pan is saved by six more letters. For search, live previews, image and design tools, editors and anything that answers before you have finished asking; needs no footage, 21 things from a small Blender script, a minute to render; Paganini at 160 beats a minute |
| [not-one-drop](not-one-drop) | A 38 second launch film for an app that finds the simple way: a calm voice explains how to carry a coffee without spilling it, and each answer needs a bigger machine, springs, a gyroscope, rails, a crane for Dave, a brake for the Earth. "Or… you use a lid." For anything that replaces a pile of workarounds; needs no footage, 3D drawn by the page, a voice made free on your own machine, a few minutes to render; The Blue Danube at 200 beats a minute |
| [ask-walter](ask-walter) | A 37.5 second launch film for an app that knows who knows, made from public-domain films of the 1940s and 50s: Walter asks where the stapler is, and a red pencil question mark goes through the whole company, the Air Force, a chimpanzee and a computer, until the answer comes: ASK WALTER. For search, support and knowledge bases; brings its own footage, a newsreel voice made free on your own machine, a few minutes to render; Yankee Doodle at 150 beats a minute |
| [its-a-light-switch](its-a-light-switch) | A 32.6 second launch film for an app that turns work off: a mysterious product in a dark studio, thin edges of light, calm words, then the light goes on and it is a light switch, labelled WORK. Click: the inbox, the meeting, the office floor by floor, the town, Tuesday, the sun, and at last Dave. For focus, calm, simplicity and for any product that deserves the dark studio; brings a studio with soft boxes, a night town, mountains and a sea drawn by the page, a few minutes to render on a graphics card; Beethoven's Moonlight Sonata |
| [possibly-a-crocodile](possibly-a-crocodile) | A 42 second launch film for an app that shows what things could be: real things land on a cutting mat, a pen draws round them and they come alive. A stapler is a crocodile, sunglasses are a bicycle, a napkin is a company, a duck is definitely a duck; at the end all of it is a plane, and the duck is the pilot. For ideas, whiteboards, notes, design and making tools; every thing is one entry with a cutout and a few lines, renders on any machine in about two minutes; Mozart's sonata in C |
| [five-desks](five-desks) | A 42 second launch film for an app that guesses a team's passwords before somebody else does: five desks in 3D, three finds at each, ten guesses, then the real one. A birthday cake, a dog bowl and a snow globe give their owners away, IT Security's is "admin", and only Olga's gnome holds out. For security, passwords, fraud, research, analytics; stills from Blender and a plain canvas, so it renders on any machine in about a minute; Swan Lake with fast drums |
| [struck-in-gold](struck-in-gold) | A 34 second launch film for an app that remembers the small things you did: old gold coins of Alexander and Caesar, then a school chair on a pedestal in an engraved temple, a hammer blow, and it is a coin: LEFT THE MEETING. A coin every two beats, a list, and a last one that spins on a table. For a year in review, milestones, habits, thanks; every coin is one entry, any 3D model becomes a relief; WebGL2, no footage; Elgar's march |
| [mostly-a-mole](mostly-a-mole) | A 39 second launch film for an app that tells which animal you are at work: Grandville's engravings of 1842 as jointed paper puppets on flat colours, one gag each (a mole drills itself into the ground, an owl turns its head all the way round), then everything stops for Dave, who is mostly lunch. For quizzes, segments, personas, teams; all words in one file, wide and tall; plain 2D canvas, no footage; Old MacDonald for a brass band |
| [insert-coffee](insert-coffee) | A 41 second launch film for an app that turns a dull to-do list into small video games: MONDAY, insert coffee, then fourteen tasks as fourteen games of another kind (47 emails come down in rows, a MEETING blocks the way, the printer is the last boss, Legal is a pinball table, a text adventure ends with "SAY THE WIFI IS BAD"), a door at five o'clock, and the camera goes back to show that it was your to-do list all along. Wide and tall. Pixel people and things are made from round shapes by `sprite`; Mozart's 40th at 160 beats a minute, every game on its own machine. |
| [five-oclock](five-oclock) | A 37 second launch film, as solemn as one for the finest watch in the world: "Some watches show the moon. This one shows you the door." In its face sits a tiny golden man; his boss pops up on a spring ("Quick one?"), the bell strikes five, and he takes his hat and goes home. Polished gold, brushed steel, enamel and rubies from one material in code (`js/kit.js`), figures with joints (`js/man.js`), layers that come apart with their names beside them. Suits calendars, automation, payroll and anything that gives time back; wide and tall. |
| [sung-by-a-choir](sung-by-a-choir) | A 49 second year in review, sung by a choir in white ruffs. Letters stretch with every syllable: "Most asked question? Where is it now? And now?", four pages about a spoon, go to bed, Linda, and a man called Gerald who wants his kettle and later says thank you, to the four notes of Handel. Kokoro voices that really sing, in four parts. Wide and tall |
| [anything-happen](anything-happen) | A 41 second launch film in one shot: a scruffy dog with real hair sits in an old car and minds your website while you are at lunch. A crowd, burglars, a server on fire, a cloud that fell down and something green with horns come to the window, the dog presses one thing for each. "Anything happen?" "No." Wide and tall. Petzold |
| [nobody-finished-it](nobody-finished-it) | A 39 second launch film told like an old, serious book: one black slab, the Q3 report, stands in a desert, on a moor, in ice, at sea and above the earth. Every department comes to see it, Colin reads to page 3 through three seasons, then somebody asks "So... are we doing well?" and it folds down to a clear card with one sentence. Wide and tall. Verdi and Beethoven |
| [side-effects-may-include](side-effects-may-include) | A 33 second launch film as an advert for a medicine: a grey kitchen, "Is it the dog?", then colour spreads from a pack and a very fast voice reads the side effects, sleeping, weekends, logging in on the first try, while each of them happens in a meadow. People who cry and wave, a dog, a cat, a parrot, a goldfish and a tortoise are code. Wide and tall. Dvorak |
| [one-in-the-pack](one-in-the-pack) | A 35 second launch film that opens a pack of trading cards. Five customers are little monsters that pop out of their cards, one shouts, one peeks, one writes 2,300 words. Then everything stops, and the last card, one in 4,816, says thank you. Foil whose colours shift, a pack that is cut open, stamps and a sky of slow rays are code. Wide and tall. Bach |
| [whos-a-good-dog](whos-a-good-dog) | A 55 second launch film in which your money is a dachshund in a knitted jumper that never leaves the picture. Bills with teeth take bites, wheels spell the month when it runs out, and the dog climbs a ranking of how long things last until it beats the office fern. A wool whose stitches show whatever you draw, buttons, biscuits and a basket are code. Wide and tall. Joplin's Pineapple Rag |
| [nobody-ever-asked](nobody-ever-asked) | A 43 second launch film in a dollhouse: a man who left in 2019 eats at the table ("Well, he still has a key."), the agency is in the bathtub, the interns are in the wardrobe, and 41 people who left still live there. A card invites them all to leave ("Oh. Nobody ever asked."), 41 keys come home and everybody marches out with their luggage. Wooden dolls, nine furnished rooms and a garden are code, with spoken lines. Wide and tall. Tchaikovsky's March of the Wooden Soldiers |
| [it-was-promoted](it-was-promoted) | A 43 second launch film set in a museum: a robot shows six small robots how humans worked in 2026, moving a number from this box to that box, every Monday, for years ("Was it being punished?" "No. It was promoted."), until nine of them looked at the number, it was wrong, and one day it moved by itself. The humans went outside. One of them winks. Robots, humans, hall and exhibits are code, with spoken lines. Wide and tall. Mussorgsky's Promenade |
| [nothing-happened](nothing-happened) | A 41 second launch film as breaking news about nothing, played by six felt hand puppets with spoken lines: a walrus reads that last night nothing happened, a duck in a raincoat reports from a server that is on, the night guard is asleep, an expert shows a flat line, and Kevin, face hidden, tried 41,000 passwords and is so tired. 41,902 tries, 0 got in. Puppets, places, banner and ticker are code. Wide and tall. Handel's Royal Fireworks as the theme of the news |
| [every-picture-is-a-spreadsheet](every-picture-is-a-spreadsheet) | A 39 second launch film about seeing what numbers say: a whale, a cat, a duck, a cow under a UFO, an owl; then a click on the owl's eye, and it is all numbers. "Every picture you just saw is a spreadsheet." "So what does yours look like?" Your costs are an iceberg, Legal is a snail, your sign-ups are a bucket with a hole, until row 4,112 is found. Thirteen moving pictures, each made of 13,824 cells that stand as high as they are bright, no files. Wide and tall. Bach's first cello suite over a dance beat |
| [greg-is-on-holiday](greg-is-on-holiday) | A 37 second launch film told as a downhill race, seen by whoever pushes the cart: a mouse in a mail cart is a purchase request ("One mouse. €14.") that tears past Greg's desk, Finance, Legal, forms, stairs and roofs while a calendar counts the days, and stops at a barrier. "Greg is on holiday." Four seasons later it is day 212. Then the same cart takes the short way: three gates say yes, 38 seconds. Ten places to ride through, a road that bends and dips, no files. Wide and tall. "The Ride of the Valkyries" for surf band |
| [where-tuesday-goes](where-tuesday-goes) | A 38 second launch film about where a day goes: 480 marbles, one for each minute. "Meetings." is a talking mouth made of 168, "Meetings about the meetings." a smaller mouth inside it, "Waiting for Greg." an hourglass, and "Work." gets eleven, of which one "was a notification." What is used becomes a bar in colours, then everything turns gold and builds the name, or a logo. Ten shapes for any number of marbles, no files. Wide and tall. Chopin's "Minute Waltz" for piano, with a guest instrument for each chapter |
| [fully-automated](fully-automated) | A 35 second launch film for a product that really does the work. A car drives through a rainy night: "Fully automated." Then the camera steps back to a film set where people carry the trees, pour the rain and turn the moon: "Linda is the integration.", "Kevin is the cron job.", "Nobody knows what Dave does." Kevin takes a day off, the moon falls, and the car leaps through the painted sky into a real morning. A car, trees sawn from board, a thunder sheet, a sky that tears and round people with faces, all made from shapes, no files. Wide and tall. "She'll Be Coming Round the Mountain" for banjo and fiddle |
| [seven-mistakes](seven-mistakes) | A 38 second launch film for anything that finds mistakes, black and white with one red pencil. "This scene has seven mistakes." A detective asks a suspect about a cake, then the pencil shows what changed: the hat, the drink, the time, the painting, the cake, a lamp that became a duck, "That's not even her." Then two pages of a contract disagree. "You signed it." A room with window blinds, round people with faces, two hats, a cake with a slice missing and a duck, all made from shapes, no files. Wide and tall. "When Johnny Comes Marching Home" as detective jazz |
| [everybody-else](everybody-else) | A 38 second launch film for anything that listens to customers. A chili with a megaphone writes every day, "THE BUTTON IS THE WRONG BLUE!", and 119 other vegetables on a grandstand say nothing: the onion "Cries at every update.", the lemon "Says it's fine.", the peas "Share one login." "They leave." Then somebody asks everybody: "It's the login." 22 vegetables with eyes, lids, brows and seven mouths, nine little acts and a crowd, all made from rules, no files. Wide and tall. "Oranges and Lemons" as a jig, three beats for each vegetable |
| [ask-the-shredder](ask-the-shredder) | A 38 second launch film for anything that answers from your documents. A contract, a handbook, a chat and a napkin go through a shredder. "Nobody has read all of it." Then somebody asks, and strips fly out of the heap, turn over and fit together: "Can we send the chairs back?" "Yes. Until Friday." At the end a cat, "This was in there, too.", and every document is whole again. 1,120 strips with two sides that curl, heap up and fit, eight documents written from words, all in code. Wide and tall. Haydn's Surprise, where every answer is the loud chord |
| [waiting-since-1840](waiting-since-1840) | A 39 second launch film for approvals: real museum pieces that are still waiting for an answer. One lamp in a dark hall finds a marble statue with its hand up since 1840, a cupid "Stuck in procurement.", a pigeon that "Sent a reminder.", and a triceratops: "Waiting for Legal." The pigeon hops onto the button. "Yes." The light comes on and all of them leave, hopping, rolling, skating. Seven Smithsonian scans (CC0) in one hall, a skeleton that walks without having any bones to move, a wall with plinths and labels, soft light from many samples. Wide and tall. "For He's a Jolly Good Fellow" on tiptoe, then with a band |
| [a-week-goes-round](a-week-goes-round) | A 39 second launch film for work that comes back: a week inside a zoetrope of brass and black lacquer. "This is a week." The camera climbs over the rim and the drawings on the wall are alive: Otto stamps forms, Ines asks who has the file, a meeting, everybody answers everybody, a paper ball goes uphill. "And then it is Monday." The drum winds up until Otto stops and looks at us, then all four climb out as paper people and walk away. "It goes round. You don't have to." Six loops of twelve engraved drawings made in code, a zoetrope that turns any strip, paper cut-outs in a real room, soft light from many samples. Wide and tall. "Row, Row, Row Your Boat" as a round that gains a player every day |
| [everybody-is-on-hold](everybody-is-on-hold) | A 38 second launch film for anything that ends a wait: everybody who was ever put on hold sits in one lounge in space, in a station shaped like the dial of a telephone. "Your call is important to us." "You are number 4,812 in line." A beard has reached the carpet: "On hold since 1974." A red sleeve hands out cards with answers, the hold music stops at "You can hang up now.", and receivers, pillows and confetti fly. "Nobody is holding." Round people with ten hair styles, faces that change and arms that reach any point, a lounge, plants, a planet and two ships, all from shapes in three.js; soft light from many samples. Wide and tall. Vivaldi's Spring as a hymn, as hold music and at full speed |
| [make-it-a-romance](make-it-a-romance) | A 35 second launch film: the dullest messages at work become a romance comic from 1949. A mail about a budget file, "Read by 2 of 48", a button, and then "There is another version, Linda." "Who is *she?*" Three pages, each stamped with what people did with it ("Read aloud at dinner"). Real panels from a comic in the public domain with emptied balloons, so any words can go in; lettering that appears word by word, a camera from panel to panel, a page that rolls over (`js/comic.js`, `js/film.js`). Suits writing and AI tools, updates, newsletters, reminders; wide and tall. |
| [how-to-buy-socks](how-to-buy-socks) | A 39 second launch film for a shop's checkout: a wooden doll wants socks and turns a crank, and for every step a carved animal joins the machine (a hen types, a woodpecker says "Not that one.", an owl looks for traffic lights), 40 in all, until "Your session has expired." Then one turn is enough. Wheels that really fit into each other, painted wood with a grain, ten toys and a doll with hands that reach, all from shapes in code (`js/kit.js`, `js/toys.js`). The list of steps is the whole script, so it suits checkout, sign-up, forms and paperwork; wide and tall. |
| [everybody-wants-thursday](everybody-wants-thursday) | A 32 second launch film for an app that says no to meetings: old portraits in gold frames open their mouths and bid for your Thursday afternoon with paddles ("Quick call", "Just 15 minutes", "War room"), going once, going twice, until a girl in the smallest picture says "No." Any painted face talks, blinks and looks around in one shader (`js/gl.js`), 19 are ready. One list of who bids what is the whole script, so it suits calendars, budgets, waiting lists, marketplaces; wide and tall. |
| [a-receipt-for-the-meeting](a-receipt-for-the-meeting) | A 32 second launch film for an app that gives every meeting a receipt: a small red machine on a table in the sun prints "Good idea (Priya) $3.10", "Same idea, louder (Mark) $96.00"; the paper runs down the whole table and piles up on the floor, "Decisions made: 0", then "Cancel the next one?" and a pen ticks YES. One list of short lines with prices is the whole script, so it suits time, expenses, subscriptions, invoices, and takes a new product's words, colour and logo in minutes |
| [ask-kevin](ask-kevin) | A 44 second launch film for an app that shows who has your thing right now: "Where's my invoice?", the camera falls from space onto a toy planet, and a sheet of paper with legs is sent from Legal (a castle that pulls up its bridge) to Finance (a bank in the snow), a queue in the desert, a maze, a lighthouse, a camp fire, until everybody says "Ask Kevin." Kevin is on a boat. The planet ends on a phone. For approvals, tracking, delivery and project tools. Wide and tall. three.js; every picture is drawn 28 times, which gives soft shadows and depth without baking; toys from round shapes by `Kit`, places by `Isle`; the Drunken Sailor at 168 beats a minute. |
| [your-garage-goes-public](your-garage-goes-public) | A 39 second launch film for an app that says what your things are worth today: the first stock exchange and a ship in 1602, then your garage. Real old things turn in a ring of ticker tape (a boombox, a dead TV, an ugly lamp), a porcelain horse goes up 900% ("Bull market. (It's a horse.)"), everybody writes "Is this still available?", and the box of cables brings silence: "Never sell." Wide and tall. `spin.py` turns any 3D model into a sheet of cut-out pictures. |
| [quick-sync-ahead](quick-sync-ahead) | A 30 second launch film for an app that says no to meetings: your Tuesday is a road and every invitation a road sign that turns round and says what it is, 55 minutes, goes in circles, was an email; forty of them block the road until one sentence takes them away, and the same Tuesday has lunch in it. For anything that filters or protects: inboxes, alerts, tickets, calendars; needs no footage; a western at 150 beats a minute until the brake, then sunny pop at 170 |
| [looks-like-your-business](looks-like-your-business) | A 42 second launch film for an app that turns numbers into boards that look like the business: lift waits become a building with a furious ninth floor, washing times a launderette, lost customers a shark, a pie chart a pie, and at the end twenty of them run on one wall; one large hand uses the product from the first second to the last; needs no footage; lift music until the doors open, then ragga at 151 beats a minute |
| [drawn-once](drawn-once) | A 29 second launch film for a design tool: one "Go" button goes from a pencil sketch through outline, corner, colour and versions to eight real places, one every fifth of a second, and then says itself in ten languages; needs no footage, but its nine pictures were drawn in Blender, scripts included; hard electronic drums at 120 beats a minute |
| [how-git-feels](how-git-feels) | A 37 second launch film for a developer tool: nine git commands are typed on black, a few white lines are drawn, and they turn into pictures that take the word at its word (a car at a fork in the road, a lump under the rug, two trains in conflict); then the app has done all nine and "GIT" becomes "Got it"; needs no footage, its eleven scenes come from Blender, scripts included, and the page draws them itself; surf rock at 172 beats a minute |
| [you-say-aye](you-say-aye) | An 18 second launch film for an app on a phone, here one where AI agents ask for a yes: the phone stays still in the middle while the hand and the place change 43 times in 6.7 seconds, from an oven mitt to a claw under the sea, until a finger presses at sunrise; needs no footage, but its pictures were drawn in Blender, scripts included; funk at 125 beats a minute that ends on the press |
| [while-you-slept](while-you-slept) | An 18 second launch film for something that works while nobody watches, here an app that answers support mail: a clock rolls through the night over a road of head and tail lights, the light turns into the letters of OVERNIGHT, and in the morning three things are left; needs no footage; synths at 132 beats a minute, and the page makes the cars |
| [only-martin-knows](only-martin-knows) | A 19 second launch film for an app that keeps what a company's people know: a manhunt in 27 fast pictures, with swan boats, burning film and a wall of clues, for the only man who knows how to deploy; he is on holiday. The app has it in his words, "Don't touch the blue button", and he sleeps on the water. For knowledge bases, wikis, assistants and handovers; the filmed shots are made with AI and come with it, a minute to render; "Aloha 'Oe" as surf rock at 180 beats a minute |

## Tricks to lift out

Small pieces that work in any design.

**Time**
- Hang every move on a spoken word instead of a number: `cursors-at-work`, `at`, `HANDS`.
- A whole song in one table, each syllable with its notes and beats, that drives sound, letters, camera and
  band alike: `one-thread`, `SONG`.
- A loop nobody can find the start of: picture, sentence and light all have the same length, and the sound is
  written into a ring, echoes too: `the-day-goes-down`, `add`.
- Make the first frame of a move already moved, so the hit lands on the voice:
  `loud-tiles`, `stage.draw`.
- Everything, footage too, on 12 drawings a second for a handmade feel:
  `paper-collage`, `drawing`.
- Step printing: each picture held for four frames and exposed for all of them, so that what moves
  smears and what stands stays sharp, while the voice runs on: `after-midnight`, `BEAT` and the shader.
- Notes that come on words and number themselves, in the note and in the caption, straight from
  the HTML: `footnotes`, `data-on` and `data-till`.
- A number that runs while the thing it counts grows, from one to thousands in even doublings:
  `drawn-to-scale`, `chipsAt`.
- Pour shapes into one another without losing any area, so that the sum is true: `downhill`, `things`,
  `TANK`.
- A sound that is the number on screen, higher when it is higher, under the voice: `downhill`, `stage.score`.
- A voice from nothing, a buzz through three filters that hums an n and opens to an o; the curve on
  the screen is its pitch: `dead-straight`, `NOES` and `no` in `stage.score`.
- Data one can hear: a doubling is always three semitones, so that a straight line on a log chart is an even
  scale: `seconds-minutes-hours`, `note` in `stage.score`.
- A zoom one can hear: a harp string for every 1.6 times nearer, so in climbs and out runs down: `cut-open`, `string`.
- One spring that each new word pushes further: `two-person-chat`, `push` and
  `follow`.
- A stop that hits: drive everything from one number that is still moving fast in
  its last frame: `racing-clock`, `minutesLeft`.
- A camera still whipping at the cut, smeared inside the same exposure: `after-midnight`, `whip`.
- Fourteen worlds in fourteen seconds that nobody tires of, because one line never moves:
  `one-horizon`, `CUTS`.
- A match cut into the product: the shape every picture shared becomes a line, a document or two cards on its screen:
  `it-starts-small`, `LEGS`; `in-there-somewhere`, `file`; `one-customer-two-stories`, `tools`.
- Pictures that match without being bent: draw the shape white on black and order every picture with that map:
  `it-starts-small`, `MAIN`.
- A screen that belongs with the photographs round it: filmed in cuts through the same lens, and what is pressed on it changes
  the photographs: `it-starts-small`, `SHOTS` and `CUTS`; `in-there-somewhere`, `search`; `one-customer-two-stories`, `RIGHT`.
- Two halves of the picture cut in turns, so that one of them is always known: `one-customer-two-stories`, `LEFT` and `RIGHT`.
- Swap everything but the middle: a ring closes in and stops at the pupil they all share:
  `every-circle`, `pair`.
- A hit is one white frame and three that fade: `every-circle`, `HITS`.
- Twelve cuts a second that never flash: pictures in the order of their light, dark beside dark and bright
  beside bright: `every-circle`, `CUTS`.
- Cut nine tenths of the way in one frame, and let only the last tenth take time: `one-dot`, `land`.
- Sound made by the page from the same times as the picture, each kind of event with a sound of
  its own, so that both change together: `one-dot`, `stage.score`.
- Strings plucked and bowed, tuned to a few cents, out of a loop of noise: `one-thread`, `pluck` and `bow`.
- Every line hums its own note for as long as it moves, so lines that travel together are a chord: `mind-the-gap`, `HARMONY`.
- Moves that end on the beat instead of starting there, so that every rest is a finished poster:
  `two-inks`, `lands`.
- Pieces pushed in at one speed that stop dead and lie still, and hard cuts closer: `open-secret`,
  `slid` and `pose`.
- One film for three screens: words and times written once, and for each screen a law of its own
  that sets them, a line, a stack or a stair: `second-draft`, `SCRIPT`, `PAGES` and `SHEETS`.
- Only the stills are designed, and each word finds its own way from one to the next: `second-draft`,
  `STILLS`.
- A silence the viewer sees coming: the pen crosses out the sound, and picture or sound stops in the
  frame the pen lifts: `to-do`, `LINES`.
- Sound that stops dead, echo and all, by shutting one gain that everything goes through, while the
  room may go on under a black picture: `to-do`, `door` in `stage.score`.
- A counter with no keyframes, which is how many words have begun: `words-gone-by`, `said`.
- Slices of the frame that slide in from both sides and meet on the word:
  `sliced-titles`, `pile`.
- A tune with one rest more: the notes are the letters, and the space that is dropped into the line is
  dropped into them too: `now-here`, `TUNE`.
- What cannot be undone, undone: one line maps the second of the film to the moment in the water, and where
  it falls the water runs backwards: `said`, `CLOCK`.
- A cut in the recording that is not hidden: a seam, and cloth of another colour from there on:
  `spinning-a-yarn`, `CUTS`.
- The one who listens is there too, and draws what is being said, by the word it hangs on:
  `spinning-a-yarn`, `PICTURES`.
- A laugh is no word: loops, as big as it is loud: `spinning-a-yarn`, `LAUGH`.
- Wheels that turn through every letter between, so a long way in the alphabet takes longer, and a picture that goes by in
  every change long before it stays: `home-is-delayed`, `screens`, `wheels` and `DRUM`.
- Thousands of small sounds, one for each thing that lands, written straight into one buffer: `home-is-delayed`, `CLACKS`.
- A chain that cannot come apart: the last thing is worked out first, and everything before it lies on the
  one it hit: `one-thing-leads`, `angles` and `on`.
- One curve that answers "how much is left now", asked by the light, the wax, the chapter marks, the camera
  and the words, so that nothing can get out of step: `candle-clock`, `level`.
- Writing and wiping as pictures of time: every point of the board knows when chalk came and when felt went
  over it, so any moment can be drawn at once: `still-on-the-board`, `stroke`, `felt` and `board`.
- Play the game once, note every jump and landing, and let picture, camera and sound read from that
  record: `one-more-try`, `play` and `GAMES`.
- A sheet that is never wiped: every frame adds one more copy, and any frame can be drawn alone by
  putting back all copies up to it: `not-responding`, `upTo` and `work`.
- Give the film a clock of its own and turn that: undo is the clock run backwards, twenty times faster is the
  same clock at twenty times the speed: `true-as-you-read`, `clock` and `film`.
- A second is as long as a ruler says, everywhere, and every piece of tape is only "from here to there" of one
  picture, so cutting, joining and playing are all the same few numbers: `leaving-out-leaving`, `path` and `pieces`.
- A word that gets louder and more broken in sound as it does in print: `worse-and-better`, `word`.
- What is deleted does not go: each version slides off the screen and stays beside it, so that the viewer sees all
  of them and the one it is for sees none: `are-you-up`, `TAKES` and `lay`.
- The turning sky is a music box: a star sounds as it crosses the line to the north, and the higher
  the star, the higher the note: `same-five-stars`, `pitch`.
- Feet stand still while they carry, so the way drives the legs, and each step plucks the next note
  of the tune: `late-for-lunch`, `WAY` and `TUNE`.
- Find pictures that can be read two ways, and change only the words between them: `only-the-cards`,
  `CARDS`.
- Let the hour run fast between the stops and stand still at each, and take sun, lamps and sound
  from that one hour: `open-at-nine`, `STOPS` and `hour`.
- A stroke that grows under a knife with no state between frames: the board is kept before and after, with the
  moment each point was laid: `blue-and-yellow`, `freeze`, `here` and `moves` (the shutter, inside the shader).
- A ride whose wires, lamps, rail joints and tunnel mouth all hang on one curve of speed, each layer smeared by
  as far as the train goes in one exposure, worked out and not sampled: `in-the-tunnel`, `SPEED`, `way` and
  `LAND`.
- A slider whose wipe is its own way between two notches, so two ages meet in the middle of a word, and an end
  stop that gives a little, springs back and then moves along: `further-back`, `HAND`, `pos` and `reached`.
- Two clocks: letters hold a look for some frames and then have another at once, one or two at a time, while
  camera and ground glide and know nothing of it; what settles comes 13 % too large and is right two frames
  later: `we-have-your-brand`, `dress`, `word` and `HITS`, which is the sound of the same moments.
- Each part of an open shutter is drawn half a pixel off, so motion blur smooths every edge of a shader for
  nothing: `made-to-measure`, `nudge` in `paint`.
- One curve that slows the blades, the hum, the tremble and the faults of the tape together:
  `the-fan-in-the-basement`, `speed`.
- A wheel at full speed that needs twelve pictures only, and turns so that its blades drift slowly instead of
  flickering: `the-fan-in-the-basement`, `TURNS`, `NEED`.
- Hundreds of things that change places as if wind went over them, each with its own start, path, lift and
  shadow, worked out from the time alone: `the-other-sock`, `lies` and `crowdAt`.
- A count that is the thing itself: one list of 300 landing times drives the rings in the air, the grooves in
  the disc, the number and the clicks: `one-ring-each`, `LANDS`, `crowd`, `hoop`.
- One object through every change without a cut: the label is the button and opens over the frame, the playing
  record draws back into a wall of its copies, the one that stays is the full stop and then comes up to the eye:
  `one-ring-each`, `answer`, `wall`, `wax`.
- A touch that lands: the page bends the tip of the feeler as the shader does, and tries lengths until it meets
  the figure at the very moment it hops: `snail-on-the-loading-bar`, `tip` and `pose`.
- An ending that undoes itself honestly: what is new at the end has been there from the first frame, hidden
  behind something, and only the camera moves; so the loop has no seam and nothing is swapped:
  `for-people-who-count-whales`, `VIEWS` and `stand`.
- One curve of breath that the lamp, the camera, the water and the bowl all read, so that leaving one breath out
  is the loudest thing in the film: `nothing-is-on-fire`, `breath`, `BREATHS` and `MISSED`.
- A table with one line for each small act: its word, its beats, what two shapes do, what one hears. Each line
  gives only what has changed since the mark and has to begin and end there, so any can follow any and all can
  loop; the page stops if one does not: `two-shapes-forty-verbs`, `VERBS`, `SHOTS`.
- Classic moves for flat shapes that keep their area: a jump with crouch, stretch and give, a square over its
  corners, there and back: `two-shapes-forty-verbs`, `leap`, `roll`, `hit`, `away`; height is that of the lowest
  point, so nothing ever sinks or floats after a turn: `part`.
- Forty loops of 1, 2 or 4 beats counted back from the moment they must be home, a little later towards the
  middle, so that they all end at rest in a wave: `two-shapes-forty-verbs`, `HOME` and `lag`; what leaves one
  cell on the right comes into the next on the left.
- A spring without memory: every change adds its own answer to all before it, so any moment can be asked for
  alone, and a button can give a tenth of a second after its label: `it-fits-in-finnish`, `answer` and `follow`.
- Stop motion: everything that acts moves on twos while the camera moves on every frame, and it acts by where it
  stops: a shove, a rest, a small correction, a look to each side: `on-second-thought`, `FIRST`, `AGAIN`,
  `FLAP`; the whole box jumps at each clack, by moving the camera: `JOLT`.
- A tune that is undone: three notes go down with the letter and come back in the opposite order:
  `on-second-thought`, `stage.score`.
- One table is the tune, the calendar and the machine: day, hour, note, words; pins, teeth, engraving, sound and
  the film's own moments all come from it: `monday-by-itself`, `JOBS`, `NOTES_AT`, `clock`; labels find by
  themselves on which side of their pin there is room: `pick`.
- A film that loops through a turning thing: whole numbers of teeth and frames bring every wheel back to where
  it stood, and notes struck just before the end ring over into the start: `monday-by-itself`, `START`, `FROM`,
  `whirl` and `play`.
- Words that move to another line without fading: the lines are one long tape, so a word goes out on the left
  and comes in on the right one line higher; the foremost starts first, and who comes too near is pushed along:
  `ninety-four-words`, `place` and `stand`.
- Things without faces that act: turn, hop, crouch and sigh are one list by time, and whatever its turn, a key
  is set down on its lowest corner, so it rolls over its edges by itself: `the-keys-have-the-day-off`, `keysAt`
  and `lowest`.
- A crowd whose feet do not slide: every way is a table made before the first frame, with the distance walked,
  and a foot stands where the body was in the middle of its step: `many-small-hands`, `Way`, `settle` and
  `draw`.
- A word that comes together out of a crowd and arrives at a given moment: each letter tries ninety moments to
  leave its ring and takes the one whose way is as long as its time: `many-small-hands`, `leave` and `land`.
- A cut that is a match: the letter stays, the world changes, and at the end all the worlds run at once as tiles
  of one frame for the price of one, coming out of the dark so that nothing flashes: `ten-figures`, `grid`,
  `dawn` and `show`.
- A blow as a list of drawings, ten a second: the point of the lance stands still while its middle rises and the
  horse comes nearer, then it is two pieces; what falls (gold leaves, curls of the pen, chips) knows from the
  start where it will lie, so any frame can be drawn alone; seven drawings from the saddle to the knees:
  `herein-is-the-api`, `charge`, `rests`, `CHIPS`.
- One number that moves a thing, its light, its shadow and the muffling of the room behind it, from a table of
  eight curves to lift out: `same-door`, `ease`, `shutness` and `behind` in `stage.score`.
- A house cut shorter: it is six slices, one for each quarter of an hour, which sink one by one and show rooms
  where they were cut: `let-the-light-in`, `house`, `quarters`.
- A table that gets up and becomes a body, 365 times, with no state between frames: row, bead and pin are moved
  in the vertex shader from the row's own numbers and its moment: `your-year-from-the-side`, `MOVE`, `come` and
  `ROWS`.
- A shadow that sharpens as it falls together: the lamp's width hangs on how askew the thing still is, and so
  does the tuning of the hum: `your-year-from-the-side`, `askew` in `take`, `stage.score`.
- Claims that cannot go stale: the page finds the odd nights itself and refuses to draw when they are not the
  ones the words speak of: `your-year-from-the-side`, `line`, `RULE` and `ODD`.
- A loop through an ordinary cut: the last seconds are the opening again on a clock that runs before nought, so
  the last frame meets the first: `your-year-from-the-side`, `now`.
- Things that leave in a wave from the button that was pressed, on sixteenth notes, and are heard from the same
  list: `the-blue-door`, `tick`, `way` and `leaving`; those that stay close ranks: `hung` and `place`.
- A ring put down on china, that runs round on its edge until it lies, and taps from the same turn:
  `written-inside-the-ring`, `settle`, `tilted`.
- One table of sources that is sound, picture and caption at once: `level` in decibels is the length of the
  threads, the figure in the caption and its size in pixels, and the volume and dullness of the voice:
  `everything-but-the-bird`, `SOURCES`, `level`, `label`, and `street` in `stage.score`.
- A song that travels: the list of notes one hears runs outwards over the ground as rings, each as late as it is
  far away: `everything-but-the-bird`, `SONG`, `sung` and the end of `land`.
- One row for each line of a play, who, when, words in syllables, melody, gives the caption, the jump of the
  light and the note at the same moment: `nobody-came`, `SAYS`, `level` and `speak`.
- Music that moves away: the same orchestra crosses from full width into a small loudspeaker while the camera
  steps back, and is switched off with the light: `spent-on-the-servers`, `near` and `far`.
- Tuning a radio: a whistle for each station that sinks to nothing as one reaches it and rises on the other
  side, over hiss and crackle, all sampled from the pointer: `tuned-to-lena`, `stage.score`, `curve` and
  `world_`.
- Questions as a table of words, pictures and frames on a grid of nines, in which a word and a picture never
  change together: `somebody-should`, `ASKED` and `plan`.
- A way in through a letter, with edges that bend and blur, and the first word already standing there:
  `somebody-should`, `ring` and the paper in `FILM`.
- A waiting word that does the work it names: "Finding north", "Placing stars", "Joining them up":
  `say-it-then-turn-it`, `skyAt` and `waiting`.
- A wall of still pictures that is alive: only what moves in a work is drawn over its picture:
  `say-it-then-turn-it`, `MOVES`.
- A dial one can hear: a tick each time the value passes a step, whatever the ease of the hand:
  `say-it-then-turn-it`, `ratchet`.

**Camera**
- A whip that is at full speed after two frames and then lands softly, `x` from 0 to 1:
  `1 - (1 - x ** 1.6) ** 4`.
- A page scrolled by a thumb: each flick takes hold in a twentieth of a second and dies away, and a new
  one may start on top of the last. `u` is seconds since the flick, `long` about .2, `grip` .05:
  `1 - (long * Math.exp(-u / long) - grip * Math.exp(-u / grip)) / (long - grip)`.
- One wide shot cut like three cameras, each a face, a place for it and a zoom: `footnotes`, `cameras`.
- Drive over the caption: stop at each line, creep while it is read, go on to the next:
  `words-gone-by`, `drive`.
- A flat page seen through a real lens, with tilt and shallow focus:
  `marked-transcript`, `camera` and the shader's `main`.
- Pull back for ever: each picture turns out to stand in the middle of a larger one:
  `every-circle`, `nest` and `nested`.
- A whole camera as one list of times and views, cuts included, with `stage.keys`:
  `marked-transcript`, `CAMERA`.
- Pull back evenly from a few letters to the whole picture: `set-in-type`, `camera`.
- A real thin lens over a flat drawing, with things that stand up from it: `fade-by-hand`, `lens`
  and `shoot`.
- A race along a ruler in true millimetres, from 1 mm to 46 m, with everything smeared by as much
  as the camera moves: `drawn-to-scale`, `head`, `view` and `matAt`.
- From a flat chart to a solid one with no cut: the camera steps aside, and an axis that was seen from
  its end comes into view: `downhill`, `view` and `placer`.
- Look along parallel lines, so that every rest is a drawing one could measure, and turn only by
  quarters, on the beat: `dead-straight`, `shot` and `look`.
- A scale that changes in plain sight: a dot leaves the frame first, then the axis runs after it, and one
  formula goes from linear to logarithmic without a jump: `seconds-minutes-hours`, `chart` and `BEND`.
- One drawing for every distance: a parallel view in metres, parts that leave themselves out while small, line,
  grain and hatching that keep their size, and a camera that only slides and zooms: `cut-open`, "The drawing kit" and `fly`.
- In a fast flight the washes go and pale lines stay, and flow back on arrival; that also keeps a dark and light
  drawing under three flashes a second: `cut-open`, `bare`.
- Zoom into a drawing for ever, sharp at every depth, from two sizes of it: `log-of-a-film`, `film`.
- Fly from the whole world into one valley in a single move, the middle going as fast as the scale
  allows, and never quite stopping: `one-valley`, `STOPS` and `camera`.
- Bend a whole picture into another shape with one formula, not a cross-fade: `log-of-a-film`, `frame`.
- Focus that arrives after the camera does: it feels like a hand, and keeps racing small type from flickering:
  `late-edition`, `hunting`.
- The camera steps back as far as what it looks at is long, so a sheet that unfolds stays as wide as the
  picture: `one-sheet`, `shot`.
- From 1 cm to 2 m in one shot: the camera is measured in the size of what it looks at, and the floor has
  noise that gets finer as one comes closer: `one-thing-leads`, `shot` and `grounds`.
- Step back in whole pixels only, and on the beat, so pixel art stays sharp at every distance:
  `one-more-try`, `ZOOM`.
- Over a page full of contrast a glide flickers however slow it is; a jump of five frames with heavy blur does
  not: `since-this-morning`, `look`.
- Something drawn in close-ups where nobody can see it is a drawing, then one step back: `one-cat`, `DAY`, `CALLS` and `VIEW`.
- The camera is always as wide as what has been made so far, so the first stitch and the finished word both
  fill the picture: `effortless`, `shot`.
- The sky as a flat disc with the pole in the middle, so that trails are circles, and a horizon that
  bends as in a dome: `same-five-stars`, `point` and `ground`.
- While the camera hurries, let the drawing go soft and pale, or every dark line that rushes by is a flash:
  `the-rest-is-a-drawing`, `rush`.
- Take something apart across a flat page without tilting the page: look straight down, but stand far to one
  side: `all-this-for-a-button`, `aside` in `stand`.
- One drawing from the whole sheet into a full stop and back, 80,000 times nearer, with nothing swapped: every
  word is placed by itself in double numbers, and a move keeps one point of the sheet still on the screen:
  `read-the-small-print`, `words`, `still` and `camera`.
- A dive through the hole of a letter into a page that has been lying there all along, sharp at every size since
  letter and page are drawn anew for each frame, and level with the screen when it lands: `we-have-your-brand`,
  `HOLE`, `cam` and `slab`.
- A walk round a thing that is flat as a sign at both ends and deep in the middle: low and very far away where
  it has to line up, higher and nearer on the way: `fast-from-here`, `place`.
- One walk as one table, a row for each place where one stands, looks and focuses, and a curve through all of it
  that never stops, so that a dark product shot turns into a garden with no cut; what must not be seen yet is
  left out until the moment something hides it: `warm-at-the-back`, `WALK`, `glide` and `HIDDEN`.
- One move from 15 m to 2.8 km across without a cut: places, widths and angles as points in time, joined by a
  curve that never overshoots, the width by its logarithm so that the climb is even: `ran-it-to-say-it`,
  `glide`, `VIEW` and `camera`.
- A swimming animal from one table of heights and widths and one wave that grows towards the tail, the same
  bones in the shader and in the page, so that a label or the lens can hold on to a point of her skin:
  `for-people-who-count-whales`, `SHAPE`, `pose`, `onHer` and `hold`.
- A shutter inside the shader that stays open longer the faster the camera goes, so that hedges rushing past
  smear and do not flicker, and that stays short round the one thing to look at: `the-way-out`, `place`,
  `shutter` and `lane`.
- From a flat interface to a place in one move: no perspective at all from straight above, a lens only on the
  way down, the sun overhead at first so that nothing throws a shadow, and whatever sticks out of a wall folded
  flat against it: `let-the-light-in`, `camera`, `folded`, `sunAt`.
- From a thing to its shadow in one move: the focus goes to the wall first, the thing goes soft and leaves, and
  distances and widths are moved as logarithms, so a pull back from a page of figures has an even speed:
  `your-year-from-the-side`, `camera`.
- A camera that travels over print and shadow blinks more than three times a second in `check`. Keep the carried
  thing still in the picture, open the lens as it rises, and let a small cloud take the window's bars away for
  the journey: `kept-like-flowers`, `VIEW`, `lensAt`, `cloud`.
- Black bars that turn out to be a card with a slot: slot, distance and lens are chosen so that it fits the
  frame exactly, and a shifted lens keeps the horizon low without tilting: `spent-on-the-servers`, `shift`,
  `glass` and `shot`.
- One camera for a whole product film: a list of rests (`VIEWS`: from, to, where, how wide) and one path between
  them that rises, travels and sinks: `say-it-then-turn-it`, `view` and `fly`.
- A wall that is the logo: the windows stand on a shelf that is there all the time and only comes into the
  picture when one is far enough away: `say-it-then-turn-it`, `MARK`, `STAND` and `wall`.
- Go from very near to very far without a cut: the brightest edge of the one picture is already an edge of the other.
  What lies outside it goes dark first, what lies inside is lost last: `up-again`, `into`.
- Shots of unlike making, traced, drawn flat and painted, are one reel once they share focus, halo, grain, dust and an unsteady
  gate: `up-again`, `CAMERA`.

**Type**
- An alphabet of a few strokes per letter, scratched over and over and never the same twice, which
  a pencil in the picture can write too: `the-next-word`, `HAND`, `write` and `scratch`.
- Capitals printed twice and slipped, with scratches through them: `the-next-word`, `caps`.
- Captions that break themselves where a sentence breathes, from the words alone, hardly ever after
  "the" and with two even lines: `footnotes`, `cut` and `lines`.
- Words folded by mirrors that open until they can be read: `kaleidoscope`, `fold` and `pane`.
- Text and formulas written letter by letter, outline first and then ink: `log-of-a-film`, `write`.
- Letters that lie on the land while the camera moves, or float just above it with a shadow so that they
  stay readable: `one-valley`, `write` and `cut`; the ground under them gets quieter by itself, `calm`.
- A caret that writes, a line dragged in by its frame, a word selected and typed over:
  `cursors-at-work`, `strike`, `drags` and `slot`.
- Drawings that draw themselves, part after part, the line first and then its colour, from plain SVG shapes:
  `cursors-at-work`, `ART` and `draw`.
- Large letters for a grid of cells, where two columns are as wide as one row is high:
  `plain-characters`, `LETTERS` and `title`.
- Letters set round a dot that keeps its place and size, so thin weights come out huge:
  `one-dot`, `many` and `DOTS`.
- A line that grows away from a caret which never moves: `one-dot`, `before` and `typing`.
- A word printed twice, in two colours that slide together and turn dark as they meet:
  `two-inks`, `register`.
- Letters with no font, each a list of corners, cut anew every time: `open-secret`, `LETTERS` and
  `word`.
- Letters as ways from pin to pin, wound in thread and let go again: `one-thread`, `A` and `run`.
- Lines that all fill the width, each in the size that takes, with even gaps between the ink:
  `second-draft`, `fits` and `stack`.
- A bar that strikes a word out, stands up as the caret and writes the next one: `second-draft`,
  `through` and `pull`.
- Words that change colour exactly where another shape passes under them: `second-draft`, `put`.
- Words painted on asphalt, stretched as road letters are, worn, and smeared by the speed: grey before,
  amber while said, grey again after: `words-gone-by`, `rowOf` and the shader.
- A sign of lamps, five by seven to a letter: `words-gone-by`, `DOTS` and `lamps`.
- Fill any box using the font's width axis: `loud-tiles`, `fill`.
- Words of the caption that wear the live colour of the thing they name: `downhill`, `captions`.
- A word stretched to fill its band, so that the lettering shows what the scale does:
  `seconds-minutes-hours`, `band`.
- Letters driven by the sound itself, a little before and after each one is said:
  `voice-weight`, `level`, `melody` and `swell`.
- Letters wider the longer they are held and higher the higher they are sung: `one-thread`, where `s.x` and `y`
  are set. One dying curve for the note and for its string: `ring`.
- A line that takes most of the room while it is said, and gives it up after:
  `voice-weight`, `share`.
- Letters that look cut out by hand, from any heavy font: `sliced-titles`, `set`.
- Drawn figures that walk, bow and panic: a few centre-line paths each, painted three times a little differently so that the
  lines shiver, then only moved, turned and squashed: `that-was-hrs`, `thrice` and `act`.
- Captions broken by cost: even lines, none that ends on a leaning word, a comma as a gift: `that-was-hrs`, `best`.
- Handwriting with no font, from centre lines and a bristle nib: `marker-notes`,
  `strokes` and `pull`.
- One map of distances from the edge of each letter gives the metal face, its slopes, the dent in the paper
  and the rim of ink: `now-here`, `bake` and `high`.
- Name a sound once in brackets, then let the noise itself be the caption (mmmm, tk), where it comes from:
  `lit-by-sound`, `NAMES`.
- A whole joined-up alphabet, one line per letter, written at the pace of the voice, its size from the
  loudness and its rise from the pitch: `spinning-a-yarn`, `HAND` and `tune`.
- Wood type that fills its line by being wide or narrow, each word from whatever case fits, printed with worn
  faces over a sheet of stray letters: `five-more-minutes`, `TYPE`, `set` and `print`.
- A printed sign that comes alive with nothing swapped: seen from above with its wings shut, a moth is only its body, and
  the body is the letter: `moths-of-the-page`, `flight` and `moth`.
- One sentence that holds others: each letter folds down its middle, and a phrase is only a list of the
  letters left open: `one-sheet`, `PHRASES`, `angle` and `stands`.
- Letters that are buildings, drawn on a flat sheet and cut out where nothing is drawn: `pop-up-book`,
  `word`, `inside` and `cut`.
- A word that is another word when it is turned over, ME and WE, as a magnet with two poles: `turn-it-over`,
  `magnets`.
- A hand of its own: each sign a few points, joined softly and never twice the same; the scrape of the chalk
  is made from the same points: `still-on-the-board`, `HAND`, `written` and `stage.score`.
- Letters without grey edges, on whole dots, as screens had them: `not-responding`, `print`.
- Letters built from stems and bars, so that they can be pulled as wide as the text between them and shut again
  by folding the paper: `when-you-have-said-it`, `letter` and `pull`.
- A page laid out word by word for any width, twice, and each word sent from its place in one layout to its
  place in the other, so a line can break anew without a cut: `true-as-you-read`, `look`.
- A line under each word as long as the word lasts, so that an um can be seen: `leaving-out-leaving`.
- A word sewn thread by thread, and unpicked by counting the same list backwards: `effortless`, `madeAt`.
- A copy of a copy of a copy: each one is made from the one before, larger, harder and with its dirt:
  `worse-and-better`, `machine` and `copied`.
- A printed card changed by hand: strips of other paper, a little crooked, over the words that had
  to go: `only-the-cards`, `board`.
- Handwriting that is a voice: a phrase is one line with a time, a width and a direction at every point, and
  `voice` says how hard the brush is pressed: `one-breath`, `SAID`, `HAND` and `STROKES`.
- Text that is honestly a line from far off, with as much ink in it as its letters hold, so nothing jumps when
  it turns into words: `read-the-small-print`, `MASS`, `hairline` and `along`.
- Any material on any letter: a look gets a letter that can only be filled and stroked, from a font or from a
  path, so blackletter from a broad pen, tape, brush, foil, cut paper and halftone all take the same alphabet:
  `we-have-your-brand`, `STUFF`, `printed`, `drawn`, `BONES` and `NIB`.
- One solid that is two words: each piece is what two letters share, one pushed through from the front and one
  from the side, and the page proves that it is in one piece and shows both letters whole; a word with fewer
  letters uses one of them twice: `fast-from-here`, `LETTERS`, `away`, `PAIRS` and `solid`.
- Handwriting from a few points a letter, which can be written stroke by stroke: `the-fan-in-the-basement`,
  `PEN`, `penned`, `ink`.
- Words painted on a road: letters come round the bend one by one, light up as they slow, and drive away again:
  `one-ring-each`, `ROAD`, `walked`, `painted`.
- Words for several voices from one table of places and moments, printed on two canvases with one ink to a
  colour channel, sharp at any distance of the camera: `four-at-once`, `SAID` and `plates`; a child's felt pen,
  letter by letter: `HAND`.
- A word hidden in a town: the strokes are laid first, as avenues that go on past the end of the letter, and
  river, ring, quarters and side streets are grown round them: `ran-it-to-say-it`, `LEGS`, `plan` and `town`;
  when it is whole its line gets nearly three times as wide and the lens closes by more than a stop (`whole`, `dim`).
- One word in the line is the thing itself: "it" slides out with the parcel, falls with it, turns over with it:
  `two-shapes-forty-verbs`, `it` in `VERBS`, and `set`.
- Any line of type flows into any other, whatever the script: both are kept as distances to their edges, and
  these are mixed in a wave from the side where one begins to read; for Arabic and Thai too, where letters
  cannot be taken one by one: `it-fits-in-finnish`, `field` and `flow`.
- Columns justified as a compositor would, all ways to break a paragraph weighed at once, with places where a
  word may be broken: `as-advertised-in-1974`, `justify`, `column` and `COLUMNS`.
- A stage for words: one table with every phrase, the group it leaves with and its part in it, another with when
  each group goes and how, and manners of one or two lines each, a bow made of slant, a line that bends into a
  wheel, a load that sags between two short words: `ninety-four-words`, `MAIL`, `GROUPS`, `MANNERS`.
- Text that sets itself again at the largest size that fits each time words have gone, first as a full block
  with its commas hanging outside, later with an even right edge: `ninety-four-words`, `lay` and `SETTINGS`.
- Handwritings that are different people and not one font leaned over: each letter a few points on the way of
  the pen, joined to the next or not, the t crossed when the word is done, no two alike, slower in bends:
  `a-postcard-to-your-doctor`, `SENDER`, `SORTER`, `PORTER`, `DEPOT`, `spell` and `timed`; a doctor's hand from
  chance: `scrawl`.
- Ten figures drawn for this page, as a table of ten paths that SVG and canvas take as they are, with one rule
  of weight, one width and what is round a little taller: `ten-figures`, `FIGURES`; and a line of words that
  takes its figures from there: `words`.
- A broad-pen alphabet with no font: a letter is only the way the middle of the nib goes, 26 small letters,
  figures and brackets in five to ten points each, and a nib held at 40 degrees makes thick, thin and diamonds
  by itself; it can stop in the middle of a stroke: `herein-is-the-api`, `HAND`, `edge` and `write`; painted
  capitals from stems and bows: `BUILT`.
- Nine sign painters from the fonts of the Mac, each shop with its own board, colours and hand:
  `let-the-light-in`, `signed`.
- A name bent from one rod of red glass, seen only as its shadow: `your-year-from-the-side`, `NAME`, `curve`,
  `wire` and `onWire`.
- A pen that writes any typeface, stroke by stroke: each letter is flooded from its first corner as water would
  run through it, and the pen rides on the front of the flood: `written-inside-the-ring`, `engraved` (`path`)
  and `pen`.
- A word inside a thing and not on it: petals and leaves are drawn in their own terms, along and across, so
  words, pictures and creases bend with them, and a stalk writes a whole sentence before it comes into ear:
  `kept-like-flowers`, `petal`, `words`, `grass`.
- Six speakers nobody can mix up: each has a colour that is its light and its words, its own cut of one
  typeface, its own instrument, and a pole that stands on it and holds its words like a flag, found through the
  camera in every shot: `nobody-came`, `CROWD`, `SAYS`, `poleOf` and `say`; on mute there are bars for words and
  no voice.
- Words that glide with a slow camera: Chrome sets level type on whole pixels from top to bottom, whatever
  number one gives; a turn of a thousandth, less than a pixel of slant, sets it between them: `nobody-came`,
  `drift`.
- Words that are only as legible as the reception: one number, how far the pointer is from the station, doubles,
  smears, tears and cuts any picture of words, while hiss, whistle and tuning eye follow from the same place of
  the pointer: `tuned-to-lena`, `tuned` and `heard`.
- Last words that do what they mean: `somebody-should`, `drips`, `runsOver` (the run of milk takes the word with
  it), `passed`, `twoHalves`, `madeOut`, `ripens`, `forgotten`, `tornPast`.
- One word turning into another, or getting fat, by distance to its edge: `somebody-should`, `field` and
  `poured`.
- A name whose own letter is the pen, each letter being two small things before it is a letter:
  `somebody-should`, `named`, `FIRST` and `ICONS`.
- An o pulled open into brackets round a line: `somebody-should`, `brackets` and `label`.
- An app drawn flat, then filmed on a phone that stands in a photograph, with its lean, its shadow and the film's grain:
  `somebody-did`, `SCREEN`, `filmed` and `phone`.
- Type that glides in a zoom: laid out once at 50 px and enlarged with a lean of 1 in 20,000:
  `say-it-then-turn-it`, `text`.
- A headline that is really set again while its size is dragged: `say-it-then-turn-it`, `heading` and `wrap`.
- A word that starts too large to read and ends as a label, in seven pictures, most of the way in the first two:
  `up-again`, `HITS` and `LANDS`.

**Footage**
- Words that lie on a wall, a sign or a page in the shot: take four points of the flat text and where they
  are in the picture. What comes back is a 3x3, rows first; `oc track` says how the four move.
  ```js
  function plane(from, to) {
    const A = from.flatMap(([x, y], i) => { const [u, v] = to[i];
      return [[x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]]; });
    for (let i = 0; i < 8; i++) {
      let p = i; for (let r = i; r < 8; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
      [A[i], A[p]] = [A[p], A[i]];
      for (let r = 0; r < 8; r++) if (r !== i) { const k = A[r][i] / A[i][i];
        for (let c = i; c < 9; c++) A[r][c] -= k * A[i][c]; }
    }
    return [...A.map((r, i) => r[8] / r[i]), 1];
  }
  ```
- Lay moments of a still camera over each other to see behind people, and hatch what none of
  them shows, so that a guess never passes for a picture: `visual-evidence`, `wall` and `never`.
- Turn everything but the evidence grey, pale and dark, and take its light along as the
  camera goes in: `visual-evidence`, `spot`.
- A strip that is the whole footage from end to end, where every jump in time is a distance:
  `visual-evidence`, `strip` and `measure`.
- Stick words to one thing that moves, under the hands that pass: `worn-words`,
  `cloth`, with `oc track --on`.
- Footage as a poster in three flat colours: `sliced-titles`, `poster`.
- A picture made of letters whose weight is its light: `set-in-type`, `set`.
- Change the light on people and room together: `racing-clock`, `daylight`.
- Hide a shaky cut-out: average it over time, blur it wide, use it as light:
  `marker-notes`, `#lit`.
- Let a bright word's light spill over the edge of the person: `hero-behind`, `rim`.
- Blur a room with no dark halo around the person: `quiet-pages`, the script.
- Footage inside letters on any flat colour: `loud-tiles`, `#video` and `#wall`.
- A wall of small pictures that turns out to be one large one: `every-circle`, `tiles`.
- Small footage made two and a half times as big without blocks or steps: `words-gone-by`, `shot`.
- Voices kept 10 dB over music and noise that step back for every word: `words-gone-by`, `level` and `bed`.
- Crop footage into a tile: `loud-tiles`, `data-view`; `quiet-pages`, `data-crop`.

**Light and material**
- A small ray tracer with a real lens, looking at photographs: paper with height and holes, thin focus and soft
  shadows from 28 rays a point: `the-next-word`, `shoot`. Its blade, needle and pencil are cut-outs that turn to the
  lens, and once more to the lamp for their shadow: `stand`.
- A film negative after the drawing: tone, words burnt in, the picture printed darker around
  them, scratches that drag a word upwards: `the-next-word`, `develop`.
- Pictures of unlike things that share one line, so that every cut keeps it: trace the edge in each photograph, fit a
  circle and lay it again on one curve: `one-horizon`, `bent`; and what lives in them, on the same film: `life` and `put`.
- Shoot the whole frame, words too, on film: shallow focus, red glow round the
  lights, grain that is strongest in the mid-tones: `one-horizon`, `film`.
- Three coloured lights on a whole shot, one of them passing by: `after-midnight`, `left`, `right` and `pass`.
- Any drawing, picture or footage in characters, each chosen because its strokes fall where the picture's
  do: `plain-characters`, `picture`.
- A sea made of lines of text, which heave by whole rows and hide what is behind them, and light that falls
  on words without making them unreadable: `plain-characters`, `water` and `words`.
- A house that cannot be, lit for real: what hides what is a list by hand, and shadows see only the possible half
  of it on either side: `the-day-goes-down`, `ORDER` and `trace`.
- Soft shadows without dots: the rays of a pixel spread evenly instead of thrown like dice: `the-day-goes-down`, `even`.
- Plaster that low sun finds, with chipped edges, dust in the corners and paint that misses, and windows with a sill and
  a depth that shade themselves: `the-day-goes-down`, `height`, `edges` and `shut`.
- A moving thing blurred at no cost, by giving each ray of a pixel its own moment: `the-day-goes-down`, `balls`.
- Cut paper with real thickness: the pile drawn once as colour, once as height:
  `sliced-titles`, `paper` and `rostrum`.
- One relief of tooth, glue ripples and folds shared by every scrap: `paper-collage`, `relief`.
- A magazine page: shade at the fold, type showing through, fine screens: `quiet-pages`, `.sheet`.
- Paint as a map of thickness and wetness, so that strokes shine wet and dull as they
  dry: `marker-notes`, `paint`.
- Letters that are part of the place, not on it: linen boards shaded by the window bars
  (`hero-behind`), and concrete with a wet foot and foam (`out-of-the-sea`).
- Another place behind a window: signs and passing lights for the glass, the bars left as they are, the
  person cut out moment by moment inside the smear: `after-midnight`, `street`.
- A fixed mesh over digits that race, which puts them behind glass: `racing-clock`.
- Mirrors that dim, slip and ghost at every turn: `kaleidoscope`, `through` and `seen`. One photographed beetle that
  walks: each leg is cut out by a rectangle and swings about its hip: `LEGS`.
- Black and white where one ink keeps its colour, told from skin by how much violet it has for its
  brightness: `to-do`, `violet` in the shader. The picture goes darker while words are on it: `dim`.
- A felt pen of forty hairs, each running dry by itself: `to-do`, `pen`.
- Two printing plates, multiplied only at the end, so type can cross any shape and still be read:
  `two-inks`, `plate` and `bare`.
- One room at night, at dawn and at sunrise, three pictures of the same place, added as light along any curve; haze in
  the beam, and lamps that turn redder as they are dimmed: `fade-by-hand`, `SET`.
- Lamps that switch on and light the wall around them: `signs-in-the-room`, `lamp`
  and `shine`.
- Ink on cloth, with the folds and the lamp on it: `worn-words`, the shader. One
  word that melts into the next: blur both, add them, cut hard, `print`.
- Typing, highlighter, pencil and black marker on paper: `marked-transcript`,
  `type`, `mark` and the shader's `desk`.
- A source shown whole, then out of focus behind the one line that matters, with a highlighter
  that runs on over the line break, in CSS alone: `footnotes`, `.sheet` and `mark`.
- Two documents compared with no words: the same mark on both, joined by a string of dots that
  finds its ends by itself: `drawn-to-scale`, `link`, `swipe` and `string`.
- Solid things from flat pictures laid on three faces, shaded with printed dots: `drawn-to-scale`,
  `face`, `screen` and `machine`.
- Thousands of small drawings that never run to grey: a printed one up close gives way to one of
  flat paper: `drawn-to-scale`, `near` and `far`.
- Photocopied paper baked once and shared by every sheet: `drawn-to-scale`, `dust`.
- Real mountains from free elevation files, read in the page, seen through a lens and lit low:
  `one-valley`, `heights`, `high` and `seen`.
- Ink that sits in the tooth of the paper, folds in the sheet, contours and lines that follow a coast:
  `one-valley`, `SHADER`.
- A product drawn by code, from solids with bevels, holes, print and true soft shadows:
  `dead-straight`, `map` and `look`. The same solids, pulled apart by one distance: `PULLED`.
- A curved glass surface, rings and rim sharp at any size, from one equation for each pixel; drawings can
  go under it: `downhill`, `room` and `below`.
- Things that arrive closed and are sawn open, cut faces yellow with slanting lines: `cut-open`, `shut` and `box`.
- Watercolour and an unsteady pen over any flat drawing, fixed to the sheet through a deep zoom: `cut-open`, "On paper".
- Letters reflected in moving water: `out-of-the-sea`, `mirror`.
- Torn paper and scissor outlines: `paper-collage`, `tear` and `snip`.
- Flat shapes cut by hand, no two copies alike, with grain that goes along, a pale edge and real
  holes: `open-secret`, `cut`, `lay` and `hole`.
- The blur of a swinging string worked out in one go instead of sampled: `one-thread`, `pile`.
- Glossy lines that grow along any route: straight pieces and round corners with a running length, cut off where the
  end has got to, with colour, edge and shadow all from one distance: `mind-the-gap`, `pieces` and `enamel`.
- Old enamel: colour as glass over white, deep where it lies thick; one tile of orange peel that breaks up what it
  mirrors; scratches, chips, rust and dirt drawn once, before the first frame: `mind-the-gap`, `glass`, `worn` and `marks`.
- Two grains, the negative's held with its picture and the print's new in every frame: `after-midnight`,
  the end of the shader.
- A sheet that is peeled off round a curl, with its printed side coming into view: `now-here`, `page` and
  `peeling`.
- Blur, focus and soft shadow in one go: many plain pictures of one frame, each from its own point of the
  lens, the lamp and the moment, added up: `now-here`, `PASSES`.
- One list of letters, printed and cast: the ink on the paper and the raised metal, back to front, come from
  the same plan, so they cannot disagree: `late-edition`, `plan`, `print` and `forme`.
- One photograph of a surface gives colour, shine and roughness at once, its own light divided out first; and a press
  picture in three layers, town, cloud and moon, turned into a coarse halftone on paper and in copper: `late-edition`, `photo` and `dots`.
- Paper that turns over and folds, as one line of points with a length that never changes: `late-edition`,
  `leaf` and `fold`.
- A photographed room that any sound can light: if camera and room stand still, one picture for each lamp alone, and
  every frame is their sum: `lit-by-sound`, `show` and `worth`. The lamps were worked out in Blender on plain boxes that fit
  the photograph: its `room.py`. Kept as the fourth root of the light, or the file loses what is nearly black.
- Ink without a simulation: three million grains, each with a place in a letter, carried along one flow
  forwards or backwards from the moment they are the word, and only counted: `said`, `FLOW`, `adrift` and
  `develop`.
- Wool yarn along any line: three plies, fibres and loose hairs in one shader, with round bends and a
  shadow that never doubles: `spinning-a-yarn`, `yarn` and `lay`.
- A low sun over a photographed wall: its own sun is taken out first, by dividing the picture by a soft copy of itself,
  and put back only where the page has sun, so drawn shadows lie on it; bills pasted on it take the shape of the
  bricks beneath: `five-more-minutes`, `relief` and `paste`.
- Words made by light alone: holes in a shadow, so that they lie on whatever is behind and need no
  colour of their own: `five-more-minutes`, `answers`.
- A surface covered from the edge inwards in rows of its own sign, like tiles, and a first shot close enough to see it:
  `moths-of-the-page`, `scaled`.
- Real fur on any letter: tufts cut out of one picture, laid from tail to head along the slope and dyed last:
  `moths-of-the-page`, `cutter` and `body`.
- A day that goes across one flat object, as window light with a colour for each hour: `home-is-delayed`, `LIGHT`.
- A pop-up that folds as paper does: one angle for each leaf, and what is glued between two leaves stays
  parallel to both: `pop-up-book`, `leaf` and `sheets`.
- Wax that glows from inside, because every point is lit by its distance from the flame and red light reaches
  farthest, and a flame with no surface, added up along the way through it: `candle-clock`, `waxLight` and `fire`.
- Iron filings: the field of 150 poles along the letters, and noise smeared along that field, gives the
  threads and where each filing lies: `turn-it-over`, `field` and `lines`.
- A folded sheet as four boards met by hand-written rays, whose fold glows in its own colour because the light
  is carried on from paper to paper: `when-you-have-said-it`.
- Old things from one shader: each material is painted once, as colour and gloss and as the way it leans, with its own
  history (milling, cuts beside the slot, rust where the tape never rubbed): `leaving-out-leaving`, `STUFF` and `OLD`.
- A plain painted wall that is not empty: trowel, roller, a filled hole, and the darker patch where an older notice
  hung: `when-you-have-said-it`, `wallOf`.
- Small lamps with a filament that warms in .05 s and cools in .16, each a real source over grained metal:
  `only-the-code-knew`, `panel`.
- One function that prints a shape a little beside its black line with dots for shade, or as ink alone, or as blue
  pencil, so that a panel can be drawn, inked and printed from the same code: `since-this-morning`, `S`.
- Words as a slide in a lamp: one picture makes the shadows on the table, the light on the cup and the shafts in the
  air over each letter, in a small path tracer that needs few rays (`stage.rays`): `she-would-know`, `gobo`, `thrown`
  and `ray`.
- A hand and pen seen only as their shadow, sharp at the nib and softer the higher it is: `she-would-know`, `hands`.
- A painted table top that a lamp rakes: one still picture that holds how pale it is and which way it slopes, sent to
  the graphics card once and lit anew on every frame: `she-would-know`, `wood` and `table`. A folded sheet that stands off
  the table and shades it: `lift` and `letter`.
- The lamps go down for a big camera move, so that one lit thing is seen first and a hundred white sheets do not flicker
  past: `one-cat`, `lit`.
- Wool with two strands, hairs and a shadow beside it, and what it does when it is pulled off its pins: `one-cat`, `knit` and `path`.
- Bedclothes with real folds, from threads a little too long for the bed, over a duvet with hills; slept-in creases;
  linen whose weave shows where the lamp rakes it: `are-you-up`, `sheet`, `crease`, `linen` and `rake`.
- Thumb marks, dust and a window on dark glass, seen only where light meets them: `are-you-up`, `touched` and `mirror`.
- A screen as the only lamp in a room, in any colour, with soft shadows, at the price of adding up seven
  pictures: `are-you-up`, `seen`.
- A photographed machine taken apart into pieces and posed by the page, whose own picture is its shadow when the light
  behind it goes on: `same-five-stars`, `machine`.
- A street that wakes up window by window: photograph the houses with all lamps on, number the lit windows in a second
  picture, and let the page decide when each one lights: `same-five-stars`, `row` and `wake`.
- Every point asks whether it is under water, and that one answer sets light, colour and letters:
  glass in the sea, ink in the air: `late-for-lunch`, `shore` and `sea`.
- An animal you can see through: its skin shines at the edge, and the ray goes on and gathers what
  is inside: `late-for-lunch`, `skin` and `her`.
- Paper figures with pins in their joints, moved on every second frame, with the light coming
  through what is cut out: `only-the-cards`, `limb` and `cut`.
- Ink that knows when it came: the picture of the strokes keeps amount and time, so wet ink shows the window
  and dry ink has crept into the paper: `one-breath`, `foot`, `inked` and `paper`.
- One drawing in two worlds: the same code runs twice a frame, once in colour, once in red for lines and green for
  tone, and a shader makes graphite of the second and lets the first in along its hatching: `the-rest-is-a-drawing`, `sheet`.
- Photographs of sixteen things that share one hole: fit a circle to each hole and each rim, and move everything between
  along its ray: `every-circle`, `film`.
- A flat cut-out with depth: a second picture says how far each point is from the edge, so a photographed clock has sides
  and throws its own shadow: `open-at-nine`, `edge` and `clockAt`.
- Letters painted on a window let no light through, so they lie as shadows on all that is behind,
  and move with the sun: `open-at-nine`, `pane` and `reach`.
- Corners that are dark because little sky gets into them: each of a frame's 16 passes also asks one other
  part of the sky with a shadow picture of its own: `pop-up-book` and `one-thing-leads`, `DOME`
  and `open_`.
- Brushed paint that has come off along the edges, down to primer and wood: `one-thing-leads`, `brushed` and
  `chip`. Print on card, with dots from a stiff brush and a cut edge that turns over: `pop-up-book`, `dots`
  and `lean`.
- Wet paint that is laid and not painted: a stroke is some hundred lanes with a load each, which scrape up what
  lies there, stir it in and leave some, so streaks and the green that trails on after the blue come by
  themselves: `blue-and-yellow`, `lay`; light, shadows and a window mirrored in the wet: `LIT`, `room`.
- Two colours mixed as paint mixes, from 16 bands of light, the same in the shader and in the figures shown:
  `blue-and-yellow`, `paint`, `mixed` and `body`.
- Sharp surface grain under `stage.rays`: light is smoothed there and paint is not, so how much more light each
  grain takes goes into the paint; and a window that is asked for by name leaves no black specks: `ray` ("The
  grain of a surface") and `window`.
- One table for the thing, its labels and its pressed state, drawn twice in one pass: once as a browser paints
  it, once as objects under a lamp, with one number between the two: `all-this-for-a-button`, `LAYERS`, `ray`
  and `studio`.
- Thin sheets, wires and slabs one above the other, without a scene to search: each ray only goes down the list,
  and the same list gives shadow, bounce and mirror: `all-this-for-a-button`, `shape` and `above`.
- One landscape drawn twice, once as the eye sees it and once as a small map of all directions, and the map
  lights the room, so table, glass and curtain follow every cutting, lamp and sunset by themselves:
  `in-the-tunnel`, `LAND`, `far_` and `falls`.
- Words on a screen inside a traced picture that stay sharp: the tracer leaves the screen white, and the words
  are printed over it afterwards through the same lens and shutter: `in-the-tunnel`, `face`.
- A bowl of water that is really bent light, without noise: one rule finds the next surface, one bends the ray
  there or throws it back, so the window upside down, the fish twice and the mirror under the water happen by
  themselves: `the-goldfish-remembers`, `next`, `cross_` and `seen`.
- The bright net that glass throws on a table, made from half a million grains of sun sent through it, each
  drawn as large as it has been spread, with the shadow of what swims in it: `the-goldfish-remembers`, `sow` and
  `fall`.
- An animal described once, lying straight, and bent afterwards: body, scales and thin fins all follow one line:
  `the-goldfish-remembers`, `along`, `sway`, `slates` and `fin`.
- Paper with a tooth and threads for every distance, counted from the point the camera goes to; a banknote
  rosette from one line of sines; engraved letters with a cut shadow: `read-the-small-print`, `tooth`, `cotton`,
  `cords` and `engraved`.
- One map of pen strokes that becomes any way of writing: for each dot how far it is from the edge of the line,
  how hard it was pressed and how far the ink had come; from that come graphite on the tooth of paper, creeping
  iron-gall ink that runs dry, a groove with a burr in wax and a gash in clay: `further-back`, `trace` and
  `STUFF`.
- A typewriter that hits each letter by itself, through the weave of its ribbon, with the mistake still under
  the correction: `further-back`, `typed`. A tube screen dot by dot, with shades made of a chequer: `tube`.
- Sun through leaves that is worked out and not drawn: the uncovered part of the sun is 288 small suns, each
  sends a ray through gaps at two heights and one twig, so round spots, crescents and shadows sharp one way only
  come by themselves: `totality`, `sun`, `canopy` and `DAPPLE`.
- A dark mode without a cut or an inversion: the page is light on paint plus a page that shines by itself and
  always did, and an eye that opens as the light goes brings it out: `totality`, `SHOW`, `opened`, `DAY` and
  `LIT`.
- Concrete that keeps the boards it was poured between, with fins, air holes, rain and a red foot, and troweled
  plaster beside it that colours its shade: `fast-from-here`, `poured`, `render` and `ground`.
- Heavy twill, thin shirting and woven labels from the rule by which their threads cross, with letters sampled
  once for each crossing, so that type is really woven: `made-to-measure`, `twill`, `plain` and `label`; chalk
  that stays on the ridges and letters sewn in slanting threads: the shader's `main` in `CLOTH`.
- Stitches that go through the cloth by themselves: each is an arch of yarn that starts and ends below the
  surface, leaves a dimple where it goes in, and is loose until the thread has been pulled on:
  `made-to-measure`, `stitch`, `seam` and `DIMPLES`.
- Rooms that look filmed, from one kit: solids made of formulas, lit by rays sent by chance, gathered once at
  half size, cleaned of hot specks and kept: `the-fan-in-the-basement`, `TRACE`, `bake`, `CLEAN`.
- One film stock over old and new alike, words included, which is what holds a montage of unlike things
  together: `the-fan-in-the-basement`, `FILM`.
- An aerial photograph out of drawings: how pale, how high, and one low sun; bare branches, rails and wires,
  which a map of heights would turn into curtains, are drawn where their shadows fall; then the far lens, haze
  and bloom: `the-fan-in-the-basement`, `survey`, `shade`, `ABOVE`, `FAROFF`.
- Heavy light in eight tiles with one dot read back after each, so that the card is never busy for long and is
  not taken away: `the-fan-in-the-basement`, `handful`.
- A sock knitted from some thirty numbers, stitch by stitch, with ribs, heel, toe, stripes, dots, diamonds and
  little figures, sharp from the whole field down to one thread because nothing is kept as a picture:
  `the-other-sock`, `lie`, `stitch`, `dyed` and `height`.
- A woven name tape, letters built up thread by thread and sewn on by hand: `the-other-sock`, `tape`.
- A record from full frame to a thumbnail in one shader: marbled vinyl at two depths, grooves with stretched
  light whose bow-tie stands still while the disc turns, and grooves finer than a pixel that become their own
  average: `one-ring-each`, `vinyl`, `folded`, `record`.
- Cut vinyl under an open lens: each groove a V with one wall in the light, and every point looked at from 36
  places on the lens, so the blur is depth and not a filter; dust, and names scratched into the run-out:
  `one-ring-each`, `near`.
- Overprinted inks under any lamp, counted in 31 bands of light, so that an ink vanishes in its own colour,
  overlaps come out true, and white light can be pulled apart into three pools: `four-at-once`, `INK`, `LAMP`,
  `force` and `pool`; a pen that eats only black light and gives it back in green: `eaten`.
- Ink pulled over the tooth of the paper in the time a word is spoken, tips first, then the hollows, wet for a
  moment: `four-at-once`, `plates` and `dry` in the shader.
- Plants under traced light: 1,600 leaflets, stalks and fruits sorted anew each frame into boxes in a texture; a
  leaflet is a bent sheet cut out by a drawn outline, a tomato one formula with shoulders, ribs and a hollow
  that a ray walks up to, with red light going farthest under its skin: `warm-at-the-back`, `leaf`, `tomato`,
  `build` and `seen`.
- Steamed glass: the garden behind it far out of focus, but sharp where a drop has run and upside down in the
  drops that sit; and a roof whose snow has gone where the warm air rises: `warm-at-the-back`, `pane`, `runs`
  and `roof`.
- Twenty-five thousand street lamps that do not flicker from far off: each is poured once into a map of the
  ground, whose smaller copies light walls, trees, haze and cloud, and a lamp smaller than a pixel gets fainter
  and not smaller: `ran-it-to-say-it`, `survey`, `lamps` and `sparks`.
- One pane that writes any word in steam, frost, drops or sunlight: the strokes become one picture of numbers
  (how far to the edge, when, across, along), and all four materials read the same one: `one-word-a-day`,
  `write`, `field` and `how` in `PANE`.
- Water with no state between frames: the life of each drop is written down first, soft spots are added up so
  that drops flow together, and a drop shows the street upside down in it: `one-word-a-day`, `rain`, `drips`,
  `beads`, `water` and `lens`.
- Frost that grows needle by needle at sixty degrees, from one picture of how thick and one of when:
  `one-word-a-day`, `frost`.
- A bright view filmed from a dim room: everything outside far out of focus, each glint a disc as wide as the
  blur and cut towards the corners, the sun falling in past the phone, the glow running over the frame:
  `one-word-a-day`, `glints`, `DISCS`, `sun` in `SILL` and `spill` in `CAMERA`.
- One place in four weathers, close enough to fade into each other: one generated photograph, and every other ordered
  as a change to it; things on the sill ordered in even white light and lit by the page: `one-word-a-day`,
  `STREET` and `relit`.
- Focus, soft shadows, dark hollows and motion blur in one go, without a ray: a frame is 64 plain pictures (128
  where the blur is wide) of a net laid over each other, each from another point of the lens, the window, the
  room and the shutter: `snail-on-the-loading-bar`, `take`.
- the shadow map also says how deep a point lies behind the skin, so thin edges and feelers glow and thick parts
  do not: `snail-on-the-loading-bar`, `behind` and `mats.body`.
- An animal from a formula: a distance is made into a net once (`body`, `skin`), bent on the graphics card
  (`bend`), and covered with skin cells kept as slopes, so they stay round however near one goes (`cells`); a
  shell that winds and grows, with bands, growth lines and a worn tip (`shell`, `mats.shell`):
  `snail-on-the-loading-bar`.
- A living body out of points: they are laid on the grids of her skin in an order in which any first part is
  even, and each wakes only when enough light falls on it, so the light is drawn by how many are awake; behind
  them the dark skin itself, so that nothing shines through: `for-people-who-count-whales`, `scatter`, `awake`
  in `POINTS` and `SKIN`.
- Light bent by waves, as bright lines on a back: where the surface is a lens, one over how far it spreads the
  light, with no picture and in a loop: `for-people-who-count-whales`, `web`.
- Words, squares and ripples of light from one net of small panes that waves throw about; a pane that is
  squeezed is brighter, so light off water, with its bright seams, comes by itself, and still water can be read:
  `nothing-is-on-fire`, `WATER`, `LANDS` and `pass`.
- Projected light that bends over a relief by as much as the relief stands out, for words, windows and
  headlights alike: `nothing-is-on-fire`, `look` (`to`, `shade`).
- Old stucco from one drawing of heights, softened as nine coats of paint soften it, with what each point sees
  of the window worked out once at the start: `nothing-is-on-fire`, `ROSE` and `SEEN`.
- Old gloss paint that chips in rings: one noise cut at four heights gives four coats and the iron under them,
  and the drops of rain on it are dark towards the sun, bright on the far side and glint only where the sun
  reaches: `on-second-thought`, `coat`, `chip` and `drops`; words cast on it from a map of distances, so they
  throw real shadows: `relief`, `raised`.
- Any canvas drawing printed in four inks, each with its own angle, a small slip and rosettes, in one shader
  pass; line work beside the screens stays sharp, and from afar the dots turn into a tone, so nothing shimmers:
  `as-advertised-in-1974`, `page`, `plates`, `dot_` and `printed` in `PRESS`.
- Living dots: the shader has the page before and after, and every dot its own moment, so what goes shrinks to
  nothing and what comes grows a little too big first; letters break up into dots the same way:
  `as-advertised-in-1974`, `alive` and `state`.
- A magazine leaf: the next page showing through back to front, a crease with cracked ink, a corner that has
  lifted, gloss that breaks on the waves of the paper: `as-advertised-in-1974`, `leaf`, `light` and `seen`; the
  sun through a window laid over all of it: `afternoon`.
- A cylinder that unrolls into a flat sheet with its engraving and pins in place: one surface of any roundness
  down to none, met exactly by a ray: `monday-by-itself`, `leaf` and `curve`.
- Turned brass: marks that run round it bend the light only sideways, so a window is drawn out along the metal
  and stays sharp across it: `monday-by-itself`, `look` (BRASS) and `room`; a mirror needs a room with a dark
  side.
- Hedges, and words clipped as hedges, from one picture of distances for the whole ground, so that a ray crosses
  it in a few long steps; near the eye the face is pushed in and out by a tile of single leaves: `the-way-out`,
  `plan`, `leaves` and `green`.
- Old teak: every piece of wood knows its number and which way its grain runs, and gets its own silver, cracks,
  damp, moss, lichen and worn edges from that: `the-way-out`, `slat` and the branch `h.is == 6`.
- A bitten sandwich from one formula, with holes in the crumb, a crust and filling, on creased paper:
  `the-way-out`, `bread` and `sheet`.
- Something huge that is never shown, only its shadow, which closes as each thing falls: `the-way-out`, `shears`
  and `blades`.
- A pool with no mesh and no state: one formula for height and slope gives ripples, the rings of a splash and
  the skin that climbs up whatever floats; a bent ray finds the tiles and the deep: `the-keys-have-the-day-off`,
  `water` and `floorAt`; the net of light is the same surface sent down to the floor as a million corners,
  brighter where a mesh has shrunk, with the shadow of what floats in it: `cast`.
- Sun through a paper umbrella without a shadow map: each point looks up at the sun, finds where it goes through
  the cone, and gets the colour of the paper there, with its ribs and printed flowers:
  `the-keys-have-the-day-off`, `hatted` and `paper`.
- A splash one can see through: a crown and 1,100 drops from one formula, showing the finished picture behind
  them, bent: `the-keys-have-the-day-off`, `crownAt`, `many == 2.` in `PUT`, and `mats.wet`.
- A card that is written on at any moment without a state between frames: one map keeps for each dot how far it
  is from the line, how hard the pen was, which pen, and when; from it come pooling ink, a ballpoint that dents
  the card, pencil and felt: `a-postcard-to-your-doctor`, `trace` and `written`; rubber stamps with ink missing:
  `rubber`.
- One sheet that slides, turns over and falls towards the table with its true shadow, and an envelope whose flap
  folds on its hinge as the eye sees it, all in one flat shader pass: `a-postcard-to-your-doctor`, `pose` and
  `hinge`; the blue lining of an envelope: `tint`.
- Letters as things with a paper edge, sharp at any distance: each is kept as the distance from its edge, and
  cut out of five thin leaves: `many-small-hands`, `cut` and `flake`.
- One drawing in ten materials from one picture of how far every point is from its edge: skate cuts along lines
  of equal distance, round wax lit through by its flame, mosaic cut along the outline, a glass door ground to a
  slope, painted grass, discs that turn over: `ten-figures`, `distances` and `PLACES`, one short shader each.
- Gold leaf as a mirror: plaster from a blurred outline, sheets that lie a hair askew, cracks with red clay, and
  a window that is moved through it, so that gold goes from brown to blazing and leads the eye:
  `herein-is-the-api`, `relief`, `room` and `turn` in `SHOTS`.
- Figures as a miniaturist paints them: a few points, a flat colour, hatching stroke by stroke, a contour with
  the same nib as the writing, and a hand that shakes anew for each of ten drawings a second:
  `herein-is-the-api`, `painter`, `horse`, `snail`; a border that grows, ivy wherever there is room: `spray`.
- each row of the floor looks at the moving door once, when its own moment comes, and keeps the edge and the
  colour it saw, so the light lies there as a drawing of the movement: `same-door`, `floorLight`, `told` and
  `band`.
- Gloss paint without a reflection pass: a window behind the camera, mirrored in slopes of a tenth of a
  millimetre, slides over the panels as the door turns: `same-door`, `leafHigh` and `seen`; coloured light that
  stays coloured where it is bright, half by channel and half by hue: `film`.
- Coloured light in the shade without a path tracer: only plain boxes, a small square of light for each of their
  sides, gathered three times over and worked out anew for each frame; the fine model is drawn as usual and
  looks its light up there: `let-the-light-in`, `bounce`, `calm`, `onBox`, `onGround`.
- Soft shadows, depth of field and motion blur from one loop: 48 plain pictures, each from another point of the
  sun, the lens and the shutter: `let-the-light-in`, `render`, `sum`.
- A chart that is only a shadow: the light is level and runs along the axis one wants to lose, so all days fall
  on one spot; the axis is the shadow of a steel rule, and the figures are printed where that shadow will fall:
  `your-year-from-the-side`, `WAY`, `TURN` and `cast`.
- Coloured shadows of glass, with a dark rim and a bright spot: the shadow map keeps a colour beside the depth
  and every bead is multiplied into it, so a crowd is darker than one: `your-year-from-the-side`, `shadow`,
  `through` and `take`.
- Glass beads without tracing the scene: the line of sight is bent into the ball and out of it by formula, meets
  hole and pin on its way, and then finds the board, the wall or the window: `your-year-from-the-side`, `look`
  and `beyond`.
- Focus, soft shadows, sky and blur in one: every frame is the average of 48 to 144 plain pictures, each from
  another point of the lens, the lamp, the sky and the shutter: `your-year-from-the-side`, `take` and `onDisc`.
- Hundreds of detailed things for the price of one: each painted once as colour, height and gloss, then only
  laid side by side, and one low sun lights the finished heights of the whole frame, so that whatever turns or
  sticks out throws its shadow on its neighbours by itself: `the-blue-door`, `door`, `paint`, `tile` and
  `light`.
- An animal that is no figurine: soft shapes for the body, then a hundred thousand hairs that are found once a
  frame in a small float picture (place, way, colour, sun) and drawn as thin strips; the outline breaks up by
  itself, the bars go round the body, and the lids close over a ball: `the-blue-door`, `roots`, `hair`, `lids`
  and `catAt`.
- A shadow from something that is not in the height picture: the light pass asks the shapes themselves on the
  way to the sun: `the-blue-door`, `light` and `sunOn`.
- A room behind a door ajar, worked out per pixel with a true vanishing point, nine looks through a small circle
  for being out of focus: `the-blue-door`, `hall`.
- Roses from bud to open, each turned its own way, among leaves with teeth and a rib, only on the sheet for the
  near look: `the-blue-door`, `climber`, `rose` and `leafOf`.
- A dent is seen by its light, not by its cracks: `the-blue-door`, `hollow` in `door`.
- Letters cut into metal, from any typeface: a map of distances from their edges is the groove, its upper side
  dark and its lower side bright, or they look raised: `written-inside-the-ring`, `engraved`, `deep` and `side`.
- The bright curve that a ring throws on the table, with its engraving in it the wrong way round: sun counted
  ray by ray in plain JavaScript, once for each place: `written-inside-the-ring`, `thrown`, `lace`.
- One light takes over from another and nothing jumps: the lamp follows its ray to the floor and asks what the
  sun would have done there, window bars and all: `knows-what-time-it-is`, `pane`, `beam` and `over`.
- A cat: thick bones that melt together, a list for each way to lie, in a coat that is thin air in which a ray
  sooner or later meets a hair; near a joint chance decides whose hair it is, so no seam shows:
  `knows-what-time-it-is`, `POSES`, `cat`, `furry` and `coat`.
- A bright patch of sun lights the whole room without speckles, when every point asks a point of the patch
  instead of looking for it by chance: `knows-what-time-it-is`, the end of `falls`.
- Electronic ink to lay on any drawing: a black band wipes the page, every particle a little early or late,
  typed letters darken singly, and the last page stays as a ghost under the next: `it-cannot-do-that`, `panel`
  and `INK`.
- Sand-blasted, dyed metal from noise in the normal alone, bare where it was cut after the dye, on a body of
  rounded oblongs with exact normals, so no edge shows facets in close-up: `it-cannot-do-that`, `loft`, `shell`
  and `shade`.
- A visitor who is only a shadow: a flat drawing falls undistorted on one plane, wherever that stands, and runs
  on from there along the sun over everything else: `it-cannot-do-that`, `gull`, `gullZ` and `leaf`.
- Flat things that are not flat: every plant is painted twice at once, what it lets through (multiplied) and how
  high it stands (the higher wins), so petals darken over each other, print shows through them and raking light
  finds every vein: `kept-like-flowers`, `plate`, `petal`, `leaf`; the pass that lights up to six of them, with
  shadows coloured by the petals: `LIGHT`, `above`.
- A soap bubble in its true shape and colours: the film with the same pressure all over is solved between two
  wet rings, drawn from that, and its pull is the figure on screen; its colours are a table of what a film of
  each thickness does to each wave of light, and its top goes clear before it bursts: `how-hard-to-hold`,
  `stretched`, `soap` and `soapTable`.
- Something soft pressed against something hard, with no simulation: each point that would be inside the thing
  is put back on its surface, and what gives way comes out at the sides: `how-hard-to-hold`, `press` and
  `outside`.
- Fur, down, a berry's hairs and a moth's feelers from one ribbon that turns to whoever looks, camera or lamp,
  so that all of them throw shadows: `how-hard-to-hold`, `hair`, `moth` and `down`.
- A carpet of 490,000 threads with no mesh: a small picture holds how long each thread is and which wool, and a
  ray steps from thread to thread, whole blocks at a time where nothing is tall; forms get true sides of
  standing yarn, windows go by height, and fluff is only that every ray meets a slightly thinner or thicker
  thread: `everything-but-the-bird`, `land`, `rug` and `wool`.
- A small bird in one formula: egg shapes that melt into each other, plumage by place, a throat and a beak that
  open with each note, and a head that does not turn but has turned: `everything-but-the-bird`, `robinAt`,
  `feathers` and `glance`.
- A lacquered table that is a true mirror with thin focus: the room is drawn once more upside down before each
  of the 64 pictures of a frame, and the captions are in it, as panes in the air as far off as the speaker:
  `nobody-came`, `picture` and `sign`.
- People who are only shadows: nobody is drawn, each is a flat figure between the sun and the place, asked for
  each point of stone, cloth and cup, so one figure lies on all of them and jumps on all of them at once; it
  takes most of the sky's light too, or it stays too pale on mottled stone: `nobody-came`, `folk`.
- Trees with light in them from flat cards: each spray knows from the start how much of the crown the sun has to
  cross to reach it, and shines through from behind; no shadow map is needed for the far ones: `nobody-came`,
  `crown` and `leaf`.
- Crumpled paper: nets of uneven triangles at four sizes added up, so that it is flat bits meeting in creases;
  lit from behind and in mist the same sheets are a mountain range: `spent-on-the-servers`, `crease` and
  `paper`, which walks a ray through eight sheets at once.
- Clouds that are cotton wool: five soft lumps with noise, each lit through itself, and the threads it hangs on:
  `spent-on-the-servers`, `wool` and `clouds`.
- A net of light on a wall from any lamp, near or far: 150 000 grains go through the glass and are added up on
  one map of table and wall, beside maps of the light that falls straight and its shadows, so the water, the
  dark screen and the table show the same light at the price of three look-ups: `you-slept-through-it`, `sow`,
  `fall` and `fell`. Sent three times, each colour bent a little differently, it has a rainbow.
- A glass that is blown and not quite even: a lattice of shallow dents in its normals turns the one bright
  stripe behind a tumbler into a net, and shaking the same normals makes the net tremble:
  `you-slept-through-it`, `normal_`, `DENT` and `shake`.
- Heavy pictures that never hold the graphics card: any draw, in rows or in points, goes in portions that are
  waited for and size themselves to 80 ms by the true clock: `you-slept-through-it`, `portions` and `strips`.
- Words as light behind woven cloth, each voice with its own light there (rain, two that jostle, a breath):
  `tuned-to-lena`, `woven`, `clothed` and `BEHIND`.
- The lit dial of an old radio: print, pointer and painted board one behind another, met by one straight ray,
  with shadows from the bulbs and a glass that is brighter at its edge: `tuned-to-lena`, `glass`, `dialled` and
  `lamps`.
- A film look in one pass, over photographs, paper and words alike: lifted cold blacks, a warm
  shoulder, colour deep only in the middle tones, light spilling round bright places, soft corners, grain of
  three sizes, a gate that is not quite still: `somebody-should`, `FILM`.
- Life in a photograph by bending where it is read: water turns, cream and dye spread, every flame flickers by
  itself and the iron does not: `somebody-should`, `drain`, `coffee`, `drum`, `burner` and `stir`.
- Something that happens to a photograph: a second one, ordered as an edit of the first, comes down over it behind
  a front, and a word rides on the front: `somebody-should`, `boiling` and `headAt`.
- A thing on black laid into another photograph, behind the drops on its window and nearer all the time, with its
  lamps on the wet road: `somebody-should`, `street`.
- One photograph by night and by day, and a dive in which a nearer one takes over: `somebody-should`, `pea`.
- A drawn drop that swells, lets go and shows the photograph behind it upside down: `somebody-should`, `tap`.
- Colour lithographs without a scan: reliefs under one lamp, parted into four inks a little out of register, the
  three colours almost flat and only the black with the grain of the stone (grain in all four looks like noise
  from near): `say-it-then-turn-it`, `RELIEF`, `LAMP` and `PRINT`.
- A costly picture in cheap steps: height worked out once into a texture, light and shadow only read it, and one
  step is done in each frame before it is wanted; a frame asked for alone does what is left:
  `say-it-then-turn-it`, `STEPS` and `finish`.
- Slopes without steps: noise added and a flat tone taken off again, two draws for the whole picture:
  `say-it-then-turn-it`, `noise`.
- Photographs and generated pictures that pass for one reel: all in greys, lit to match by one number each, then the
  same lens, halo and grain over all: `up-again`, `gain` and `CAMERA`.
- Fire from a clip on black, all its pictures in one sheet; later, wider and grey the same sheet is the smoke. Its light
  has to fall on whatever stands in front of it: `up-again`, `plume` and `launch`.
- A photographed horizon that follows any curve and drifts: unrolled into a straight strip first, bent by the page:
  `up-again`, `world`.
- The first look at a thing as pure black and white, then one negative, then grey and out of focus: `up-again`, `crush`.

**Exact detail, for flat looks**
- A frame that draws itself from one corner, and a word boxed in the sound and in the
  picture at once: `visual-evidence`, `frame` and `pairs`.
- Sizes and gaps shown on an object are the ones it is drawn with: `dead-straight`, `U` and `GAPS`.
- One function says what is true at any time, and the whole interface is drawn from it:
  `fade-by-hand`, `desk`.
- Every number on screen is read off the thing it labels: `cursors-at-work`; counted as it is
  drawn: `one-dot`, `dot`.
- Lines and labels on an axis that come and go by the room they have, whatever the scale:
  `seconds-minutes-hours`, `lines` and `STEPS`.
- Labels tied to points of a drawing by a line, which stay on the sheet and keep their size: `cut-open`, `LABELS`.
- Text that is moved with `translate` goes on whole pixels: between two, Chrome draws it by where it stood before, and
  `oc check` says that a moment looks different when drawn again: `cut-open`, `show`.
- A ruler along the edge that measures whatever is above it, from metres to microns: `cut-open`, `ruler`.
- Shares shown as dots whose areas always add up to one dot: `one-dot`, `guess`.
- A disc that falls apart into a sunflower, and spirals found in it by colour alone: `one-dot`, `crowd`.
- An eye that is only two discs crossing, opened, shut and blinked by one number: `two-inks`, `eye`.
- A picture counted into squares and then figures, the higher the heavier: `two-inks`, `ink` and
  `figure`.
- Margins measured from the ink, not the box: `loud-tiles`, `side`.
- One outline whose corner turns into a tail, handed on to the last bubble: `two-person-chat`, `shape`.
- Handwriting that is really written: one path a letter, a time for every point of it, and the pen, its shadow and its
  scratch all follow that: `she-would-know`, `HAND` and `TRACE`.
- A letter that slants from the loudness at its start to that at its end: `voice-weight`, `cut`.
- Find where a word stands in a set line and hang a second line on it, both as large as the
  frame allows: `where-they-cross`, `measure`.
- One picture seen between bars of type, so no word needs a shadow or a box and no face is
  covered: `where-they-cross`, `open` and `view`.
- Few colours and a chequer of thresholds for all shades, with the light added before the threshold:
  `one-more-try`, `grid` and `under`.
- Every copy of the window is a note as high as it stands, so the drawing can be heard:
  `not-responding`, `STROKES` and `stage.score`.
- Nothing typed in twice: lamps, counters and every step of a subtraction are worked out from the one number that
  goes in: `only-the-code-knew`, `X`, `STEPS` and `READ`.
- Browser shadows, borders and inset lines in a shader, checked against a real `<button>`:
  `all-this-for-a-button`, `soft`, `shape` and `FAT`.
- A list whose round boxes are suns, and a task is done when the moon is in front; the same rule makes the large
  one an eclipse with a corona and the small one a tick: `totality`, `task` and `corona`.
- Two inks and their true overprint from one `multiply` on a clear sheet of their own, without a seam at the
  edges, with the type in that third ink: `two-shapes-forty-verbs`, `shapes` and `INK`.
- One flat colour for a place and an hour, from how high the sun really stands there, others in the evening than
  in the morning, with the moon where it belongs and its right phase: `it-fits-in-finnish`, `stands`, `LIGHT`
  and `whereAt`.
- Scissors that cut as real ones do: the blades cross further and further out while they shut, and only that
  point cuts; while they open, the pivot is pushed on: `as-advertised-in-1974`, `snips`, `scissors` and `WAY`.
- A real maze, grown lane by lane from a number, with one row kept shut so that there is something to cut;
  solved, measured, and the page stops if the measure is another: `the-way-out`, `shut`, `way` and `REAL`.
- The page works its own claim out and throws if it is not so: `let-the-light-in`, `sunny`, `free`.
- A search that is true: one table of things with their properties, remarks that are filters over it, and a
  plate that counts what still faces us, checked before the first frame: `the-blue-door`, `DOORS`, `REMARKS`,
  `LEFT` and `count`.
- An interface that is sharp at every zoom: lines that are one pixel from afar and four from very near (`thin`),
  edges on whole pixels only where the camera stands (`Q`), shadows cut in nine from one picture:
  `say-it-then-turn-it`, `box`, `rule`, `cast` and `look`.
- One outline through four forms, button, box, slip, tile, so that nothing is ever swapped:
  `say-it-then-turn-it`, `firstAct`; small box, bare paper, panel, and the words on the paper shrink to the
  labels of the dials: `popover`.
- A star chart, places from memory, that turns as a whole with the hour, and has its own drawing for night and
  for paper: `say-it-then-turn-it`, `sky`, `spot`, `wanderers`.
- Names on a map that do not fight: the lesser fades where two meet, and each breaks the lines behind it:
  `say-it-then-turn-it`, `room` in `sky` and `halo` in `text`.
