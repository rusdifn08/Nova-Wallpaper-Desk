use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use base64::Engine;
use chrono::{DateTime, Local, NaiveDate, Utc};
use mochi_core::ics::ParsedCalendarEvent;
use mochi_core::DomainError;
use mochi_db::repos_v2;
use rand::RngCore;
use serde::Deserialize;
use sha2::{Digest, Sha256};
use sqlx::SqlitePool;
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::TcpListener;
use tracing::{debug, info};

const KEYRING_SERVICE: &str = "MochiDesk.GoogleCalendar";
const KEYRING_USER: &str = "oauth_refresh_token";
const GOOGLE_AUTH_URL: &str = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_URL: &str = "https://oauth2.googleapis.com/token";
const GOOGLE_EVENTS_URL: &str = "https://www.googleapis.com/calendar/v3/calendars/primary/events";

pub fn generate_pkce_pair() -> (String, String) {
    let mut raw = [0u8; 32];
    rand::thread_rng().fill_bytes(&mut raw);
    let verifier = URL_SAFE_NO_PAD.encode(raw);
    let digest = Sha256::digest(verifier.as_bytes());
    let challenge = URL_SAFE_NO_PAD.encode(digest);
    (verifier, challenge)
}

pub fn store_refresh_token_in_keychain(token: &str) -> Result<(), DomainError> {
    let entry = keyring::Entry::new(KEYRING_SERVICE, KEYRING_USER)
        .map_err(|e| DomainError::Security(e.to_string()))?;
    entry
        .set_password(token)
        .map_err(|e| DomainError::Security(format!("OS Keychain store failed: {e}")))
}

pub fn load_refresh_token_from_keychain() -> Result<String, DomainError> {
    let entry = keyring::Entry::new(KEYRING_SERVICE, KEYRING_USER)
        .map_err(|e| DomainError::Security(e.to_string()))?;
    entry
        .get_password()
        .map_err(|e| DomainError::Security(format!("No Google token in OS Keychain: {e}")))
}

pub fn delete_refresh_token_from_keychain() -> Result<(), DomainError> {
    if let Ok(entry) = keyring::Entry::new(KEYRING_SERVICE, KEYRING_USER) {
        let _ = entry.delete_credential();
    }
    Ok(())
}

fn open_system_browser(url: &str) -> Result<(), DomainError> {
    #[cfg(target_os = "windows")]
    {
        std::process::Command::new("rundll32")
            .args(["url.dll,FileProtocolHandler", url])
            .spawn()
            .map_err(|e| DomainError::Io(e.to_string()))?;
    }
    #[cfg(target_os = "macos")]
    {
        std::process::Command::new("open")
            .arg(url)
            .spawn()
            .map_err(|e| DomainError::Io(e.to_string()))?;
    }
    #[cfg(target_os = "linux")]
    {
        std::process::Command::new("xdg-open")
            .arg(url)
            .spawn()
            .map_err(|e| DomainError::Io(e.to_string()))?;
    }
    Ok(())
}

#[derive(Deserialize)]
struct TokenResponse {
    access_token: String,
    refresh_token: Option<String>,
}

/// Strictly opt-in Loopback OAuth2 PKCE flow bound to `127.0.0.1:0` (ephemeral port).
/// Refresh token is stored directly in the OS Keychain, never in SQLite.
pub async fn connect_google_calendar_pkce(
    pool: &SqlitePool,
    client_id: &str,
) -> Result<String, DomainError> {
    if client_id.trim().is_empty() {
        return Err(DomainError::Validation(
            "Google OAuth Client ID is required (or use a Private iCal URL without OAuth client setup)".into(),
        ));
    }

    let listener = TcpListener::bind("127.0.0.1:0")
        .await
        .map_err(|e| DomainError::Io(e.to_string()))?;
    let port = listener
        .local_addr()
        .map_err(|e| DomainError::Io(e.to_string()))?
        .port();
    let redirect_uri = format!("http://127.0.0.1:{port}/callback");
    let (verifier, challenge) = generate_pkce_pair();

    let auth_url = format!(
        "{GOOGLE_AUTH_URL}?client_id={}&redirect_uri={}&response_type=code&scope={}&code_challenge={challenge}&code_challenge_method=S256&access_type=offline&prompt=consent",
        url_encode(client_id.trim()),
        url_encode(&redirect_uri),
        url_encode("https://www.googleapis.com/auth/calendar.readonly"),
    );

    open_system_browser(&auth_url)?;

    let (mut socket, _) = tokio::time::timeout(
        std::time::Duration::from_secs(120),
        listener.accept(),
    )
    .await
    .map_err(|_| DomainError::Io("Timed out waiting for OAuth callback".into()))?
    .map_err(|e| DomainError::Io(e.to_string()))?;

    let mut buf = [0u8; 4096];
    let n = socket.read(&mut buf).await.unwrap_or(0);
    let req_str = String::from_utf8_lossy(&buf[..n]);
    let code = extract_query_param(&req_str, "code")
        .ok_or_else(|| DomainError::Security("Authorization code missing in OAuth callback".into()))?;

    let html = "HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\n\r\n<html><body style='font-family:sans-serif;text-align:center;padding:40px;background:#FFF9F2;color:#3B2B25'><h2>MochiDesk Connected!</h2><p>You can close this tab and return to MochiDesk.</p></body></html>";
    let _ = socket.write_all(html.as_bytes()).await;

    let client = reqwest::Client::new();
    let token_resp: TokenResponse = client
        .post(GOOGLE_TOKEN_URL)
        .form(&[
            ("client_id", client_id.trim()),
            ("code", &code),
            ("code_verifier", &verifier),
            ("grant_type", "authorization_code"),
            ("redirect_uri", &redirect_uri),
        ])
        .send()
        .await
        .map_err(|e| DomainError::Io(e.to_string()))?
        .json()
        .await
        .map_err(|e| DomainError::Io(e.to_string()))?;

    if let Some(rt) = token_resp.refresh_token {
        store_refresh_token_in_keychain(&rt)?;
    }

    let source = repos_v2::create_calendar_source(
        pool,
        "google_oauth",
        "Google Calendar",
        Some(client_id.trim().to_string()),
        "#38BDF8",
    )
    .await?;

    let _ = sync_google_with_access_token(pool, &source.id, &token_resp.access_token, None).await;
    info!(source_id = %source.id, "Google Calendar connected via PKCE + OS Keychain");
    Ok(source.id)
}

#[derive(Deserialize)]
struct GoogleEventsList {
    items: Option<Vec<GoogleEventItem>>,
    #[serde(rename = "nextSyncToken")]
    next_sync_token: Option<String>,
}

#[derive(Deserialize)]
struct GoogleEventItem {
    id: String,
    summary: Option<String>,
    description: Option<String>,
    location: Option<String>,
    status: Option<String>,
    start: Option<GoogleDateTime>,
    end: Option<GoogleDateTime>,
}

#[derive(Deserialize)]
struct GoogleDateTime {
    #[serde(rename = "dateTime")]
    date_time: Option<String>,
    date: Option<String>,
}

pub async fn sync_google_calendar(
    pool: &SqlitePool,
    source_id: &str,
    client_id: &str,
    sync_token: Option<String>,
) -> Result<i64, DomainError> {
    let refresh_token = load_refresh_token_from_keychain()?;
    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(12))
        .build()
        .map_err(|e| DomainError::Io(e.to_string()))?;

    let tok: TokenResponse = match client
        .post(GOOGLE_TOKEN_URL)
        .form(&[
            ("client_id", client_id),
            ("refresh_token", refresh_token.as_str()),
            ("grant_type", "refresh_token"),
        ])
        .send()
        .await
    {
        Ok(r) => r.json().await.map_err(|e| DomainError::Io(e.to_string()))?,
        Err(err) => {
            debug!("Offline during Google token refresh ({err}); keeping SQLite cache");
            return Err(DomainError::Io(err.to_string()));
        }
    };

    sync_google_with_access_token(pool, source_id, &tok.access_token, sync_token).await
}

async fn sync_google_with_access_token(
    pool: &SqlitePool,
    source_id: &str,
    access_token: &str,
    sync_token: Option<String>,
) -> Result<i64, DomainError> {
    let client = reqwest::Client::new();
    let mut url = format!("{GOOGLE_EVENTS_URL}?singleEvents=true&maxResults=100");
    if let Some(ref st) = sync_token {
        url.push_str(&format!("&syncToken={}", url_encode(st)));
    } else {
        let time_min = (Utc::now() - chrono::Duration::days(7)).to_rfc3339();
        url.push_str(&format!("&timeMin={}", url_encode(&time_min)));
    }

    let list: GoogleEventsList = client
        .get(&url)
        .bearer_auth(access_token)
        .send()
        .await
        .map_err(|e| DomainError::Io(e.to_string()))?
        .json()
        .await
        .map_err(|e| DomainError::Io(e.to_string()))?;

    let mut parsed = Vec::new();
    for item in list.items.unwrap_or_default() {
        if item.status.as_deref() == Some("cancelled") {
            continue;
        }
        let Some(ref start) = item.start else { continue };
        let (start_at, is_all_day) = parse_google_dt(start);
        let end_at = item
            .end
            .as_ref()
            .map(|e| parse_google_dt(e).0)
            .unwrap_or(start_at + 3_600_000);
        let local_date_key = DateTime::<Utc>::from_timestamp_millis(start_at)
            .map(|dt| dt.with_timezone(&Local).format("%Y-%m-%d").to_string())
            .unwrap_or_else(|| Local::now().format("%Y-%m-%d").to_string());

        parsed.push(ParsedCalendarEvent {
            uid: item.id,
            title: item.summary.unwrap_or_else(|| "(No title)".into()),
            description: item.description.unwrap_or_default(),
            location: item.location.unwrap_or_default(),
            start_at,
            end_at,
            is_all_day,
            local_date_key,
        });
    }

    let count = repos_v2::upsert_calendar_events_atomic(pool, source_id, &parsed).await?;
    repos_v2::update_source_sync_meta(pool, source_id, list.next_sync_token).await?;
    Ok(count)
}

fn parse_google_dt(dt: &GoogleDateTime) -> (i64, bool) {
    if let Some(ref iso) = dt.date_time {
        if let Ok(parsed) = DateTime::parse_from_rfc3339(iso) {
            return (parsed.timestamp_millis(), false);
        }
    }
    if let Some(ref d) = dt.date {
        if let Ok(nd) = NaiveDate::parse_from_str(d, "%Y-%m-%d") {
            if let Some(ndt) = nd.and_hms_opt(0, 0, 0) {
                return (DateTime::<Utc>::from_naive_utc_and_offset(ndt, Utc).timestamp_millis(), true);
            }
        }
    }
    (Utc::now().timestamp_millis(), false)
}

fn extract_query_param(http_req: &str, key: &str) -> Option<String> {
    let first_line = http_req.lines().next()?;
    let path = first_line.split_whitespace().nth(1)?;
    let query = path.split('?').nth(1)?;
    for pair in query.split('&') {
        if let Some((k, v)) = pair.split_once('=') {
            if k == key {
                return Some(url_decode(v));
            }
        }
    }
    None
}

fn url_encode(s: &str) -> String {
    let mut out = String::new();
    for b in s.bytes() {
        if b.is_ascii_alphanumeric() || matches!(b, b'-' | b'_' | b'.' | b'~') {
            out.push(b as char);
        } else {
            out.push_str(&format!("%{b:02X}"));
        }
    }
    out
}

fn url_decode(s: &str) -> String {
    let mut bytes = Vec::with_capacity(s.len());
    let raw = s.as_bytes();
    let mut i = 0;
    while i < raw.len() {
        if raw[i] == b'%' && i + 2 < raw.len() {
            if let Ok(val) = u8::from_str_radix(&s[i + 1..i + 3], 16) {
                bytes.push(val);
                i += 3;
                continue;
            }
        }
        bytes.push(if raw[i] == b'+' { b' ' } else { raw[i] });
        i += 1;
    }
    String::from_utf8_lossy(&bytes).to_string()
}
