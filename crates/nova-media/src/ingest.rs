use std::io::Cursor;
use std::path::{Path, PathBuf};

use chrono::Utc;
use fast_image_resize::images::Image;
use fast_image_resize::{FilterType, ResizeAlg, ResizeOptions, Resizer};
use futures::stream::{self, StreamExt};
use image::{DynamicImage, GenericImageView, ImageFormat};
use mochi_core::{DomainError, UserPhoto};
use sha2::{Digest, Sha256};
use sqlx::{Row, SqlitePool};
use tracing::info;
use uuid::Uuid;

use crate::exif::apply_exif_orientation;
use crate::protocol::format_nova_asset_url;

const MAX_SOURCE_BYTES: usize = 30 * 1024 * 1024;
const DISPLAY_MAX_EDGE: u32 = 1200;
const THUMB_MAX_EDGE: u32 = 280;

struct EncodedOutputs {
    display_webp: Vec<u8>,
    thumb_webp: Vec<u8>,
    width_px: i64,
    height_px: i64,
}

fn target_dimensions(w: u32, h: u32, max_edge: u32) -> (u32, u32) {
    let longest = w.max(h);
    if longest <= max_edge || longest == 0 {
        return (w.max(1), h.max(1));
    }
    let scale = max_edge as f64 / longest as f64;
    let nw = ((w as f64) * scale).round().max(1.0) as u32;
    let nh = ((h as f64) * scale).round().max(1.0) as u32;
    (nw, nh)
}

fn resize_with_simd(img: &DynamicImage, target_w: u32, target_h: u32) -> Result<DynamicImage, String> {
    let (src_w, src_h) = img.dimensions();
    if src_w == target_w && src_h == target_h {
        return Ok(img.clone());
    }
    let rgba = img.to_rgba8();
    let src_image = Image::from_vec_u8(src_w, src_h, rgba.into_raw(), fast_image_resize::PixelType::U8x4)
        .map_err(|e| format!("src buffer error: {e}"))?;
    let mut dst_image = Image::new(target_w, target_h, fast_image_resize::PixelType::U8x4);
    let mut resizer = Resizer::new();
    let opts = ResizeOptions::new().resize_alg(ResizeAlg::Convolution(FilterType::Lanczos3));
    resizer
        .resize(&src_image, &mut dst_image, &opts)
        .map_err(|e| format!("simd resize failed: {e}"))?;
    let out_buf = dst_image.into_vec();
    let out_rgba = image::RgbaImage::from_raw(target_w, target_h, out_buf)
        .ok_or_else(|| "invalid resized rgba buffer".to_string())?;
    Ok(DynamicImage::ImageRgba8(out_rgba))
}

fn encode_webp(img: &DynamicImage) -> Result<Vec<u8>, String> {
    let mut out = Vec::new();
    let mut cursor = Cursor::new(&mut out);
    img.write_to(&mut cursor, ImageFormat::WebP)
        .map_err(|e| format!("webp encode error: {e}"))?;
    Ok(out)
}

pub fn build_user_photo_urls(display_rel_path: &str, thumb_rel_path: &str) -> (String, String) {
    (
        format_nova_asset_url(display_rel_path),
        format_nova_asset_url(thumb_rel_path),
    )
}

/// Decodes, EXIF-orients, deduplicates by SHA-256, SIMD-resizes, encodes WebP display
/// and thumbnail copies, and persists metadata to `user_photos`.
pub async fn ingest_user_photo(
    source_path: &Path,
    app_data_dir: &Path,
    pool: &SqlitePool,
) -> Result<UserPhoto, DomainError> {
    let raw_bytes = tokio::fs::read(source_path)
        .await
        .map_err(|e| DomainError::Io(e.to_string()))?;
    if raw_bytes.len() > MAX_SOURCE_BYTES {
        return Err(DomainError::Validation(
            "Foto terlalu besar (maksimal 30 MB per file)".into(),
        ));
    }

    let mut hasher = Sha256::new();
    hasher.update(&raw_bytes);
    let content_sha256 = format!("{:x}", hasher.finalize());

    // Instant deduplication if already ingested & active
    if let Some(existing) = sqlx::query(
        "SELECT id, content_sha256, original_filename, display_rel_path, thumb_rel_path, width_px, height_px, file_size_bytes, caption, created_at
         FROM user_photos WHERE content_sha256 = ?1 AND deleted_at IS NULL LIMIT 1",
    )
    .bind(&content_sha256)
    .fetch_optional(pool)
    .await
    .map_err(|e| DomainError::Database(e.to_string()))?
    {
        let display_rel: String = existing.get("display_rel_path");
        let thumb_rel: String = existing.get("thumb_rel_path");
        let (display_url, thumb_url) = build_user_photo_urls(&display_rel, &thumb_rel);
        return Ok(UserPhoto {
            id: existing.get("id"),
            content_sha256: existing.get("content_sha256"),
            original_filename: existing.get("original_filename"),
            display_rel_path: display_rel,
            thumb_rel_path: thumb_rel,
            display_url,
            thumb_url,
            width_px: existing.get("width_px"),
            height_px: existing.get("height_px"),
            file_size_bytes: existing.get("file_size_bytes"),
            caption: existing.get::<Option<String>, _>("caption").unwrap_or_default(),
            created_at: existing.get("created_at"),
        });
    }

    let encoded = tokio::task::spawn_blocking(move || -> Result<EncodedOutputs, String> {
        let decoded = image::load_from_memory(&raw_bytes).map_err(|e| format!("decode error: {e}"))?;
        let oriented = apply_exif_orientation(&raw_bytes, decoded);
        let (orig_w, orig_h) = oriented.dimensions();
        let (disp_w, disp_h) = target_dimensions(orig_w, orig_h, DISPLAY_MAX_EDGE);
        let (th_w, th_h) = target_dimensions(orig_w, orig_h, THUMB_MAX_EDGE);

        let disp_img = resize_with_simd(&oriented, disp_w, disp_h)?;
        let th_img = resize_with_simd(&disp_img, th_w, th_h)?;

        Ok(EncodedOutputs {
            display_webp: encode_webp(&disp_img)?,
            thumb_webp: encode_webp(&th_img)?,
            width_px: disp_w as i64,
            height_px: disp_h as i64,
        })
    })
    .await
    .map_err(|e| DomainError::Io(e.to_string()))?
    .map_err(DomainError::Validation)?;

    let photo_id = Uuid::now_v7().to_string();
    let filename = format!("{photo_id}.webp");
    let display_rel_path = format!("photos/{filename}");
    let thumb_rel_path = format!("photos/thumbs/{filename}");

    let photos_dir = app_data_dir.join("user_photos");
    let thumbs_dir = photos_dir.join("thumbs");
    tokio::fs::create_dir_all(&thumbs_dir)
        .await
        .map_err(|e| DomainError::Io(e.to_string()))?;

    let display_disk = photos_dir.join(&filename);
    let thumb_disk = thumbs_dir.join(&filename);
    tokio::fs::write(&display_disk, &encoded.display_webp)
        .await
        .map_err(|e| DomainError::Io(e.to_string()))?;
    tokio::fs::write(&thumb_disk, &encoded.thumb_webp)
        .await
        .map_err(|e| DomainError::Io(e.to_string()))?;

    let original_filename = source_path
        .file_name()
        .and_then(|s| s.to_str())
        .unwrap_or("photo.webp")
        .to_string();
    let file_size_bytes = encoded.display_webp.len() as i64;
    let now = Utc::now().timestamp_millis();

    // Clean up any previously soft-deleted row sharing this sha256 so UNIQUE constraint never fails
    sqlx::query("DELETE FROM user_photos WHERE content_sha256 = ?1 AND deleted_at IS NOT NULL")
        .bind(&content_sha256)
        .execute(pool)
        .await
        .map_err(|e| DomainError::Database(e.to_string()))?;

    sqlx::query(
        "INSERT INTO user_photos (id, content_sha256, original_filename, display_rel_path, thumb_rel_path, width_px, height_px, file_size_bytes, caption, created_at, deleted_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, '', ?9, NULL)",
    )
    .bind(&photo_id)
    .bind(&content_sha256)
    .bind(&original_filename)
    .bind(&display_rel_path)
    .bind(&thumb_rel_path)
    .bind(encoded.width_px)
    .bind(encoded.height_px)
    .bind(file_size_bytes)
    .bind(now)
    .execute(pool)
    .await
    .map_err(|e| DomainError::Database(e.to_string()))?;

    let (display_url, thumb_url) = build_user_photo_urls(&display_rel_path, &thumb_rel_path);
    info!(id = %photo_id, w = encoded.width_px, h = encoded.height_px, bytes = file_size_bytes, "Ingested user photo");

    Ok(UserPhoto {
        id: photo_id,
        content_sha256,
        original_filename,
        display_rel_path,
        thumb_rel_path,
        display_url,
        thumb_url,
        width_px: encoded.width_px,
        height_px: encoded.height_px,
        file_size_bytes,
        caption: String::new(),
        created_at: now,
    })
}

/// Batch ingests multiple local photos concurrently with bounded parallelism (4 workers).
pub async fn batch_ingest_photos(
    paths: Vec<PathBuf>,
    app_data_dir: PathBuf,
    pool: SqlitePool,
) -> Vec<Result<UserPhoto, DomainError>> {
    stream::iter(paths)
        .map(|p| {
            let dir = app_data_dir.clone();
            let db = pool.clone();
            async move { ingest_user_photo(&p, &dir, &db).await }
        })
        .buffer_unordered(4)
        .collect()
        .await
}

/// Purges soft-deleted photo WebP files and rows older than 30 days.
pub async fn purge_orphan_photo_files(
    app_data_dir: &Path,
    pool: &SqlitePool,
) -> Result<usize, DomainError> {
    let cutoff = Utc::now().timestamp_millis() - (30_i64 * 86_400 * 1000);
    let rows = sqlx::query(
        "SELECT id, display_rel_path, thumb_rel_path FROM user_photos WHERE deleted_at IS NOT NULL AND deleted_at < ?1",
    )
    .bind(cutoff)
    .fetch_all(pool)
    .await
    .map_err(|e| DomainError::Database(e.to_string()))?;

    let mut removed = 0;
    for r in &rows {
        let id: String = r.get("id");
        let disp: String = r.get("display_rel_path");
        let th: String = r.get("thumb_rel_path");
        for rel in [disp, th] {
            if let Some(sub) = rel.strip_prefix("photos/") {
                let fp = app_data_dir.join("user_photos").join(sub);
                let _ = tokio::fs::remove_file(fp).await;
            }
        }
        sqlx::query("DELETE FROM user_photos WHERE id = ?1")
            .bind(&id)
            .execute(pool)
            .await
            .map_err(|e| DomainError::Database(e.to_string()))?;
        removed += 1;
    }
    Ok(removed)
}
