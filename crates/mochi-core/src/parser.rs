use chrono::{Duration, Local, NaiveTime, TimeZone};
use serde::{Deserialize, Serialize};
use specta::Type;

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct ParsedQuickTask {
    pub title: String,
    pub project_hint: Option<String>,
    pub tags: Vec<String>,
    pub priority: i64,
    pub estimated_pomodoros: i64,
    pub due_at: Option<i64>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(tag = "kind", content = "payload")]
pub enum CommandAction {
    StartPomodoro { minutes: i64 },
    CreateTask(ParsedQuickTask),
    CreateNote { content: String },
    SwitchTheme { query: String },
    SetSoundVolume { track_hint: String, volume: f64 },
    ToggleOverlay,
    ToggleInteractiveWallpaper,
    SleepAll,
    Calculate { expression: String, result: f64 },
    Search { query: String },
}

/// Offline Natural Language quick-capture parser supporting:
/// - `#project`
/// - `@tag`
/// - `!urgent` / `!high` / `!normal` / `!low` / `!p1..p4`
/// - `~3pomo` / `~2p`
/// - `today` / `tomorrow` / `hari ini` / `besok`
/// - `HH:MM` (24-hour time)
pub fn parse_quick_task(input: &str) -> ParsedQuickTask {
    let mut title_parts: Vec<String> = Vec::new();
    let mut project_hint: Option<String> = None;
    let mut tags: Vec<String> = Vec::new();
    let mut priority: i64 = 3;
    let mut estimated_pomodoros: i64 = 1;
    let mut day_offset: Option<i64> = None;
    let mut parsed_time: Option<NaiveTime> = None;

    let tokens: Vec<&str> = input.split_whitespace().collect();
    let mut i = 0;
    while i < tokens.len() {
        let tok = tokens[i];
        let lower = tok.to_lowercase();

        if lower == "hari" && i + 1 < tokens.len() && tokens[i + 1].eq_ignore_ascii_case("ini") {
            day_offset = Some(0);
            i += 2;
            continue;
        }

        if let Some(proj) = tok.strip_prefix('#') {
            if !proj.is_empty() && project_hint.is_none() {
                project_hint = Some(proj.to_lowercase());
                i += 1;
                continue;
            }
        }

        if let Some(tag) = tok.strip_prefix('@') {
            if !tag.is_empty() {
                let clean = tag.to_lowercase();
                if clean == "today" {
                    day_offset = Some(0);
                } else if clean == "tomorrow" {
                    day_offset = Some(1);
                } else if !tags.contains(&clean) {
                    tags.push(clean);
                }
                i += 1;
                continue;
            }
        }

        if lower.starts_with('!') {
            match lower.as_str() {
                "!urgent" | "!p1" => {
                    priority = 1;
                    i += 1;
                    continue;
                }
                "!high" | "!p2" => {
                    priority = 2;
                    i += 1;
                    continue;
                }
                "!normal" | "!p3" => {
                    priority = 3;
                    i += 1;
                    continue;
                }
                "!low" | "!p4" => {
                    priority = 4;
                    i += 1;
                    continue;
                }
                _ => {}
            }
        }

        if let Some(rest) = lower.strip_prefix('~') {
            let digits: String = rest.chars().take_while(|c| c.is_ascii_digit()).collect();
            if let Ok(n) = digits.parse::<i64>() {
                if n > 0 && n <= 20 {
                    estimated_pomodoros = n;
                    i += 1;
                    continue;
                }
            }
        }

        match lower.as_str() {
            "today" => {
                day_offset = Some(0);
                i += 1;
                continue;
            }
            "tomorrow" | "besok" => {
                day_offset = Some(1);
                i += 1;
                continue;
            }
            _ => {}
        }

        if let Ok(t) = NaiveTime::parse_from_str(tok, "%H:%M") {
            parsed_time = Some(t);
            if day_offset.is_none() {
                day_offset = Some(0);
            }
            i += 1;
            continue;
        }

        title_parts.push(tok.to_string());
        i += 1;
    }

    let due_at = day_offset.map(|offset| {
        let now = Local::now();
        let target_date = (now + Duration::days(offset)).date_naive();
        let target_time = parsed_time.unwrap_or_else(|| NaiveTime::from_hms_opt(18, 0, 0).expect("valid time"));
        let naive_dt = target_date.and_time(target_time);
        Local
            .from_local_datetime(&naive_dt)
            .single()
            .unwrap_or(now)
            .timestamp_millis()
    });

    let title = title_parts.join(" ").trim().to_string();
    ParsedQuickTask {
        title: if title.is_empty() { input.trim().to_string() } else { title },
        project_hint,
        tags,
        priority,
        estimated_pomodoros,
        due_at,
    }
}

/// Safe offline arithmetic evaluator for Command Palette (`= (25*4)/2`).
pub fn eval_math(expr: &str) -> Option<f64> {
    let chars: Vec<char> = expr.chars().filter(|c| !c.is_whitespace()).collect();
    if chars.is_empty() {
        return None;
    }
    let mut pos = 0;
    let val = parse_expr(&chars, &mut pos)?;
    if pos == chars.len() && val.is_finite() {
        Some(val)
    } else {
        None
    }
}

fn parse_expr(chars: &[char], pos: &mut usize) -> Option<f64> {
    let mut left = parse_term(chars, pos)?;
    while *pos < chars.len() {
        match chars[*pos] {
            '+' => {
                *pos += 1;
                left += parse_term(chars, pos)?;
            }
            '-' => {
                *pos += 1;
                left -= parse_term(chars, pos)?;
            }
            _ => break,
        }
    }
    Some(left)
}

fn parse_term(chars: &[char], pos: &mut usize) -> Option<f64> {
    let mut left = parse_factor(chars, pos)?;
    while *pos < chars.len() {
        match chars[*pos] {
            '*' => {
                *pos += 1;
                left *= parse_factor(chars, pos)?;
            }
            '/' => {
                *pos += 1;
                let rhs = parse_factor(chars, pos)?;
                if rhs.abs() < f64::EPSILON {
                    return None;
                }
                left /= rhs;
            }
            '%' => {
                *pos += 1;
                let rhs = parse_factor(chars, pos)?;
                if rhs.abs() < f64::EPSILON {
                    return None;
                }
                left %= rhs;
            }
            _ => break,
        }
    }
    Some(left)
}

fn parse_factor(chars: &[char], pos: &mut usize) -> Option<f64> {
    if *pos >= chars.len() {
        return None;
    }
    if chars[*pos] == '-' {
        *pos += 1;
        return Some(-parse_factor(chars, pos)?);
    }
    if chars[*pos] == '+' {
        *pos += 1;
        return parse_factor(chars, pos);
    }
    if chars[*pos] == '(' {
        *pos += 1;
        let val = parse_expr(chars, pos)?;
        if *pos >= chars.len() || chars[*pos] != ')' {
            return None;
        }
        *pos += 1;
        return Some(val);
    }
    let start = *pos;
    while *pos < chars.len() && (chars[*pos].is_ascii_digit() || chars[*pos] == '.') {
        *pos += 1;
    }
    if start == *pos {
        return None;
    }
    let num_str: String = chars[start..*pos].iter().collect();
    num_str.parse::<f64>().ok()
}

pub fn parse_command_input(raw: &str) -> CommandAction {
    let trimmed = raw.trim();
    if let Some(math_expr) = trimmed.strip_prefix('=') {
        if let Some(res) = eval_math(math_expr) {
            return CommandAction::Calculate {
                expression: math_expr.trim().to_string(),
                result: res,
            };
        }
    }

    if let Some(cmd_body) = trimmed.strip_prefix('>') {
        let cmd = cmd_body.trim();
        let mut parts = cmd.splitn(2, char::is_whitespace);
        let head = parts.next().unwrap_or("").to_lowercase();
        let rest = parts.next().unwrap_or("").trim();

        match head.as_str() {
            "pomo" | "focus" if rest == "toggle" => {
                return CommandAction::ToggleInteractiveWallpaper;
            }
            "pomo" | "timer" => {
                let mins = rest.parse::<i64>().unwrap_or(25).clamp(1, 180);
                return CommandAction::StartPomodoro { minutes: mins };
            }
            "task" | "todo" | "t" => {
                return CommandAction::CreateTask(parse_quick_task(rest));
            }
            "note" | "n" => {
                return CommandAction::CreateNote {
                    content: rest.to_string(),
                };
            }
            "theme" | "th" => {
                return CommandAction::SwitchTheme {
                    query: rest.to_string(),
                };
            }
            "sound" | "vol" => {
                let mut sp = rest.split_whitespace();
                let track = sp.next().unwrap_or("rain_glass").to_string();
                let vol = sp
                    .next()
                    .and_then(|v| v.parse::<f64>().ok())
                    .map(|v| if v > 1.0 { v / 100.0 } else { v })
                    .unwrap_or(0.6)
                    .clamp(0.0, 1.0);
                return CommandAction::SetSoundVolume {
                    track_hint: track,
                    volume: vol,
                };
            }
            "overlay" => return CommandAction::ToggleOverlay,
            "sleep" | "mute" => return CommandAction::SleepAll,
            _ => {}
        }
    }

    CommandAction::Search {
        query: trimmed.to_string(),
    }
}
