//! open-captions command line: subtitles from presets, and the dynamic caption
//! tools.

mod away;
mod examples;
#[cfg(test)]
mod flashed;
mod stage;

use std::path::{Path, PathBuf};
use std::process::ExitCode;

use clap::{Parser, Subcommand};
use open_captions::styles::{preset, presets};
use open_captions::words::Word;
use open_captions::writers::{grouped, srt, vtt};

#[derive(Parser)]
#[command(name = "oc", about = "Timed-word captions for video")]
struct Cli {
    #[command(subcommand)]
    command: Commands,
}

#[derive(Subcommand)]
enum Commands {
    #[command(flatten)]
    Tools(stage::Tools),
    /// Words JSON -> .srt or .vtt file, or .json: the cards, for another program to draw
    ///
    /// The JSON is [{"words": [{"text", "start", "end"}], "end": 1.4}]: a card shows from
    /// its first word on, and goes off at its end.
    Make {
        /// JSON: [{"text": "...", "start": 0.0, "end": 1.0}]
        words: PathBuf,
        out: PathBuf,
        /// One of those `styles` lists
        #[arg(long, default_value = "default")]
        style: String,
        #[arg(long, default_value_t = 1080)]
        width: i64,
        #[arg(long, default_value_t = 1920)]
        height: i64,
    },
    /// List the style presets
    Styles,
    /// Print Fontconfig rules that give Linux the Mac fonts' names
    ///
    /// Put them in /etc/fonts/conf.d and the fonts in a folder Fontconfig scans, to skip
    /// unpacking them at the start of every render.
    Fonts,
    /// Search the finished pages by what they are for, how they tell it and how they look
    ///
    /// Without words it lists the labels. With a page's name it prints that page's
    /// notes: why it works, what to change first, how it is made. Small pieces that work
    /// in any design are searched too. `stage --example NAME` starts from a page.
    Examples {
        words: Vec<String>,
        /// Write the pictures and sounds that `oc` doesn't carry into this folder, an archive for each page
        #[arg(long, value_name = "DIR", conflicts_with = "words")]
        pack: Option<PathBuf>,
    },
    /// Put captions on a video in one step
    ///
    /// To change more than the look's name, use `stage --style` and edit its page.
    Burn {
        video: PathBuf,
        out: PathBuf,
        /// JSON: [{"text": "...", "start": 0.0, "end": 1.0}]
        words: PathBuf,
        /// One of those `styles` lists
        #[arg(long, default_value = "default")]
        style: String,
        /// Write the video slowly, a little closer to the picture
        #[arg(long)]
        best: bool,
        /// The only Mac to render on, as `render --on` has it
        #[arg(long, value_name = "HOST")]
        on: Option<String>,
    },
}

fn read_words(path: &Path) -> Result<Vec<Word>, String> {
    let raw = std::fs::read_to_string(path).map_err(|e| format!("reading {:?}: {}", path, e))?;
    serde_json::from_str(&raw).map_err(|e| format!("parsing {:?}: {}", path, e))
}

fn run() -> Result<(), String> {
    let cli = Cli::parse();
    match cli.command {
        Commands::Tools(tool) => stage::run(tool),
        Commands::Styles => {
            for (name, style) in presets(1080, 1920) {
                println!(
                    "{name:<18} {} {}, {}, {:?}, {}",
                    style.font,
                    style.size,
                    style.color,
                    style.highlight,
                    style.backing.as_deref().unwrap_or("no box")
                );
            }
            Ok(())
        }
        Commands::Fonts => {
            print!(
                "<?xml version=\"1.0\"?>\n<!DOCTYPE fontconfig SYSTEM \"urn:fontconfig:fonts.dtd\">\n<fontconfig>\n{}</fontconfig>\n",
                open_captions_stage::fonts::stand_in_rules()
            );
            Ok(())
        }
        Commands::Examples { pack: Some(dir), .. } => examples::pack(&dir),
        Commands::Examples { words, .. } => examples::show(&words),
        Commands::Make { words, out, style, width, height } => {
            let parsed = read_words(&words)?;
            let preset = preset(&style, width, height)?;
            let suffix = out.extension().and_then(|s| s.to_str()).unwrap_or("");
            let text = match suffix {
                "srt" => srt(&parsed, &preset)?,
                "vtt" => vtt(&parsed, &preset)?,
                "json" => serde_json::to_string_pretty(&grouped(&parsed, &preset)?)
                    .map_err(|e| e.to_string())?,
                other => return Err(format!("unknown output suffix .{}: use .srt, .vtt or .json", other)),
            };
            std::fs::write(&out, text).map_err(|e| format!("writing {:?}: {}", out, e))?;
            println!("{}", out.display());
            Ok(())
        }
        Commands::Burn { video, out, words, style, best, on } => {
            stage::burn(&video, &out, &read_words(&words)?, &style, best, on.as_deref())
        }
    }
}

fn main() -> ExitCode {
    match run() {
        Ok(()) => ExitCode::SUCCESS,
        Err(e) => {
            eprintln!("error: {}", e);
            ExitCode::FAILURE
        }
    }
}
