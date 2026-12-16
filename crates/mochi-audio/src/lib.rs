pub mod engine;
pub mod local_player;
pub mod synthesis;

pub use engine::AudioEngine;

#[cfg(test)]
mod tests {
    use super::synthesis::{default_sound_track_ids, ActiveSfx, SfxCue, TrackDspState};

    #[test]
    fn test_procedural_dsp_outputs_finite_bounded_frames() {
        for (i, id) in default_sound_track_ids().into_iter().enumerate() {
            let mut st = TrackDspState::new(id, (i as u64 + 1) * 123457);
            st.target_vol = 0.8;
            st.lowpass = i % 2 == 0;
            for _ in 0..500 {
                let (l, r) = st.next_frame(44100.0);
                assert!(l.is_finite() && r.is_finite());
                assert!(l.abs() <= 1.0 && r.abs() <= 1.0);
            }
        }
    }

    #[test]
    fn test_sfx_envelope_finishes() {
        let mut sfx = ActiveSfx::new(SfxCue::PomoFinish, 0.8);
        for _ in 0..44100 {
            let sample = sfx.next_sample(1.0 / 44100.0);
            assert!(sample.is_finite());
        }
        assert!(sfx.is_finished());
    }
}
