//! The finished pages, to search and to start from, each a folder: `index.html` with its
//! notes, `js`, `assets`. The notes open with its labels, and its line in the README is its idea.

use std::collections::BTreeMap;

use open_captions_stage::Stage;

type Files = &'static [(&'static str, &'static [u8])];
const PAGES: &[(&str, Files)] = include!(concat!(env!("OUT_DIR"), "/pages.rs"));
const INDEX: &str = include_str!("../../../examples/stage/README.md");
const SHOWN: usize = 10;
/// Words of a question that say nothing about a page.
const EMPTY: [&str; 12] = [
    "a", "an", "the", "for", "of", "with", "and", "no", "in", "to", "how", "on",
];

/// What a label may say, and what it means.
const LABELS: [(&str, &[(&str, &str)]); 4] = [
    (
        "For",
        &[
            ("launch", "a product or a feature is shown"),
            ("captions", "somebody speaks, and these are the words"),
            ("explainer", "how a thing works or what the numbers say"),
            ("story", "a small tale, a poem, a joke"),
            ("title", "a name, a line, an opening"),
            ("trailer", "many short looks at something longer"),
            ("loop", "the end runs into the beginning"),
            ("music", "it follows a song"),
            (
                "winner",
                "remade after a video that did well; \"After:\" says which, and why",
            ),
        ],
    ),
    (
        "Told by",
        &[
            ("voice", "words come as they are said"),
            ("journey", "a camera travels to the point"),
            ("change", "one thing turns into the next"),
            (
                "series",
                "one frame or rule, again and again, with something else in it",
            ),
            ("reveal", "the end shows what it was all along"),
            ("sides", "two that differ, next to or after each other"),
            ("acting", "things or letters do what is said"),
            ("counting", "an amount one can see grow or shrink"),
        ],
    ),
    (
        "Look",
        &[
            ("type", "letters carry it"),
            ("paper", "cut, printed, folded"),
            ("real", "things as if filmed"),
            ("screen", "an interface"),
            ("drawn", "by hand or as a diagram"),
            ("light", "light and dark do the work"),
            ("chart", "data has a shape"),
            ("solid", "plain bodies in space"),
        ],
    ),
    (
        "Needs",
        &[
            ("nothing", "made wholly by code"),
            ("video", "a clip"),
            ("cutout", "a clip, and `matte` for the people in it"),
            ("sound", "a recording"),
            ("files", "data named in its notes"),
            ("blender", "new pictures for new things: `blender/` made these, its notes say how to do without"),
            ("bloodshot", "the same with Bloodshot"),
        ],
    ),
];

fn index(name: &str, files: Files) -> Result<&'static str, String> {
    let (_, page) = files
        .iter()
        .find(|(file, _)| *file == "index.html")
        .ok_or(format!("{name} has no index.html"))?;
    std::str::from_utf8(page).map_err(|e| format!("{name}: {e}"))
}

struct Page {
    name: &'static str,
    idea: &'static str,
    labels: Vec<Vec<&'static str>>,
    notes: &'static str,
    files: Files,
}

impl Page {
    fn read(name: &'static str, files: Files) -> Result<Page, String> {
        let notes = index(name, files)?
            .split_once("<!--\n")
            .and_then(|(_, rest)| rest.split_once("-->"))
            .map(|(notes, _)| notes)
            .ok_or(format!("{name} has no notes at its top"))?;
        let line = notes.lines().next().unwrap_or_default().trim();
        let parts: Vec<_> = line.split(" | ").collect();
        if parts.len() != LABELS.len() {
            return Err(format!("{name}: its notes should open with its labels"));
        }
        let mut labels = Vec::new();
        for (part, (kind, known)) in parts.iter().zip(LABELS) {
            let said: Vec<_> = part
                .strip_prefix(kind)
                .and_then(|rest| rest.strip_prefix(": "))
                .ok_or(format!("{name}: {part:?} should be \"{kind}: ...\""))?
                .split(", ")
                .collect();
            if let Some(odd) = said
                .iter()
                .find(|label| !known.iter().any(|(k, _)| k == *label))
            {
                return Err(format!("{name}: {kind} does not know {odd:?}"));
            }
            labels.push(said);
        }
        let row = format!("| [{name}]({name}) | ");
        let idea = INDEX
            .lines()
            .find_map(|line| line.strip_prefix(&row)?.strip_suffix(" |"))
            .ok_or(format!("{name} has no line in examples/stage/README.md"))?;
        Ok(Page {
            name,
            idea,
            labels,
            notes,
            files,
        })
    }

    fn sound(&self) -> &'static str {
        if self.files.iter().any(|(file, _)| *file == "js/sound.js") {
            ", has its own sound"
        } else {
            ""
        }
    }

    /// How much a word says about this page: most as a label, least in the notes.
    fn weight(&self, word: &str) -> f64 {
        let labelled = self.labels.iter().flatten().any(|label| same(label, word));
        let holds = |text: &str| words(text).any(|w| same(&w, word));
        match () {
            _ if labelled => 4.0,
            _ if holds(self.name) || holds(self.idea) => 3.0,
            _ if holds(self.notes) => 1.0,
            _ => 0.0,
        }
    }
}

fn words(text: &str) -> impl Iterator<Item = String> + '_ {
    text.split(|c: char| !c.is_alphanumeric())
        .filter(|w| !w.is_empty())
        .map(str::to_lowercase)
}

/// Whether two words are one, but for an ending: clock, clocks.
fn same(a: &str, b: &str) -> bool {
    let (short, long) = if a.len() < b.len() { (a, b) } else { (b, a) };
    short == long
        || short.len() > 2 && matches!(long.strip_prefix(short), Some("s" | "es" | "ed" | "ing"))
}

/// In the order of the names, but first those made after a film that many people watched: `rank` keeps
/// this order among pages that fit equally well.
fn pages() -> Result<Vec<Page>, String> {
    let mut all = PAGES
        .iter()
        .map(|(name, files)| Page::read(name, files))
        .collect::<Result<Vec<_>, _>>()?;
    all.sort_by_key(|page| !page.labels[0].contains(&"winner"));
    Ok(all)
}

/// The small pieces under the README's last heading, each with where it is from.
fn tricks() -> Vec<String> {
    let (_, text) = INDEX
        .split_once("## Tricks to lift out")
        .unwrap_or_default();
    let mut all: Vec<String> = Vec::new();
    let mut open = false;
    for line in text.lines() {
        if let Some(first) = line.strip_prefix("- ") {
            all.push(first.to_string());
            open = true;
        } else if let (true, Some(more), Some(last)) =
            (open, line.strip_prefix("  "), all.last_mut())
        {
            *last += " ";
            *last += more.trim();
        } else {
            open = false;
        }
    }
    all
}

/// The best first. A word that few have counts for more than one that many have.
fn rank<T>(all: Vec<T>, asked: &[String], weight: impl Fn(&T, &str) -> f64) -> Vec<T> {
    let table: Vec<Vec<f64>> = all
        .iter()
        .map(|one| asked.iter().map(|word| weight(one, word)).collect())
        .collect();
    let rare: Vec<f64> = (0..asked.len())
        .map(|i| {
            let have = table.iter().filter(|row| row[i] > 0.0).count();
            (1.0 + all.len() as f64 / (1.0 + have as f64)).ln()
        })
        .collect();
    let mut found: Vec<(f64, T)> = all
        .into_iter()
        .zip(table)
        .map(|(one, row)| (row.iter().zip(&rare).map(|(w, r)| w * r).sum(), one))
        .filter(|(score, _)| *score > 0.0)
        .collect();
    found.sort_by(|a, b| b.0.total_cmp(&a.0));
    found.into_iter().map(|(_, one)| one).collect()
}

/// A copy of a page and all its files, for `stage --example`.
pub struct Example(&'static str, Files);

impl Example {
    pub fn named(name: &str) -> Result<Self, String> {
        let known = PAGES.iter().find(|(known, _)| *known == name);
        let (name, files) = known.ok_or(format!(
            "no example is called {name}: `oc examples WORDS` finds one"
        ))?;
        Ok(Self(name, files))
    }

    pub fn give(&self, stage: &Stage) -> Result<(), String> {
        for (file, bytes) in self.1.iter().filter(|(file, _)| *file != "index.html") {
            let path = stage.dir.join(file);
            let write =
                |dir| std::fs::create_dir_all(dir).and_then(|()| std::fs::write(&path, bytes));
            write(path.parent().unwrap_or(&stage.dir))
                .map_err(|e| format!("writing {}: {e}", path.display()))?;
        }
        stage.give_page(index(self.0, self.1)?)
    }
}

pub fn show(asked: &[String]) -> Result<(), String> {
    let pages = pages()?;
    if asked.is_empty() {
        overview(&pages);
        return Ok(());
    }
    if let [name] = asked {
        if let Some(page) = pages.iter().find(|page| page.name == name) {
            println!("{}\n{}\n", page.name, page.notes.trim_end());
            for (file, bytes) in page.files {
                println!("  {file}, {} KB", bytes.len().div_ceil(1000));
            }
            println!(
                "\n  To start from it: oc stage DIR --size WxH --length SECONDS --example {name}"
            );
            return Ok(());
        }
    }
    let asked = asked
        .join(" ")
        .to_lowercase()
        .replace("no footage", "nothing");
    let asked: Vec<String> = words(&asked)
        .filter(|word| !EMPTY.contains(&word.as_str()))
        .collect();
    let total = pages.len();
    let found = rank(pages, &asked, Page::weight);
    let tricks = rank(tricks(), &asked, |trick, word| {
        f64::from(u8::from(words(trick).any(|w| same(&w, word))))
    });
    if found.is_empty() && tricks.is_empty() {
        return Err(format!(
            "none of {total} pages has {asked:?}; `oc examples` lists the labels"
        ));
    }
    for page in found.iter().take(SHOWN) {
        let labels: Vec<_> = page.labels.iter().map(|some| some.join(", ")).collect();
        let [is_for, told, look, needs] = &labels[..] else {
            unreachable!()
        };
        println!(
            "{}\n  {is_for} | {told} | {look} | needs {needs}{}",
            page.name,
            page.sound()
        );
        println!("  {}\n", short(page.idea, 260));
    }
    if !tricks.is_empty() {
        println!("Small pieces, each with its page and the name to look for there");
        for trick in tricks.iter().take(SHOWN) {
            println!("- {trick}");
        }
        println!();
    }
    println!(
        "`oc examples NAME` prints a page's notes: why it works, what to change, how it is made."
    );
    Ok(())
}

fn short(text: &str, most: usize) -> String {
    match text.char_indices().nth(most) {
        Some((end, _)) => format!(
            "{}...",
            text[..end].rsplit_once(' ').map_or("", |(all, _)| all)
        ),
        None => text.to_string(),
    }
}

fn overview(pages: &[Page]) {
    println!(
        "{} finished pages, to learn from. Have your own idea first, then look how a",
        pages.len()
    );
    println!("thing was done: `oc examples paper launch`, `oc examples how to light glass`.\n");
    for (i, (kind, known)) in LABELS.iter().enumerate() {
        let mut count = BTreeMap::new();
        pages
            .iter()
            .flat_map(|page| &page.labels[i])
            .for_each(|label| *count.entry(*label).or_insert(0) += 1);
        println!("{kind}");
        for (label, means) in *known {
            println!(
                "  {label:<10}{:>4}  {means}",
                count.get(label).unwrap_or(&0)
            );
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::flashed;
    use open_captions_stage::fonts::STAND_INS;

    fn first(asked: &str) -> Vec<&'static str> {
        let asked: Vec<_> = words(asked).collect();
        rank(pages().unwrap(), &asked, Page::weight)
            .iter()
            .take(5)
            .map(|page| page.name)
            .collect()
    }

    #[test]
    fn every_page_says_what_it_is() {
        let faults: Vec<_> = PAGES
            .iter()
            .filter_map(|(name, files)| Page::read(name, files).err())
            .collect();
        assert!(faults.is_empty(), "{}", faults.join("\n"));
        let listed = INDEX.lines().filter(|line| line.starts_with("| [")).count();
        assert_eq!(
            listed,
            PAGES.len(),
            "the README lists a page that is not there, or one twice"
        );
    }

    #[test]
    fn what_was_not_made_here_says_where_it_is_from() {
        for (name, files) in PAGES {
            let credits = files
                .iter()
                .find(|(file, _)| *file == "assets/credits.json");
            let credits: Vec<BTreeMap<String, String>> = credits
                .map(|(_, all)| serde_json::from_slice(all).unwrap())
                .unwrap_or_default();
            let assets = files
                .iter()
                .filter_map(|(file, _)| file.strip_prefix("assets/"));
            for file in assets.filter(|file| *file != "credits.json") {
                // The pictures of one clip are named by their folder.
                let about = credits.iter().find(|about| {
                    let rest = file.strip_prefix(about["file"].as_str());
                    rest.is_some_and(|rest| rest.is_empty() || rest.starts_with('/'))
                });
                let about = about.unwrap_or_else(|| panic!("{name}: credits.json lacks {file}"));
                for key in ["title", "by", "from", "licence"] {
                    assert!(!about[key].is_empty(), "{name}: {file} has no {key}");
                }
            }
        }
    }

    /// Where a video is ordered there is no graphics card, so nobody can model a whole film there.
    #[test]
    fn a_page_with_modelled_pictures_says_how_to_do_without() {
        let mut faults = Vec::new();
        for (name, files) in PAGES {
            let page = Page::read(name, files).unwrap();
            // With the scene itself in the page, the page draws it and nobody needs the tool that built it.
            if files
                .iter()
                .any(|(file, _)| file.starts_with("assets/") && file.ends_with("/model.glb.gz"))
            {
                continue;
            }
            let made = [
                (
                    "blender",
                    "Blender",
                    files.iter().any(|(file, _)| file.starts_with("blender/")),
                ),
                (
                    "bloodshot",
                    "Bloodshot",
                    files.iter().any(|(file, _)| file.ends_with(".blood")),
                ),
            ];
            for (label, tool, scripts) in made {
                let said = page.labels.last().unwrap().contains(&label);
                if !said && (scripts || page.notes.contains(tool)) {
                    faults.push(format!("{name}: its pictures are from {tool}, so its labels should say \"Needs: {label}\""));
                }
                if said && !page.notes.contains(&format!("\n  Without {tool}: ")) {
                    faults.push(format!("{name}: its notes should have a line \"Without {tool}: ...\", on how to make a film like it for other things with stills, clips or what a page can draw"));
                }
            }
        }
        assert!(faults.is_empty(), "{}", faults.join("\n"));
    }

    /// Older pages that name a font which only their maker had. Take one out when it has the font in `assets`.
    const OWN_FONTS: [&str; 8] = [
        "after-midnight",
        "in-the-tunnel",
        "not-responding",
        "paper-collage",
        "plain-characters",
        "said",
        "seconds-minutes-hours",
        "spent-on-the-servers",
    ];

    /// The fonts a script or a page asks for: `font-family: X, "Y"`, `40px "X"`, and `$ "X"` where the size comes later.
    fn fonts_asked(text: &str) -> Vec<&str> {
        let styles = text.split("font-family:").skip(1);
        let styles = styles.map(|rest| rest.split([';', '}', '\n', '<']).next().unwrap());
        let canvas = text.split("px ").skip(1).chain(text.split("$ ").skip(1));
        let canvas = canvas.filter(|rest| rest.starts_with(['"', '\'']));
        let canvas = canvas.map(|rest| rest.split(&rest[..1]).nth(1).unwrap_or_default());
        styles
            .flat_map(|list| list.split(','))
            .chain(canvas)
            .map(|font| font.trim().trim_matches(['"', '\'', '`']))
            .filter(|font| !font.is_empty() && !font.contains(['$', '(', '{', '+', '`']))
            .collect()
    }

    /// A font that isn't with the page looks like another one on the next machine, and nobody is told.
    #[test]
    fn a_page_brings_its_fonts_and_pictures() {
        // What browsers draw with a font of theirs, and what is installed where videos are made.
        const EVERYWHERE: [&str; 18] = [
            "serif",
            "sans-serif",
            "monospace",
            "cursive",
            "system-ui",
            "ui-monospace",
            "-apple-system",
            "BlinkMacSystemFont",
            "inherit",
            "Inter",
            "Inter Display",
            "Arial",
            "Helvetica",
            "Times",
            "Times New Roman",
            "Courier",
            "Courier New",
            "ui-sans-serif",
        ];
        let mut faults = Vec::new();
        for (name, files) in PAGES {
            let texts: Vec<&str> = files
                .iter()
                .filter(|(file, _)| {
                    [".html", ".js", ".css"]
                        .iter()
                        .any(|end| file.ends_with(end))
                })
                .filter_map(|(_, bytes)| std::str::from_utf8(bytes).ok())
                .map(|text| text.split_once("-->").map_or(text, |(_, page)| page))
                .collect();
            let own: Vec<&str> = texts
                .iter()
                .flat_map(|text| {
                    let faces = text.split("@font-face").skip(1);
                    let faces = faces.filter_map(|face| face.split_once("font-family:"));
                    let faces = faces.filter_map(|(_, rest)| rest.split([';', '}']).next());
                    let made = text.split("new FontFace(").skip(1);
                    faces.chain(made.filter_map(|rest| rest.split(',').next()))
                })
                .map(|font| font.trim().trim_matches(['"', '\'', '`']))
                .collect();
            for font in texts.iter().flat_map(|text| fonts_asked(text)) {
                let known = own.iter().any(|own| own.eq_ignore_ascii_case(font))
                    || EVERYWHERE.contains(&font)
                    || STAND_INS.iter().any(|(_, macs)| macs.contains(&font));
                if !known && !OWN_FONTS.contains(name) {
                    faults.push(format!("{name}: the font {font:?} is not in its `assets`"));
                }
            }
            for text in &texts {
                for path in text.split(['"', '\'', '`', '(', ')']) {
                    let whole = path.starts_with("assets/") && !path.contains(['$', ' ', '*']);
                    let is_file = path
                        .rsplit('/')
                        .next()
                        .is_some_and(|last| last.contains('.'));
                    if whole && is_file && !files.iter().any(|(file, _)| *file == path) {
                        faults.push(format!("{name}: there is no {path}"));
                    }
                }
            }
        }
        // `"Anton-Regular"` in a Blender script, which stops there if it doesn't find the file.
        for (name, files) in PAGES {
            let scripts = files.iter().filter(|(file, _)| file.ends_with(".py"));
            for text in scripts.filter_map(|(_, bytes)| std::str::from_utf8(bytes).ok()) {
                for font in text.split('"').filter(|said| {
                    let end = said.split_once('-').map(|(_, weight)| weight);
                    end.is_some_and(|end| ["Regular", "Bold", "Black", "Medium"].contains(&end))
                }) {
                    if !files
                        .iter()
                        .any(|(file, _)| file.ends_with(&format!("/{font}.ttf")))
                    {
                        faults.push(format!(
                            "{name}: a script needs the font {font}, which isn't beside it"
                        ));
                    }
                }
            }
        }
        faults.sort();
        faults.dedup();
        assert!(faults.is_empty(), "{}", faults.join("\n"));
    }

    #[test]
    fn the_film_of_every_page_was_checked_for_flashes() {
        let list = include_str!("../../../examples/stage/flashes.txt");
        let known: BTreeMap<&str, &str> = list
            .lines()
            .filter_map(|line| line.split_once(' '))
            .collect();
        for (name, files) in PAGES {
            let mark = flashed::mark(files.iter().copied());
            // Older pages may be `unchecked`, or have too many, for as long as they stay as they are.
            let counted = known.get(name).is_some_and(|line| line.starts_with(&mark));
            assert!(
                counted,
                "{name} is new or was changed: render it as a whole, --draft will do, and then\n  \
                 cargo run --release -p open-captions-cli --example flashes -- {name} film.mp4"
            );
        }
        for name in known.keys() {
            assert!(PAGES.iter().any(|(page, _)| page == name), "no page {name}");
        }
    }

    #[test]
    fn a_film_people_watched_comes_first_among_equals() {
        for name in first("launch") {
            let (_, files) = PAGES.iter().find(|(known, _)| *known == name).unwrap();
            let page = Page::read(name, files).unwrap();
            assert!(page.labels[0].contains(&"winner"), "{name}");
        }
    }

    /// Pages that were made before this was noticed, and play one another's instruments. Take a page out when it gets music of its own.
    const SAME_BAND: [&str; 2] = ["somebody-paying", "warned-the-cat"];

    /// The lines of a page's scripts that make an instrument: `const pluck = (t, ...`.
    fn instruments(files: Files) -> Vec<&'static str> {
        const KINDS: [&str; 9] = [
            "key", "pluck", "bass", "kick", "snare", "hat", "stab", "wood", "brush",
        ];
        files
            .iter()
            .filter(|(file, _)| file.ends_with(".js"))
            .filter_map(|(_, bytes)| std::str::from_utf8(bytes).ok())
            .flat_map(str::lines)
            .map(str::trim)
            .filter(|line| {
                line.strip_prefix("const ")
                    .and_then(|rest| rest.split_once(" = (t, "))
                    .is_some_and(|(name, _)| KINDS.contains(&name))
            })
            .collect()
    }

    /// Films that copy each other's band sound alike, however different they look.
    #[test]
    fn a_new_page_has_music_of_its_own() {
        let mut faults = Vec::new();
        for (name, files) in PAGES.iter().filter(|(name, _)| !SAME_BAND.contains(name)) {
            for line in instruments(files) {
                let other = PAGES
                    .iter()
                    .find(|(other, files)| other != name && instruments(files).contains(&line));
                if let Some((other, _)) = other {
                    let what = line.split(" = ").next().unwrap_or_default();
                    faults.push(format!("{name} has the {what} of {other}"));
                }
            }
        }
        assert!(
            faults.is_empty(),
            "{}\nFilms that share instruments sound alike. \"The music\" in skills/worth-watching/SKILL.md helps to find another sound; noises such as a click may be copied.",
            faults.join("\n")
        );
    }

    #[test]
    fn a_search_finds_what_was_meant() {
        assert!(first("brass musical box").contains(&"monday-by-itself"));
        assert!(first("captions behind person").contains(&"hero-behind"));
        assert!(tricks()
            .iter()
            .any(|trick| trick.contains("eclipse with a corona")));
    }
}
