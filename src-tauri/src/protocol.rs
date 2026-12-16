use mochi_db::MochiDb;
use tauri::http::{header, Response, StatusCode};

/// Registers the sandboxed zero-copy `nova-asset://` protocol (mapped to
/// `http://nova-asset.localhost/` on Windows WebView2) serving user WebP photos
/// and theme packs safely from `%LOCALAPPDATA%/SupernovaLabs/NovaWalldesk`.
pub fn register_nova_asset_protocol<R: tauri::Runtime>(
    builder: tauri::Builder<R>,
) -> tauri::Builder<R> {
    builder.register_asynchronous_uri_scheme_protocol("nova-asset", |_ctx, request, responder| {
        let uri_path = request.uri().path().to_string();
        tauri::async_runtime::spawn(async move {
            let app_data_dir = MochiDb::default_data_dir();
            let resp = match nova_media::resolve_safe_asset_path(&app_data_dir, &uri_path) {
                Ok((disk_path, mime)) => match tokio::fs::read(&disk_path).await {
                    Ok(bytes) => Response::builder()
                        .status(StatusCode::OK)
                        .header(header::CONTENT_TYPE, mime)
                        .header(header::CACHE_CONTROL, "public, max-age=31536000, immutable")
                        .body(bytes)
                        .unwrap_or_else(|_| {
                            Response::builder()
                                .status(StatusCode::INTERNAL_SERVER_ERROR)
                                .body(Vec::new())
                                .unwrap()
                        }),
                    Err(_) => Response::builder()
                        .status(StatusCode::NOT_FOUND)
                        .body(b"Asset not found".to_vec())
                        .unwrap(),
                },
                Err(_) => Response::builder()
                    .status(StatusCode::FORBIDDEN)
                    .body(b"Forbidden asset path".to_vec())
                    .unwrap(),
            };
            responder.respond(resp);
        });
    })
}
