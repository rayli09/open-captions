//! open-captions command line: subtitles from presets, and the dynamic caption
//! tools.

mod stage;

use std::path::{Path, PathBuf};
use std::process::ExitCode;

use clap::{Parser, Subcommand};
use open_captions::burn::{burn_file, burn_text, size_of};
use open_captions::styles::{preset, presets};
use open_captions::words::Word;
use open_captions::writers::{ass, srt, vtt};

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
    /// Words JSON -> .ass/.srt/.vtt file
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
    /// Burn a words JSON or an .ass file into a video with ffmpeg
    Burn {
        video: PathBuf,
        out: PathBuf,
        /// A words JSON, laid out for the video's size, or an .ass file as it is
        captions: PathBuf,
        /// For a words JSON: one of those `styles` lists
        #[arg(long)]
        style: Option<String>,
        #[arg(long)]
        fontsdir: Option<PathBuf>,
        #[arg(long)]
        fps: Option<String>,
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
                    "{:<18} {} {} active={} border={} bottom={}",
                    name, style.font, style.size, style.active, style.border_style, style.bottom
                );
            }
            Ok(())
        }
        Commands::Make { words, out, style, width, height } => {
            let parsed = read_words(&words)?;
            let preset = preset(&style, width, height)?;
            let suffix = out.extension().and_then(|s| s.to_str()).unwrap_or("");
            let text = match suffix {
                "ass" => ass(&parsed, width, height, &preset)?,
                "srt" => srt(&parsed, &preset)?,
                "vtt" => vtt(&parsed, &preset)?,
                other => return Err(format!("unknown output suffix .{}: use .ass, .srt or .vtt", other)),
            };
            std::fs::write(&out, text).map_err(|e| format!("writing {:?}: {}", out, e))?;
            println!("{}", out.display());
            Ok(())
        }
        Commands::Burn { video, out, captions, style, fontsdir, fps } => {
            if captions.extension().is_some_and(|suffix| suffix == "json") {
                let (width, height) = size_of(&video)?;
                let style = preset(style.as_deref().unwrap_or("default"), width, height)?;
                let text = ass(&read_words(&captions)?, width, height, &style)?;
                return burn_text(&video, &out, &text, fps.as_deref(), fontsdir.as_deref());
            }
            if style.is_some() {
                return Err("--style is for a words JSON; an .ass file has its own".to_string());
            }
            burn_file(&video, &out, &captions, fps.as_deref(), fontsdir.as_deref())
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
