pub mod exif;
pub mod ingest;
pub mod protocol;

pub use ingest::{batch_ingest_photos, build_user_photo_urls, ingest_user_photo, purge_orphan_photo_files};
pub use protocol::{format_nova_asset_url, resolve_safe_asset_path};

#[cfg(test)]
mod tests {
    use super::*;
    use image::{DynamicImage, ImageBuffer, Rgb};
    use sqlx::sqlite::SqlitePoolOptions;

    #[test]
    fn test_nova_asset_path_traversal_blocked() {
        let tmp = std::env::temp_dir().join(format!("nova_media_proto_{}", uuid::Uuid::now_v7()));
        let photos_dir = tmp.join("user_photos");
        std::fs::create_dir_all(&photos_dir).unwrap();
        let file_path = photos_dir.join("test.webp");
        std::fs::write(&file_path, b"webp-dummy").unwrap();

        // Valid asset inside sandbox
        let ok = resolve_safe_asset_path(&tmp, "/photos/test.webp").unwrap();
        assert_eq!(ok.1, "image/webp");

        // Blocked attempts
        assert!(resolve_safe_asset_path(&tmp, "/photos/../mochidesk.db").is_err());
        assert!(resolve_safe_asset_path(&tmp, "/photos/..\\secret.txt").is_err());
        assert!(resolve_safe_asset_path(&tmp, "/unknown/test.webp").is_err());
        assert!(resolve_safe_asset_path(&tmp, "/photos/test.webp\0.png").is_err());

        let _ = std::fs::remove_dir_all(&tmp);
    }

    #[tokio::test]
    async fn test_exif_orientation_simd_resize_and_dedup() {
        let tmp = std::env::temp_dir().join(format!("nova_media_ingest_{}", uuid::Uuid::now_v7()));
        std::fs::create_dir_all(&tmp).unwrap();

        let pool = SqlitePoolOptions::new()
            .connect("sqlite::memory:")
            .await
            .unwrap();
        sqlx::query(
            "CREATE TABLE user_photos (
                id TEXT PRIMARY KEY,
                content_sha256 TEXT NOT NULL UNIQUE,
                original_filename TEXT NOT NULL,
                display_rel_path TEXT NOT NULL,
                thumb_rel_path TEXT NOT NULL,
                width_px INTEGER NOT NULL,
                height_px INTEGER NOT NULL,
                file_size_bytes INTEGER NOT NULL,
                caption TEXT DEFAULT '',
                created_at INTEGER NOT NULL,
                deleted_at INTEGER
            );",
        )
        .execute(&pool)
        .await
        .unwrap();

        // Create oversized 1800x900 PNG sample
        let img_buf: ImageBuffer<Rgb<u8>, Vec<u8>> =
            ImageBuffer::from_fn(1800, 900, |x, y| Rgb([(x % 255) as u8, (y % 255) as u8, 128]));
        let src_png = tmp.join("sample.png");
        DynamicImage::ImageRgb8(img_buf).save(&src_png).unwrap();

        // First ingest resizes <= 1200px
        let first = ingest_user_photo(&src_png, &tmp, &pool).await.unwrap();
        assert_eq!(first.width_px, 1200);
        assert_eq!(first.height_px, 600);
        assert!(first.display_rel_path.starts_with("photos/"));

        // Second ingest deduplicates to exact same ID & SHA-256
        let second = ingest_user_photo(&src_png, &tmp, &pool).await.unwrap();
        assert_eq!(first.id, second.id);
        assert_eq!(first.content_sha256, second.content_sha256);

        let _ = std::fs::remove_dir_all(&tmp);
    }
}
