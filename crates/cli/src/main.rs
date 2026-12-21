//! open-captions command line: make captions, burn them in, list presets.

use std::path::PathBuf;
use std::process::ExitCode;

use clap::{Parser, Subcommand};
use open_captions_core::burn::burn_file;
use open_captions_core::styles::Style;
use open_captions_core::words::Word;
use open_captions_core::writers::{ass, srt, vtt};

#[derive(Parser)]
#[command(name = "open-captions", about = "Timed-word captions for video")]
struct Cli {
    #[command(subcommand)]
    command: Commands,
}

#[derive(Subcommand)]
enum Commands {
    /// Words JSON -> .ass/.srt/.vtt file
    Make {
        /// JSON: [{"text": "...", "start": 0.0, "end": 1.0}]
        words: PathBuf,
        out: PathBuf,
        #[arg(long, default_value = "default")]
        style: String,
        #[arg(long, default_value_t = 1080)]
        width: i64,
        #[arg(long, default_value_t = 1920)]
        height: i64,
    },
    /// List the style presets
    Styles,
    /// Burn an .ass file into a video with ffmpeg
    Burn {
        video: PathBuf,
        out: PathBuf,
        captions: PathBuf,
        #[arg(long)]
        fontsdir: Option<PathBuf>,
        #[arg(long)]
        fps: Option<String>,
    },
}

fn preset(name: &str, width: i64, height: i64) -> Result<Style, String> {
    Ok(match name {
        "default" => Style::default(),
        "netflix" => Style::netflix(),
        "plain" => Style::plain("Courier New", "#FFFFFF", "#000000", 2.0),
        "dialogue" => Style::dialogue(),
        "blender" => Style::blender(width, height),
        "retrieval" => Style::retrieval(),
        "upper" => Style::uppercase(),
        "paper" => Style::paper(),
        other => return Err(format!("unknown style {}", other)),
    })
}

fn preset_names(width: i64, height: i64) -> Vec<(&'static str, Style)> {
    vec![
        ("default", Style::default()),
        ("netflix", Style::netflix()),
        ("plain", Style::plain("Courier New", "#FFFFFF", "#000000", 2.0)),
        ("dialogue", Style::dialogue()),
        ("blender", Style::blender(width, height)),
        ("retrieval", Style::retrieval()),
        ("upper", Style::uppercase()),
        ("paper", Style::paper()),
    ]
}

fn run() -> Result<(), String> {
    let cli = Cli::parse();
    match cli.command {
        Commands::Styles => {
            for (name, style) in preset_names(1080, 1920) {
                println!(
                    "{:<10} {} {} active={} border={} bottom={}",
                    name, style.font, style.size, style.active, style.border_style, style.bottom
                );
            }
            Ok(())
        }
        Commands::Make { words, out, style, width, height } => {
            let raw = std::fs::read_to_string(&words)
                .map_err(|e| format!("reading {:?}: {}", words, e))?;
            let parsed: Vec<Word> =
                serde_json::from_str(&raw).map_err(|e| format!("parsing {:?}: {}", words, e))?;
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
        Commands::Burn { video, out, captions, fontsdir, fps } => {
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
