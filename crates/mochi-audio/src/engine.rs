use std::path::PathBuf;
use std::sync::Arc;

use cpal::traits::{DeviceTrait, HostTrait, StreamTrait};
use cpal::{SampleFormat, StreamConfig};
use crossbeam_channel::{unbounded, Receiver, Sender};
use mochi_core::{AudioEngineSnapshot, DomainError, LocalAudioTrack, SoundTrackConfig};
use parking_lot::RwLock;
use tracing::{info, warn};

use crate::local_player::{decode_audio_file, scan_local_audio_folder};
use crate::synthesis::{default_sound_track_ids, ActiveSfx, SfxCue, TrackDspState};

enum AudioCmd {
    SetMasterVolume(f32),
    SetSfxVolume(f32),
    SetTrack(SoundTrackConfig),
    ApplyPreset(f32, Vec<SoundTrackConfig>),
    PlaySfx(SfxCue),
    Duck(f32),
    MuteAll,
    LoadLocalPcm {
        _name: String,
        samples: Vec<f32>,
    },
    SetLocalPlaying(bool),
}

struct SharedState {
    master_volume: f64,
    sfx_volume: f64,
    tracks: Vec<SoundTrackConfig>,
    local_playing: bool,
    local_current_track: Option<String>,
    local_playlist: Vec<LocalAudioTrack>,
    local_index: usize,
    sample_rate: u32,
}

pub struct AudioEngine {
    tx: Sender<AudioCmd>,
    state: Arc<RwLock<SharedState>>,
    _stream_guard: Option<Box<dyn Send + Sync>>,
}

unsafe impl Send for AudioEngine {}
unsafe impl Sync for AudioEngine {}

impl AudioEngine {
    pub fn start() -> Self {
        let (tx, rx) = unbounded::<AudioCmd>();
        let initial_tracks: Vec<SoundTrackConfig> = default_sound_track_ids()
            .into_iter()
            .map(|id| SoundTrackConfig {
                track_id: id.into(),
                vol: 0.0,
                pan: 0.0,
                lowpass: false,
            })
            .collect();

        let state = Arc::new(RwLock::new(SharedState {
            master_volume: 0.70,
            sfx_volume: 0.75,
            tracks: initial_tracks,
            local_playing: false,
            local_current_track: None,
            local_playlist: Vec::new(),
            local_index: 0,
            sample_rate: 44100,
        }));

        let stream_guard = match Self::spawn_cpal_stream(rx, Arc::clone(&state)) {
            Ok(guard) => {
                info!("MochiAudio native cpal stream started");
                Some(guard)
            }
            Err(err) => {
                warn!("Audio output unavailable ({err}); running in silent fallback mode");
                None
            }
        };

        Self {
            tx,
            state,
            _stream_guard: stream_guard,
        }
    }

    fn spawn_cpal_stream(
        rx: Receiver<AudioCmd>,
        state: Arc<RwLock<SharedState>>,
    ) -> Result<Box<dyn Send + Sync>, String> {
        let host = cpal::default_host();
        let device = host
            .default_output_device()
            .ok_or_else(|| "No default output device".to_string())?;
        let supported = device
            .default_output_config()
            .map_err(|e| e.to_string())?;
        let sample_rate = supported.sample_rate().0;
        let channels = supported.channels() as usize;
        state.write().sample_rate = sample_rate;

        let config: StreamConfig = supported.clone().into();
        let mut dsp_tracks: Vec<TrackDspState> = default_sound_track_ids()
            .into_iter()
            .enumerate()
            .map(|(i, id)| TrackDspState::new(id, (i as u64 + 1) * 982451653))
            .collect();

        let mut master_vol = 0.70_f32;
        let mut duck_gain = 1.0_f32;
        let mut target_duck = 1.0_f32;
        let mut sfx_vol = 0.75_f32;
        let mut active_sfx: Vec<ActiveSfx> = Vec::new();
        let mut local_pcm: Vec<f32> = Vec::new();
        let mut local_cursor: usize = 0;
        let mut local_playing = false;

        let mut render_frame = move || -> (f32, f32) {
            while let Ok(cmd) = rx.try_recv() {
                match cmd {
                    AudioCmd::SetMasterVolume(v) => master_vol = v.clamp(0.0, 1.0),
                    AudioCmd::SetSfxVolume(v) => sfx_vol = v.clamp(0.0, 1.0),
                    AudioCmd::SetTrack(cfg) => {
                        if let Some(t) = dsp_tracks.iter_mut().find(|t| t.track_id == cfg.track_id) {
                            t.target_vol = (cfg.vol as f32).clamp(0.0, 1.0);
                            t.target_pan = (cfg.pan as f32).clamp(-1.0, 1.0);
                            t.lowpass = cfg.lowpass;
                        }
                    }
                    AudioCmd::ApplyPreset(master, list) => {
                        master_vol = master.clamp(0.0, 1.0);
                        for t in &mut dsp_tracks {
                            t.target_vol = 0.0;
                            t.target_pan = 0.0;
                            t.lowpass = false;
                        }
                        for cfg in list {
                            if let Some(t) = dsp_tracks.iter_mut().find(|t| t.track_id == cfg.track_id) {
                                t.target_vol = (cfg.vol as f32).clamp(0.0, 1.0);
                                t.target_pan = (cfg.pan as f32).clamp(-1.0, 1.0);
                                t.lowpass = cfg.lowpass;
                            }
                        }
                    }
                    AudioCmd::PlaySfx(cue) => {
                        if active_sfx.len() < 8 {
                            active_sfx.push(ActiveSfx::new(cue, sfx_vol));
                        }
                    }
                    AudioCmd::Duck(g) => target_duck = g.clamp(0.0, 1.0),
                    AudioCmd::MuteAll => {
                        for t in &mut dsp_tracks {
                            t.target_vol = 0.0;
                        }
                        local_playing = false;
                    }
                    AudioCmd::LoadLocalPcm { samples, .. } => {
                        local_pcm = samples;
                        local_cursor = 0;
                        local_playing = !local_pcm.is_empty();
                    }
                    AudioCmd::SetLocalPlaying(play) => {
                        local_playing = play && !local_pcm.is_empty();
                    }
                }
            }

            let sr = sample_rate as f32;
            let dt = 1.0 / sr.max(8000.0);
            duck_gain += (target_duck - duck_gain) * 0.0008;

            let mut mix_l = 0.0_f32;
            let mut mix_r = 0.0_f32;
            for t in &mut dsp_tracks {
                let (l, r) = t.next_frame(sr);
                mix_l += l;
                mix_r += r;
            }

            if local_playing && local_pcm.len() >= 2 {
                let l = local_pcm[local_cursor];
                let r = local_pcm[local_cursor + 1];
                mix_l += l * 0.55;
                mix_r += r * 0.55;
                local_cursor += 2;
                if local_cursor + 1 >= local_pcm.len() {
                    local_cursor = 0;
                }
            }

            let amb_gain = master_vol * duck_gain;
            mix_l *= amb_gain;
            mix_r *= amb_gain;

            let mut sfx_mix = 0.0_f32;
            for sfx in &mut active_sfx {
                sfx_mix += sfx.next_sample(dt);
            }
            active_sfx.retain(|s| !s.is_finished());

            (
                (mix_l + sfx_mix).tanh(),
                (mix_r + sfx_mix).tanh(),
            )
        };

        let err_fn = |err| warn!("cpal stream error: {err}");

        let stream = match supported.sample_format() {
            SampleFormat::F32 => device
                .build_output_stream(
                    &config,
                    move |data: &mut [f32], _| {
                        for frame in data.chunks_mut(channels) {
                            let (l, r) = render_frame();
                            if channels >= 2 {
                                frame[0] = l;
                                frame[1] = r;
                                for ch in frame.iter_mut().skip(2) {
                                    *ch = 0.0;
                                }
                            } else if !frame.is_empty() {
                                frame[0] = (l + r) * 0.5;
                            }
                        }
                    },
                    err_fn,
                    None,
                )
                .map_err(|e| e.to_string())?,
            SampleFormat::I16 => device
                .build_output_stream(
                    &config,
                    move |data: &mut [i16], _| {
                        for frame in data.chunks_mut(channels) {
                            let (l, r) = render_frame();
                            let il = (l * i16::MAX as f32) as i16;
                            let ir = (r * i16::MAX as f32) as i16;
                            if channels >= 2 {
                                frame[0] = il;
                                frame[1] = ir;
                            } else if !frame.is_empty() {
                                frame[0] = ((l + r) * 0.5 * i16::MAX as f32) as i16;
                            }
                        }
                    },
                    err_fn,
                    None,
                )
                .map_err(|e| e.to_string())?,
            other => return Err(format!("Unsupported sample format: {other:?}")),
        };

        stream.play().map_err(|e| e.to_string())?;
        struct StreamHolder(#[allow(dead_code)] cpal::Stream);
        unsafe impl Send for StreamHolder {}
        unsafe impl Sync for StreamHolder {}
        Ok(Box::new(StreamHolder(stream)))
    }

    pub fn snapshot(&self) -> AudioEngineSnapshot {
        let s = self.state.read();
        AudioEngineSnapshot {
            master_volume: s.master_volume,
            sfx_volume: s.sfx_volume,
            tracks: s.tracks.clone(),
            local_playing: s.local_playing,
            local_current_track: s.local_current_track.clone(),
            local_playlist: s.local_playlist.clone(),
        }
    }

    pub fn set_master_volume(&self, vol: f64) {
        let v = vol.clamp(0.0, 1.0);
        self.state.write().master_volume = v;
        let _ = self.tx.send(AudioCmd::SetMasterVolume(v as f32));
    }

    pub fn set_sfx_volume(&self, vol: f64) {
        let v = vol.clamp(0.0, 1.0);
        self.state.write().sfx_volume = v;
        let _ = self.tx.send(AudioCmd::SetSfxVolume(v as f32));
    }

    pub fn set_track(&self, cfg: SoundTrackConfig) {
        {
            let mut s = self.state.write();
            if let Some(existing) = s.tracks.iter_mut().find(|t| t.track_id == cfg.track_id) {
                *existing = cfg.clone();
            } else {
                s.tracks.push(cfg.clone());
            }
        }
        let _ = self.tx.send(AudioCmd::SetTrack(cfg));
    }

    pub fn apply_preset(&self, master: f64, list: Vec<SoundTrackConfig>) {
        let m = master.clamp(0.0, 1.0);
        {
            let mut s = self.state.write();
            s.master_volume = m;
            for t in &mut s.tracks {
                t.vol = 0.0;
                t.pan = 0.0;
                t.lowpass = false;
            }
            for item in &list {
                if let Some(t) = s.tracks.iter_mut().find(|t| t.track_id == item.track_id) {
                    *t = item.clone();
                }
            }
        }
        let _ = self.tx.send(AudioCmd::ApplyPreset(m as f32, list));
    }

    pub fn play_sfx(&self, cue_name: &str) {
        let _ = self.tx.send(AudioCmd::PlaySfx(SfxCue::from_str(cue_name)));
    }

    pub fn play_drag_sfx(&self, sfx_key: &str) {
        let _ = self.tx.send(AudioCmd::PlaySfx(SfxCue::drag_physics(sfx_key)));
    }

    pub fn play_anime_cue(&self, theme_id: &str, cue_kind: &str) {
        if cue_kind == "pomo_finish" || cue_kind == "break_start" {
            let _ = self.tx.send(AudioCmd::Duck(0.30));
        }
        let cue = SfxCue::anime_signature(theme_id, cue_kind);
        let _ = self.tx.send(AudioCmd::PlaySfx(cue));
    }

    pub fn play_custom_bgm_file(&self, path_str: &str) -> Result<AudioEngineSnapshot, DomainError> {
        let path = PathBuf::from(path_str);
        if !path.exists() {
            return Err(DomainError::NotFound(format!(
                "Audio file not found: {path_str}"
            )));
        }
        let sr = self.state.read().sample_rate;
        let samples = decode_audio_file(&path, sr).map_err(DomainError::Audio)?;
        let name = path
            .file_stem()
            .and_then(|s| s.to_str())
            .unwrap_or("Custom OST")
            .to_string();
        {
            let mut s = self.state.write();
            s.local_current_track = Some(name.clone());
            s.local_playing = true;
        }
        let _ = self.tx.send(AudioCmd::LoadLocalPcm {
            _name: name,
            samples,
        });
        Ok(self.snapshot())
    }

    pub fn stop_custom_bgm(&self) -> AudioEngineSnapshot {
        {
            let mut s = self.state.write();
            s.local_playing = false;
        }
        let _ = self.tx.send(AudioCmd::SetLocalPlaying(false));
        self.snapshot()
    }

    pub fn duck_for_break(&self) {
        let _ = self.tx.send(AudioCmd::Duck(0.30));
    }

    pub fn restore_for_focus(&self) {
        let _ = self.tx.send(AudioCmd::Duck(1.0));
    }

    pub fn mute_all(&self) {
        {
            let mut s = self.state.write();
            for t in &mut s.tracks {
                t.vol = 0.0;
            }
            s.local_playing = false;
        }
        let _ = self.tx.send(AudioCmd::MuteAll);
    }

    pub fn scan_music_folder(&self, folder: &str) -> Vec<LocalAudioTrack> {
        let list = scan_local_audio_folder(&PathBuf::from(folder));
        self.state.write().local_playlist = list.clone();
        list
    }

    pub fn play_local_track(&self, index: usize) -> Result<AudioEngineSnapshot, DomainError> {
        let (path_str, name, sr) = {
            let mut s = self.state.write();
            if s.local_playlist.is_empty() {
                return Err(DomainError::NotFound("Local playlist is empty".into()));
            }
            let idx = index % s.local_playlist.len();
            s.local_index = idx;
            let track = s.local_playlist[idx].clone();
            s.local_current_track = Some(track.name.clone());
            s.local_playing = true;
            (track.path, track.name, s.sample_rate)
        };

        let samples = decode_audio_file(&PathBuf::from(&path_str), sr)
            .map_err(DomainError::Audio)?;
        let _ = self.tx.send(AudioCmd::LoadLocalPcm { _name: name, samples });
        Ok(self.snapshot())
    }

    pub fn toggle_local_playback(&self) -> AudioEngineSnapshot {
        let next = {
            let mut s = self.state.write();
            if s.local_current_track.is_some() {
                s.local_playing = !s.local_playing;
            }
            s.local_playing
        };
        let _ = self.tx.send(AudioCmd::SetLocalPlaying(next));
        self.snapshot()
    }
}
