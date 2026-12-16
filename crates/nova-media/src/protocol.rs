use std::path::{Path, PathBuf};

use mochi_core::DomainError;

/// Formats a zero-copy `nova-asset` URL compatible with the host WebView.
/// WebView2 on Windows resolves custom schemes via `http://<scheme>.localhost/<path>`.
pub fn format_nova_asset_url(rel_path: &str) -> String {
    let trimmed = rel_path.trim_start_matches('/');
    #[cfg(target_os = "windows")]
    {
        format!("http://nova-asset.localhost/{trimmed}")
    }
    #[cfg(not(target_os = "windows"))]
    {
        format!("nova-asset://localhost/{trimmed}")
    }
}

/// Strictly validates and resolves a URI path under `nova-asset` into an allowlisted
/// directory (`user_photos/` or `themes/`) inside `app_data_dir`.
/// Rejects null bytes, backslashes, drive prefixes, and `..` path traversal.
pub fn resolve_safe_asset_path(
    app_data_dir: &Path,
    uri_path: &str,
) -> Result<(PathBuf, &'static str), DomainError> {
    if uri_path.contains('\0') || uri_path.contains('\\') {
        return Err(DomainError::Validation("Forbidden path characters".into()));
    }

    let cleaned = uri_path.trim_start_matches('/');
    let mut segments = cleaned.split('/').filter(|s| !s.is_empty());
    let Some(root_seg) = segments.next() else {
        return Err(DomainError::Validation("Empty asset path".into()));
    };

    let (sandbox_subdir, rel_parts): (&str, Vec<&str>) = match root_seg {
        "photos" => ("user_photos", segments.collect()),
        "themes" => ("themes", segments.collect()),
        "app_icons" => ("app_icons", segments.collect()),
        "pets" => ("pets", segments.collect()),
        _ => {
            return Err(DomainError::Validation(format!(
                "Unrecognized asset namespace: {root_seg}"
            )))
        }
    };

    if rel_parts.is_empty() {
        return Err(DomainError::Validation("Missing asset filename".into()));
    }
    for part in &rel_parts {
        if *part == "." || *part == ".." || part.contains(':') {
            return Err(DomainError::Validation("Path traversal rejected".into()));
        }
    }

    let sandbox_root = app_data_dir.join(sandbox_subdir);
    let mut candidate = sandbox_root.clone();
    for part in &rel_parts {
        candidate.push(part);
    }

    let canonical_root = std::fs::canonicalize(&sandbox_root)
        .map_err(|_| DomainError::NotFound("Asset root missing".into()))?;
    let canonical_target = std::fs::canonicalize(&candidate)
        .map_err(|_| DomainError::NotFound("Asset file not found".into()))?;

    if !canonical_target.starts_with(&canonical_root) {
        return Err(DomainError::Validation(
            "Resolved path escaped asset sandbox".into(),
        ));
    }

    let mime = match canonical_target
        .extension()
        .and_then(|s| s.to_str())
        .map(|s| s.to_ascii_lowercase())
        .as_deref()
    {
        Some("webp") => "image/webp",
        Some("png") => "image/png",
        Some("jpg") | Some("jpeg") => "image/jpeg",
        Some("gif") => "image/gif",
        Some("svg") => "image/svg+xml",
        _ => "application/octet-stream",
    };

    Ok((canonical_target, mime))
}
