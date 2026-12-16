use std::io::Cursor;

use exif::{In, Reader, Tag};
use image::DynamicImage;

/// Reads EXIF Orientation tag (1..=8) from raw image bytes and transforms `img`
/// upright so portrait smartphone photos never appear sideways.
pub fn apply_exif_orientation(raw_bytes: &[u8], img: DynamicImage) -> DynamicImage {
    let mut cursor = Cursor::new(raw_bytes);
    let Ok(exif_data) = Reader::new().read_from_container(&mut cursor) else {
        return img;
    };
    let Some(field) = exif_data.get_field(Tag::Orientation, In::PRIMARY) else {
        return img;
    };
    let Some(orientation) = field.value.get_uint(0) else {
        return img;
    };

    match orientation {
        2 => img.fliph(),
        3 => img.rotate180(),
        4 => img.flipv(),
        5 => img.rotate90().fliph(),
        6 => img.rotate90(),
        7 => img.rotate270().fliph(),
        8 => img.rotate270(),
        _ => img,
    }
}
