use chrono::{DateTime, Local, NaiveDate, NaiveDateTime, TimeZone, Utc};

use crate::domain::{CreateTaskInput, Task};

#[derive(Debug, Clone)]
pub struct ParsedCalendarEvent {
    pub uid: String,
    pub title: String,
    pub description: String,
    pub location: String,
    pub start_at: i64,
    pub end_at: i64,
    pub is_all_day: bool,
    pub local_date_key: String,
}

/// Export scheduled/due tasks into standard RFC 5545 iCalendar (`.ics`) format.
pub fn export_tasks_to_ics(tasks: &[Task]) -> String {
    let mut out = String::from(
        "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//MochiDesk//Productivity OS//EN\r\nCALSCALE:GREGORIAN\r\n",
    );

    for t in tasks {
        let start_ms = t.scheduled_start_at.or(t.due_at);
        let Some(start) = start_ms else { continue };
        let end = t.scheduled_end_at.unwrap_or(start + (t.estimated_pomodoros.max(1) * 30 * 60 * 1000));

        let Some(start_dt) = DateTime::<Utc>::from_timestamp_millis(start) else { continue };
        let Some(end_dt) = DateTime::<Utc>::from_timestamp_millis(end) else { continue };

        let summary = escape_ics(&t.title);
        let desc = escape_ics(&t.description_md);

        out.push_str("BEGIN:VEVENT\r\n");
        out.push_str(&format!("UID:{}@mochidesk.local\r\n", t.id));
        out.push_str(&format!("DTSTAMP:{}\r\n", Utc::now().format("%Y%m%dT%H%M%SZ")));
        out.push_str(&format!("DTSTART:{}\r\n", start_dt.format("%Y%m%dT%H%M%SZ")));
        out.push_str(&format!("DTEND:{}\r\n", end_dt.format("%Y%m%dT%H%M%SZ")));
        out.push_str(&format!("SUMMARY:{}\r\n", summary));
        if !desc.is_empty() {
            out.push_str(&format!("DESCRIPTION:{}\r\n", desc));
        }
        out.push_str("END:VEVENT\r\n");
    }

    out.push_str("END:VCALENDAR\r\n");
    out
}

/// Parse VEVENT blocks from an offline `.ics` calendar file into task creation inputs.
pub fn parse_ics_to_tasks(ics_content: &str) -> Vec<CreateTaskInput> {
    let mut results = Vec::new();
    let unfolded = ics_content.replace("\r\n ", "").replace("\n ", "");
    let mut in_event = false;
    let mut summary: Option<String> = None;
    let mut description: Option<String> = None;
    let mut dtstart: Option<i64> = None;
    let mut dtend: Option<i64> = None;

    for raw_line in unfolded.lines() {
        let line = raw_line.trim();
        if line == "BEGIN:VEVENT" {
            in_event = true;
            summary = None;
            description = None;
            dtstart = None;
            dtend = None;
            continue;
        }
        if line == "END:VEVENT" {
            if in_event {
                if let Some(title) = summary.take() {
                    if !title.is_empty() {
                        results.push(CreateTaskInput {
                            title,
                            project_id: None,
                            parent_task_id: None,
                            description_md: description.take(),
                            status: Some("todo".into()),
                            priority: Some(3),
                            quest_type: Some("side".into()),
                            estimated_pomodoros: Some(1),
                            due_at: dtstart,
                            scheduled_start_at: dtstart,
                            scheduled_end_at: dtend,
                            recurrence_rule: None,
                            tags: vec!["calendar".into()],
                        });
                    }
                }
            }
            in_event = false;
            continue;
        }
        if !in_event {
            continue;
        }

        if let Some((key_part, val)) = line.split_once(':') {
            let key = key_part.split(';').next().unwrap_or("");
            match key {
                "SUMMARY" => summary = Some(unescape_ics(val)),
                "DESCRIPTION" => description = Some(unescape_ics(val)),
                "DTSTART" => dtstart = parse_ics_timestamp(val),
                "DTEND" => dtend = parse_ics_timestamp(val),
                _ => {}
            }
        }
    }

    results
}

/// Parse VEVENT blocks from an `.ics` feed or file into local calendar cache entries.
pub fn parse_ics_to_calendar_events(ics_content: &str) -> Vec<ParsedCalendarEvent> {
    let mut results = Vec::new();
    let unfolded = ics_content.replace("\r\n ", "").replace("\n ", "");
    let mut in_event = false;
    let mut uid: Option<String> = None;
    let mut summary: Option<String> = None;
    let mut description = String::new();
    let mut location = String::new();
    let mut dtstart: Option<(i64, bool)> = None;
    let mut dtend: Option<(i64, bool)> = None;

    for raw_line in unfolded.lines() {
        let line = raw_line.trim();
        if line == "BEGIN:VEVENT" {
            in_event = true;
            uid = None;
            summary = None;
            description.clear();
            location.clear();
            dtstart = None;
            dtend = None;
            continue;
        }
        if line == "END:VEVENT" {
            if in_event {
                if let (Some(title), Some((start_at, is_all_day))) = (summary.take(), dtstart) {
                    if !title.is_empty() {
                        let end_at = dtend
                            .map(|(e, _)| e)
                            .unwrap_or_else(|| start_at + if is_all_day { 86_400_000 } else { 3_600_000 });
                        let local_date_key = DateTime::<Utc>::from_timestamp_millis(start_at)
                            .map(|dt| dt.with_timezone(&Local).format("%Y-%m-%d").to_string())
                            .unwrap_or_else(|| Local::now().format("%Y-%m-%d").to_string());
                        let ext_uid = uid.take().unwrap_or_else(|| format!("{title}:{start_at}"));
                        results.push(ParsedCalendarEvent {
                            uid: ext_uid,
                            title,
                            description: description.clone(),
                            location: location.clone(),
                            start_at,
                            end_at,
                            is_all_day,
                            local_date_key,
                        });
                    }
                }
            }
            in_event = false;
            continue;
        }
        if !in_event {
            continue;
        }
        if let Some((key_part, val)) = line.split_once(':') {
            let key = key_part.split(';').next().unwrap_or("");
            match key {
                "UID" => uid = Some(val.trim().to_string()),
                "SUMMARY" => summary = Some(unescape_ics(val)),
                "DESCRIPTION" => description = unescape_ics(val),
                "LOCATION" => location = unescape_ics(val),
                "DTSTART" => {
                    let is_date = key_part.contains("VALUE=DATE") || val.trim().len() == 8;
                    if let Some(ts) = parse_ics_timestamp(val) {
                        dtstart = Some((ts, is_date));
                    }
                }
                "DTEND" => {
                    let is_date = key_part.contains("VALUE=DATE") || val.trim().len() == 8;
                    if let Some(ts) = parse_ics_timestamp(val) {
                        dtend = Some((ts, is_date));
                    }
                }
                _ => {}
            }
        }
    }
    results
}

fn parse_ics_timestamp(val: &str) -> Option<i64> {
    let clean = val.trim();
    if let Ok(ndt) = NaiveDateTime::parse_from_str(clean.trim_end_matches('Z'), "%Y%m%dT%H%M%S") {
        return Some(Utc.from_utc_datetime(&ndt).timestamp_millis());
    }
    if let Ok(nd) = NaiveDate::parse_from_str(clean, "%Y%m%d") {
        let ndt = nd.and_hms_opt(9, 0, 0)?;
        return Some(Utc.from_utc_datetime(&ndt).timestamp_millis());
    }
    None
}

fn escape_ics(s: &str) -> String {
    s.replace('\\', "\\\\")
        .replace('\n', "\\n")
        .replace(',', "\\,")
        .replace(';', "\\;")
}

fn unescape_ics(s: &str) -> String {
    s.replace("\\n", "\n")
        .replace("\\,", ",")
        .replace("\\;", ";")
        .replace("\\\\", "\\")
}
