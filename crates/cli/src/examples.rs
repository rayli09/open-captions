//! The finished pages, to search and to start from. A page's second comment line
//! holds its labels, its line in the README its idea.

use std::collections::BTreeMap;

const PAGES: &[(&str, &str)] = include!(concat!(env!("OUT_DIR"), "/pages.rs"));
const INDEX: &str = include_str!("../../../examples/stage/README.md");
const SHOWN: usize = 10;
/// Words of a question that say nothing about a page.
const EMPTY: [&str; 12] = ["a", "an", "the", "for", "of", "with", "and", "no", "in", "to", "how", "on"];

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
        ],
    ),
];

struct Page {
    name: &'static str,
    idea: &'static str,
    labels: Vec<Vec<&'static str>>,
    notes: &'static str,
    code: &'static str,
}

impl Page {
    fn read(&(name, code): &(&'static str, &'static str)) -> Result<Page, String> {
        let notes = code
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
        let row = format!("| [{name}]({name}.html) | ");
        let idea = INDEX
            .lines()
            .find_map(|line| line.strip_prefix(&row)?.strip_suffix(" |"))
            .ok_or(format!("{name} has no line in examples/stage/README.md"))?;
        Ok(Page {
            name,
            idea,
            labels,
            notes,
            code,
        })
    }

    fn sound(&self) -> &'static str {
        if self.code.contains("stage.score") {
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

fn pages() -> Result<Vec<Page>, String> {
    PAGES.iter().map(Page::read).collect()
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

/// The page itself, for `stage --example`.
pub fn page(name: &str) -> Result<&'static str, String> {
    PAGES
        .iter()
        .find(|(known, _)| *known == name)
        .map(|(_, code)| *code)
        .ok_or(format!(
            "no example is called {name}: `oc examples WORDS` finds one"
        ))
}

pub fn show(asked: &[String]) -> Result<(), String> {
    let pages = pages()?;
    if asked.is_empty() {
        overview(&pages);
        return Ok(());
    }
    if let [name] = asked {
        if let Some(page) = pages.iter().find(|page| page.name == name) {
            println!("{}\n{}", page.name, page.notes.trim_end());
            println!(
                "\n  To start from it: oc stage DIR --size WxH --length SECONDS --example {name}"
            );
            return Ok(());
        }
    }
    let asked = asked.join(" ").to_lowercase().replace("no footage", "nothing");
    let asked: Vec<String> = words(&asked).filter(|word| !EMPTY.contains(&word.as_str())).collect();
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
    println!("`oc examples NAME` prints a page's notes: why it works, what to change, how it is made.");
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
            .filter_map(|page| Page::read(page).err())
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
    fn a_search_finds_what_was_meant() {
        assert!(first("brass musical box").contains(&"monday-by-itself"));
        assert!(first("captions behind person").contains(&"hero-behind"));
        assert!(tricks()
            .iter()
            .any(|trick| trick.contains("eclipse with a corona")));
    }
}
