use std::fs::File;
use std::path::Path;

use mochi_core::LocalAudioTrack;
use symphonia::core::audio::SampleBuffer;
use symphonia::core::codecs::DecoderOptions;
use symphonia::core::errors::Error as SymphoniaError;
use symphonia::core::formats::FormatOptions;
use symphonia::core::io::MediaSourceStream;
use symphonia::core::meta::MetadataOptions;
use symphonia::core::probe::Hint;
use walkdir::WalkDir;

pub fn scan_local_audio_folder(folder: &Path) -> Vec<LocalAudioTrack> {
    let mut tracks = Vec::new();
    if !folder.exists() {
        return tracks;
    }
    for entry in WalkDir::new(folder).max_depth(3).into_iter().filter_map(|e| e.ok()) {
        if !entry.file_type().is_file() {
            continue;
        }
        let path = entry.path();
        let Some(ext) = path.extension().and_then(|s| s.to_str()) else { continue };
        let lower = ext.to_lowercase();
        if matches!(lower.as_str(), "mp3" | "flac" | "ogg" | "wav") {
            let name = path
                .file_stem()
                .and_then(|s| s.to_str())
                .unwrap_or("Track")
                .to_string();
            tracks.push(LocalAudioTrack {
                name,
                path: path.to_string_lossy().to_string(),
                extension: lower,
            });
        }
    }
    tracks.sort_by(|a, b| a.name.cmp(&b.name));
    tracks
}

/// Decodes a local MP3/FLAC/OGG/WAV file into interleaved stereo f32 samples and resamples linearly if needed.
pub fn decode_audio_file(path: &Path, target_sample_rate: u32) -> Result<Vec<f32>, String> {
    let file = File::open(path).map_err(|e| e.to_string())?;
    let mss = MediaSourceStream::new(Box::new(file), Default::default());

    let mut hint = Hint::new();
    if let Some(ext) = path.extension().and_then(|s| s.to_str()) {
        hint.with_extension(ext);
    }

    let probed = symphonia::default::get_probe()
        .format(
            &hint,
            mss,
            &FormatOptions::default(),
            &MetadataOptions::default(),
        )
        .map_err(|e| e.to_string())?;

    let mut format = probed.format;
    let track = format
        .default_track()
        .ok_or_else(|| "No default audio track found".to_string())?;
    let track_id = track.id;
    let src_sr = track.codec_params.sample_rate.unwrap_or(target_sample_rate);
    let mut decoder = symphonia::default::get_codecs()
        .make(&track.codec_params, &DecoderOptions::default())
        .map_err(|e| e.to_string())?;

    let mut stereo_samples: Vec<f32> = Vec::new();

    loop {
        let packet = match format.next_packet() {
            Ok(p) => p,
            Err(SymphoniaError::IoError(ref e))
                if e.kind() == std::io::ErrorKind::UnexpectedEof =>
            {
                break
            }
            Err(_) => break,
        };

        if packet.track_id() != track_id {
            continue;
        }

        let decoded = match decoder.decode(&packet) {
            Ok(d) => d,
            Err(SymphoniaError::DecodeError(_)) => continue,
            Err(_) => break,
        };

        let spec = *decoded.spec();
        let channels = spec.channels.count().max(1);
        let mut buf = SampleBuffer::<f32>::new(decoded.capacity() as u64, spec);
        buf.copy_interleaved_ref(decoded);
        let raw = buf.samples();

        for frame in raw.chunks(channels) {
            let l = frame[0];
            let r = if channels > 1 { frame[1] } else { l };
            stereo_samples.push(l);
            stereo_samples.push(r);
        }
    }

    if src_sr != target_sample_rate && stereo_samples.len() >= 4 {
        let ratio = src_sr as f64 / target_sample_rate as f64;
        let src_frames = stereo_samples.len() / 2;
        let dst_frames = ((src_frames as f64) / ratio) as usize;
        let mut resampled = Vec::with_capacity(dst_frames * 2);
        for i in 0..dst_frames {
            let pos = i as f64 * ratio;
            let idx = (pos as usize).min(src_frames - 1);
            resampled.push(stereo_samples[idx * 2]);
            resampled.push(stereo_samples[idx * 2 + 1]);
        }
        return Ok(resampled);
    }

    Ok(stereo_samples)
}
