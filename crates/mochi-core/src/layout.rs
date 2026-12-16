use crate::domain::{SafeCanvasBounds, WorkAreaBounds};

/// Computes the collision-free desktop canvas inside `work_area` after reserving
/// space for OS desktop icons (`left`, `right`, or `none`).
pub fn compute_safe_canvas(
    work_area: &WorkAreaBounds,
    safe_zone: &str,
    margin_px: i64,
) -> SafeCanvasBounds {
    let total_w = work_area.width.max(320) as f64;
    let total_h = work_area.height.max(240) as f64;
    let clamped_margin = (margin_px.max(0) as f64).min(total_w * 0.35);
    let edge_pad = 16.0;

    match safe_zone {
        "left" => SafeCanvasBounds {
            x: clamped_margin + edge_pad,
            y: edge_pad,
            width: (total_w - clamped_margin - edge_pad * 2.0).max(240.0),
            height: (total_h - edge_pad * 2.0).max(200.0),
        },
        "right" => SafeCanvasBounds {
            x: edge_pad,
            y: edge_pad,
            width: (total_w - clamped_margin - edge_pad * 2.0).max(240.0),
            height: (total_h - edge_pad * 2.0).max(200.0),
        },
        _ => SafeCanvasBounds {
            x: edge_pad,
            y: edge_pad,
            width: (total_w - edge_pad * 2.0).max(240.0),
            height: (total_h - edge_pad * 2.0).max(200.0),
        },
    }
}

/// Converts normalized `(0.0..1.0)` board coordinates into safe pixel bounds.
pub fn resolve_board_rect(
    safe: &SafeCanvasBounds,
    norm_x: f64,
    norm_y: f64,
    norm_w: f64,
    norm_h: f64,
) -> (f64, f64, f64, f64) {
    let w = (norm_w.clamp(0.1, 1.0) * safe.width).round();
    let h = (norm_h.clamp(0.08, 1.0) * safe.height).round();
    let x = (safe.x + norm_x.clamp(0.0, 0.95) * safe.width).round();
    let y = (safe.y + norm_y.clamp(0.0, 0.95) * safe.height).round();
    (x, y, w, h)
}
