use std::f32::consts::PI;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum SfxCue {
    KeyClick,
    TaskComplete,
    PomoStart,
    PomoFinish,
    WaterDrop,
    MascotPurr,
    // v2.0 Stationery & Pet SFX
    PageFlip,
    StickyPeel,
    RadioClick,
    CatMeow,
    // v3.0 Gadget & Camera SFX
    CameraShutter,
    // v8.0 Diverse Animal & Pet Action Procedural SFX
    PetDogBark,
    PetDuckQuack,
    PetOwlHoot,
    PetPenguinChirp,
    PetBunnyHop,
    PetAxolotlBloop,
    PetFoxYip,
    PetDragonChime,
    PetYawn,
    PetNibble,
    PetZoomies,
    // v6.0 Anime Signature Procedural Cues (0 = pomo_start, 1 = pomo_finish, 2 = break_start, 3 = task_done, 4 = prop_interact)
    AnimeSignature {
        family: u8,
        cue_kind: u8,
    },
    // v7.0 Category-Aware Drag Physics Foley Cues (0..=10)
    DragPhysics(u8),
}

impl SfxCue {
    pub fn drag_physics(key: &str) -> Self {
        let code = match key {
            "peg_lift" => 0,
            "peg_lock_wood" => 1,
            "peg_lock_metal" => 2,
            "wood_desk_thud" => 3,
            "desk_lamp_click" => 4,
            "sparkle_chime_soft" => 5,
            "book_wood_settle" => 6,
            "felt_plop" => 7,
            "water_bloop_8bit" => 8,
            "aero_bubble_pop" => 9,
            _ => 10, // swiss_tap_lock
        };
        Self::DragPhysics(code)
    }
    pub fn anime_signature(theme_id: &str, cue_kind_str: &str) -> Self {
        let family = match theme_id {
            "anime_konoha_sunset" | "anime_wisteria_taisho" | "anime_soul_moonlight" => 0, // Pentatonic koto/flute
            "anime_grand_line_cabin" | "anime_scout_citadel" | "anime_alchemy_library" => 1, // Warm brass/compass chime
            "anime_spirit_bathhouse" | "anime_frieren_meadow" | "anime_twilight_comet" | "anime_postal_typewriter" | "anime_silver_moon" => 2, // Celesta / Ghibli piano arpeggio
            "anime_jujutsu_domain" | "anime_monarch_system" | "anime_neon_edgerunner" | "anime_psychic_neon" => 3, // Holographic cyber synth
            "anime_pallet_lab" | "anime_kame_island" | "anime_starry_guitar" => 4, // Chiptune / Bright harmonic
            _ => 5, // Vintage jazz / indie lounge chord
        };
        let cue_kind = match cue_kind_str {
            "pomo_finish" => 1,
            "break_start" => 2,
            "task_done" => 3,
            "prop_interact" => 4,
            _ => 0, // pomo_start / preview
        };
        Self::AnimeSignature { family, cue_kind }
    }

    pub fn from_str(s: &str) -> Self {
        match s {
            "task_complete" => Self::TaskComplete,
            "pomo_start" => Self::PomoStart,
            "pomo_finish" => Self::PomoFinish,
            "water_drop" => Self::WaterDrop,
            "mascot_purr" => Self::MascotPurr,
            "page_flip" => Self::PageFlip,
            "sticky_peel" => Self::StickyPeel,
            "radio_click" => Self::RadioClick,
            "cat_meow" => Self::CatMeow,
            "camera_shutter" => Self::CameraShutter,
            "pet_dog_bark" => Self::PetDogBark,
            "pet_duck_quack" => Self::PetDuckQuack,
            "pet_owl_hoot" => Self::PetOwlHoot,
            "pet_penguin_chirp" => Self::PetPenguinChirp,
            "pet_bunny_hop" => Self::PetBunnyHop,
            "pet_axolotl_bloop" => Self::PetAxolotlBloop,
            "pet_fox_yip" => Self::PetFoxYip,
            "pet_dragon_chime" => Self::PetDragonChime,
            "pet_yawn" => Self::PetYawn,
            "pet_nibble" => Self::PetNibble,
            "pet_zoomies" => Self::PetZoomies,
            _ => Self::KeyClick,
        }
    }
}

/// Fast deterministic Xorshift64 PRNG for audio-thread noise synthesis (zero allocations).
pub struct FastRng(u64);

impl FastRng {
    pub fn new(seed: u64) -> Self {
        Self(seed.max(1))
    }

    #[inline]
    pub fn next_f32(&mut self) -> f32 {
        let mut x = self.0;
        x ^= x << 13;
        x ^= x >> 7;
        x ^= x << 17;
        self.0 = x;
        ((x >> 40) as f32 / (1u64 << 23) as f32) - 1.0
    }
}

pub struct TrackDspState {
    pub track_id: String,
    pub target_vol: f32,
    pub current_vol: f32,
    pub target_pan: f32,
    pub current_pan: f32,
    pub lowpass: bool,
    // Internal DSP state
    rng: FastRng,
    pink_b: [f32; 7],
    brown_acc: f32,
    lp_l: f32,
    lp_r: f32,
    phase_a: f32,
    phase_b: f32,
    lfo_phase: f32,
    event_timer: f32,
    burst_env: f32,
}

impl TrackDspState {
    pub fn new(track_id: impl Into<String>, seed: u64) -> Self {
        Self {
            track_id: track_id.into(),
            target_vol: 0.0,
            current_vol: 0.0,
            target_pan: 0.0,
            current_pan: 0.0,
            lowpass: false,
            rng: FastRng::new(seed),
            pink_b: [0.0; 7],
            brown_acc: 0.0,
            lp_l: 0.0,
            lp_r: 0.0,
            phase_a: 0.0,
            phase_b: 0.0,
            lfo_phase: 0.0,
            event_timer: 0.0,
            burst_env: 0.0,
        }
    }

    #[inline]
    fn next_pink(&mut self) -> f32 {
        let white = self.rng.next_f32();
        self.pink_b[0] = 0.99886 * self.pink_b[0] + white * 0.0555179;
        self.pink_b[1] = 0.99332 * self.pink_b[1] + white * 0.0750759;
        self.pink_b[2] = 0.96900 * self.pink_b[2] + white * 0.1538520;
        self.pink_b[3] = 0.86650 * self.pink_b[3] + white * 0.3104856;
        self.pink_b[4] = 0.55000 * self.pink_b[4] + white * 0.5329522;
        self.pink_b[5] = -0.7616 * self.pink_b[5] - white * 0.0168980;
        let out = (self.pink_b[0]
            + self.pink_b[1]
            + self.pink_b[2]
            + self.pink_b[3]
            + self.pink_b[4]
            + self.pink_b[5]
            + self.pink_b[6]
            + white * 0.5362)
            * 0.11;
        self.pink_b[6] = white * 0.115926;
        out.clamp(-1.0, 1.0)
    }

    #[inline]
    fn next_brown(&mut self) -> f32 {
        let white = self.rng.next_f32();
        self.brown_acc = (self.brown_acc + 0.02 * white) / 1.02;
        (self.brown_acc * 3.2).tanh()
    }

    /// Generate one stereo frame `(left, right)` at `sample_rate` with smooth 300ms tweening.
    pub fn next_frame(&mut self, sample_rate: f32) -> (f32, f32) {
        // 300ms smooth parameter tweening (coeff ~ 1 / (0.3 * sr))
        let tween = 1.0 - (-1.0 / (0.08 * sample_rate.max(8000.0))).exp();
        self.current_vol += (self.target_vol - self.current_vol) * tween;
        self.current_pan += (self.target_pan - self.current_pan) * tween;

        if self.current_vol < 0.0005 && self.target_vol < 0.0005 {
            return (0.0, 0.0);
        }

        let dt = 1.0 / sample_rate.max(8000.0);
        let (mut l, mut r) = match self.track_id.as_str() {
            "white_noise" => {
                let n = self.rng.next_f32() * 0.18;
                (n, n)
            }
            "pink_noise" => {
                let n = self.next_pink() * 0.32;
                (n, n)
            }
            "brown_noise" => {
                let n = self.next_brown() * 0.45;
                (n, n)
            }
            "rain_glass" => {
                let bed = self.next_pink() * 0.25 + self.next_brown() * 0.12;
                // Gentle random raindrop ticks on glass
                self.event_timer -= dt;
                if self.event_timer <= 0.0 {
                    self.event_timer = 0.03 + (self.rng.next_f32().abs()) * 0.14;
                    self.burst_env = 0.22;
                }
                self.burst_env *= 0.996;
                let drop = self.rng.next_f32() * self.burst_env;
                (bed + drop * 0.4, bed + drop * 0.35)
            }
            "rain_roof" => {
                let bed = self.next_pink() * 0.30 + self.next_brown() * 0.22;
                (bed, bed * 0.95)
            }
            "thunder" => {
                self.lfo_phase = (self.lfo_phase + dt * 0.08) % 1.0;
                let swell = (self.lfo_phase * 2.0 * PI).sin().max(0.0).powi(3);
                let rumble = self.next_brown() * (0.20 + 0.55 * swell);
                (rumble, rumble)
            }
            "forest_wind" => {
                self.lfo_phase = (self.lfo_phase + dt * 0.14) % 1.0;
                let gust = 0.4 + 0.6 * (0.5 + 0.5 * (self.lfo_phase * 2.0 * PI).sin());
                let w = self.next_pink() * 0.26 * gust;
                (w, w * 0.92)
            }
            "ocean_waves" => {
                self.lfo_phase = (self.lfo_phase + dt * 0.11) % 1.0;
                let wave = 0.25 + 0.75 * (0.5 - 0.5 * (self.lfo_phase * 2.0 * PI).cos());
                let s = (self.next_pink() * 0.28 + self.next_brown() * 0.25) * wave;
                (s, s)
            }
            "flowing_river" => {
                self.lfo_phase = (self.lfo_phase + dt * 0.35) % 1.0;
                let mod_l = 0.8 + 0.2 * (self.lfo_phase * 2.0 * PI).sin();
                let s = (self.next_pink() * 0.24 + self.next_brown() * 0.14) * mod_l;
                (s, s * 0.96)
            }
            "night_crickets" => {
                self.lfo_phase = (self.lfo_phase + dt * 1.4) % 1.0;
                let gate = if self.lfo_phase < 0.35 {
                    ((self.lfo_phase / 0.35) * 8.0 * PI).sin().abs()
                } else {
                    0.0
                };
                self.phase_a = (self.phase_a + dt * 3950.0) % 1.0;
                let chirp = (self.phase_a * 2.0 * PI).sin() * gate * 0.045;
                let air = self.next_brown() * 0.08;
                (air + chirp * 0.7, air + chirp)
            }
            "fireplace" => {
                let roar = self.next_brown() * 0.32;
                self.event_timer -= dt;
                if self.event_timer <= 0.0 {
                    self.event_timer = 0.08 + self.rng.next_f32().abs() * 0.35;
                    self.burst_env = 0.35;
                }
                self.burst_env *= 0.985;
                let crackle = self.rng.next_f32() * self.burst_env;
                (roar + crackle * 0.5, roar + crackle * 0.45)
            }
            "cafe_murmur" => {
                self.lfo_phase = (self.lfo_phase + dt * 0.45) % 1.0;
                let mod_v = 0.65 + 0.35 * (self.lfo_phase * 2.0 * PI).sin();
                let murmur = self.next_brown() * 0.28 * mod_v + self.next_pink() * 0.08;
                (murmur, murmur * 0.94)
            }
            "mech_keyboard" => {
                self.event_timer -= dt;
                if self.event_timer <= 0.0 {
                    self.event_timer = 0.09 + self.rng.next_f32().abs() * 0.16;
                    self.burst_env = 0.28;
                    self.phase_a = 0.0;
                }
                self.burst_env *= 0.975;
                self.phase_a = (self.phase_a + dt * 260.0) % 1.0;
                let thock = ((self.phase_a * 2.0 * PI).sin() + self.rng.next_f32() * 0.25) * self.burst_env;
                (thock * 0.5, thock * 0.5)
            }
            "cat_purr" => {
                self.lfo_phase = (self.lfo_phase + dt * 0.38) % 1.0;
                let breath = 0.35 + 0.65 * (0.5 - 0.5 * (self.lfo_phase * 2.0 * PI).cos());
                self.phase_a = (self.phase_a + dt * 26.0) % 1.0;
                self.phase_b = (self.phase_b + dt * 52.0) % 1.0;
                let purr = ((self.phase_a * 2.0 * PI).sin() * 0.6 + (self.phase_b * 2.0 * PI).sin() * 0.25)
                    * breath
                    * 0.24;
                (purr, purr)
            }
            "binaural_alpha" | "binaural_beta" | "binaural_gamma" => {
                let delta = match self.track_id.as_str() {
                    "binaural_alpha" => 10.0,
                    "binaural_beta" => 16.0,
                    _ => 40.0,
                };
                let base = 190.0_f32;
                self.phase_a = (self.phase_a + dt * base) % 1.0;
                self.phase_b = (self.phase_b + dt * (base + delta)) % 1.0;
                let l_tone = (self.phase_a * 2.0 * PI).sin() * 0.14;
                let r_tone = (self.phase_b * 2.0 * PI).sin() * 0.14;
                (l_tone, r_tone)
            }
            _ => {
                let n = self.next_pink() * 0.18;
                (n, n)
            }
        };

        if self.lowpass {
            let alpha = 0.12_f32;
            self.lp_l += alpha * (l - self.lp_l);
            self.lp_r += alpha * (r - self.lp_r);
            l = self.lp_l;
            r = self.lp_r;
        }

        // Equal-power-like stereo pan
        let pan = self.current_pan.clamp(-1.0, 1.0);
        let gain_l = ((1.0 - pan) * 0.7).clamp(0.0, 1.0) * self.current_vol;
        let gain_r = ((1.0 + pan) * 0.7).clamp(0.0, 1.0) * self.current_vol;

        (
            (l * gain_l).clamp(-0.98, 0.98),
            (r * gain_r).clamp(-0.98, 0.98),
        )
    }
}

pub struct ActiveSfx {
    pub cue: SfxCue,
    pub elapsed: f32,
    pub duration: f32,
    pub volume: f32,
}

impl ActiveSfx {
    pub fn new(cue: SfxCue, volume: f32) -> Self {
        let duration = match cue {
            SfxCue::KeyClick => 0.06,
            SfxCue::TaskComplete => 0.24,
            SfxCue::PomoStart => 0.24,
            SfxCue::PomoFinish => 0.45,
            SfxCue::WaterDrop => 0.16,
            SfxCue::MascotPurr => 0.28,
            SfxCue::PageFlip => 0.14,
            SfxCue::StickyPeel => 0.11,
            SfxCue::RadioClick => 0.05,
            SfxCue::CatMeow => 0.28,
            SfxCue::CameraShutter => 0.09,
            SfxCue::PetDogBark => 0.26,
            SfxCue::PetDuckQuack => 0.24,
            SfxCue::PetOwlHoot => 0.42,
            SfxCue::PetPenguinChirp => 0.22,
            SfxCue::PetBunnyHop => 0.18,
            SfxCue::PetAxolotlBloop => 0.21,
            SfxCue::PetFoxYip => 0.20,
            SfxCue::PetDragonChime => 0.38,
            SfxCue::PetYawn => 0.40,
            SfxCue::PetNibble => 0.24,
            SfxCue::PetZoomies => 0.32,
            SfxCue::AnimeSignature { cue_kind, .. } => match cue_kind {
                1 => 0.58,
                2 => 0.42,
                3 => 0.28,
                _ => 0.34,
            },
            SfxCue::DragPhysics(code) => match code {
                5 | 9 => 0.24,
                3 | 6 => 0.16,
                _ => 0.11,
            },
        };
        Self {
            cue,
            elapsed: 0.0,
            duration,
            volume,
        }
    }

    pub fn next_sample(&mut self, dt: f32) -> f32 {
        let t = self.elapsed;
        self.elapsed += dt;
        if t >= self.duration {
            return 0.0;
        }
        let env = (1.0 - t / self.duration).powi(2) * (t / 0.008).min(1.0);
        let s = match self.cue {
            SfxCue::KeyClick => (2.0 * PI * 480.0 * t).sin() * 0.5,
            SfxCue::TaskComplete => {
                // Warm rising major 3rd (C5 -> E5)
                let freq = if t < 0.10 { 523.25 } else { 659.25 };
                (2.0 * PI * freq * t).sin() * 0.45
            }
            SfxCue::PomoStart => (2.0 * PI * 440.0 * t).sin() * 0.4,
            SfxCue::PomoFinish => {
                // Gentle 3-note wind chime (G5 -> B5 -> D6)
                let freq = if t < 0.14 {
                    783.99
                } else if t < 0.28 {
                    987.77
                } else {
                    1174.66
                };
                (2.0 * PI * freq * t).sin() * 0.38
            }
            SfxCue::WaterDrop => {
                let sweep = 420.0 + 780.0 * (t / self.duration);
                (2.0 * PI * sweep * t).sin() * 0.45
            }
            SfxCue::MascotPurr => (2.0 * PI * 28.0 * t).sin() * 0.6 + (2.0 * PI * 320.0 * t).sin() * 0.25,
            SfxCue::PageFlip => {
                // Soft paper swoosh
                let sweep = 900.0 - 450.0 * (t / self.duration);
                (2.0 * PI * sweep * t).sin() * 0.28
            }
            SfxCue::StickyPeel => {
                // Warm rising pop
                let sweep = 340.0 + 380.0 * (t / self.duration);
                (2.0 * PI * sweep * t).sin() * 0.35
            }
            SfxCue::RadioClick => (2.0 * PI * 720.0 * t).sin() * 0.45,
            SfxCue::CatMeow => {
                // Cute two-stage chirpy meow contour (580Hz -> 780Hz -> 490Hz)
                let p = t / self.duration;
                let freq = if p < 0.45 {
                    580.0 + 200.0 * (p / 0.45)
                } else {
                    780.0 - 290.0 * ((p - 0.45) / 0.55)
                };
                (2.0 * PI * freq * t).sin() * 0.42
            }
            SfxCue::CameraShutter => {
                // Crisp double mechanical click transient
                if t < 0.022 || (t > 0.044 && t < 0.068) {
                    (2.0 * PI * 1450.0 * t).sin() * 0.42 + (2.0 * PI * 320.0 * t).sin() * 0.35
                } else {
                    0.0
                }
            }
            SfxCue::PetDogBark => {
                // Cheerful playful double pup woof ("arf-arf!")
                let sub = if t < 0.11 {
                    Some(t / 0.11)
                } else if t > 0.13 && t < 0.25 {
                    Some((t - 0.13) / 0.12)
                } else {
                    None
                };
                if let Some(p) = sub {
                    let freq = if t < 0.11 { 340.0 - 110.0 * p } else { 390.0 - 130.0 * p };
                    let bark_env = (p * PI).sin().max(0.0);
                    let tone = (2.0 * PI * freq * t).sin() * 0.45
                        + (2.0 * PI * freq * 2.0 * t).sin() * 0.22;
                    tone * bark_env
                } else {
                    0.0
                }
            }
            SfxCue::PetDuckQuack => {
                // Warm nasal double-formant duck quack
                let p = t / self.duration;
                let freq = 420.0 - 95.0 * p + (2.0 * PI * 18.0 * t).sin() * 22.0;
                let fund = (2.0 * PI * freq * t).sin();
                let harm2 = (2.0 * PI * freq * 2.02 * t).sin() * 0.45;
                let harm3 = (2.0 * PI * freq * 3.0 * t).sin() * 0.18;
                (fund + harm2 + harm3) * 0.28
            }
            SfxCue::PetOwlHoot => {
                // Cozy soft owl double-hoot ("hoo-hoo~")
                let sub = if t < 0.16 {
                    Some((t / 0.16, 440.0))
                } else if t > 0.20 && t < 0.41 {
                    Some(((t - 0.20) / 0.21, 392.0))
                } else {
                    None
                };
                if let Some((p, base)) = sub {
                    let hoot_env = (p * PI).sin().max(0.0);
                    let f = base - 24.0 * p;
                    ((2.0 * PI * f * t).sin() * 0.52 + (2.0 * PI * f * 2.0 * t).sin() * 0.08)
                        * hoot_env
                } else {
                    0.0
                }
            }
            SfxCue::PetPenguinChirp => {
                // Bright happy penguin peep-chirp (ascending double trill)
                let p = t / self.duration;
                let freq = if p < 0.5 {
                    820.0 + 360.0 * (p * 2.0)
                } else {
                    940.0 + 480.0 * ((p - 0.5) * 2.0)
                };
                let vib = (2.0 * PI * 32.0 * t).sin() * 28.0;
                (2.0 * PI * (freq + vib) * t).sin() * 0.36
            }
            SfxCue::PetBunnyHop => {
                // Soft elastic boing-hop thump
                let p = t / self.duration;
                let freq = 260.0 + 260.0 * (p * PI * 0.7).sin();
                (2.0 * PI * freq * t).sin() * 0.38
            }
            SfxCue::PetAxolotlBloop => {
                // Gentle aquatic bubble bloop (two rising sine pops)
                let sub = if t < 0.09 {
                    Some(t / 0.09)
                } else if t > 0.105 && t < 0.205 {
                    Some((t - 0.105) / 0.10)
                } else {
                    None
                };
                if let Some(p) = sub {
                    let base = if t < 0.09 { 420.0 } else { 540.0 };
                    let freq = base + 420.0 * p * p;
                    (2.0 * PI * freq * t).sin() * 0.42
                } else {
                    0.0
                }
            }
            SfxCue::PetFoxYip => {
                // Playful crisp fox/red-panda yip
                let p = t / self.duration;
                let freq = 640.0 + 340.0 * (p * PI).sin() - 180.0 * p;
                ((2.0 * PI * freq * t).sin() * 0.4 + (2.0 * PI * freq * 1.5 * t).sin() * 0.18)
                    * (p * PI).sin().max(0.0)
            }
            SfxCue::PetDragonChime => {
                // Shimmering pocket dragon harmonic arpeggio (D5 -> A5 -> D6)
                let f = if t < 0.12 {
                    587.33
                } else if t < 0.24 {
                    880.0
                } else {
                    1174.66
                };
                (2.0 * PI * f * t).sin() * 0.34 + (2.0 * PI * f * 2.0 * t).sin() * 0.14
            }
            SfxCue::PetYawn => {
                // Gentle sleepy descending sigh contour
                let p = t / self.duration;
                let freq = 520.0 - 270.0 * p.powf(0.85);
                let breath_env = (p * PI).sin().max(0.0);
                (2.0 * PI * freq * t).sin() * 0.28 * breath_env
            }
            SfxCue::PetNibble => {
                // Cute triple crunchy treat nibble ("nom-nom-nom")
                let slot = (t / 0.08).floor() as i32;
                let local = t - (slot as f32) * 0.08;
                if slot < 3 && local < 0.045 {
                    let p = local / 0.045;
                    let f = 540.0 + (slot as f32) * 85.0 - 180.0 * p;
                    (2.0 * PI * f * t).sin() * 0.38 * (1.0 - p)
                } else {
                    0.0
                }
            }
            SfxCue::PetZoomies => {
                // Playful cartoon dash whoosh rising then zipping down
                let p = t / self.duration;
                let freq = 280.0 + 780.0 * (p * PI).sin();
                let trill = (2.0 * PI * 24.0 * t).sin() * 0.25 + 0.75;
                (2.0 * PI * freq * t).sin() * 0.30 * trill
            }
            SfxCue::AnimeSignature { family, cue_kind } => {
                render_anime_cue_sample(family, cue_kind, t)
            }
            SfxCue::DragPhysics(code) => render_drag_physics_sample(code, t),
        };
        (s * env * self.volume * 0.45).clamp(-0.9, 0.9)
    }

    pub fn is_finished(&self) -> bool {
        self.elapsed >= self.duration
    }
}

fn render_anime_cue_sample(family: u8, cue_kind: u8, t: f32) -> f32 {
    // Zero-allocation pentatonic/chord/chime synth tailored per Anime UI Family
    let (n1, n2, n3): (f32, f32, f32) = match family {
        // 0: Ukiyo-e Hirajoshi / Yo Pentatonic (D5, E5, A5 / G5, B5, D6 on finish)
        0 => {
            if cue_kind == 1 {
                (587.33, 880.0, 1174.66)
            } else {
                (440.0, 587.33, 659.25)
            }
        }
        // 1: Nautical Brass / Compass Fifth (C5, G5, C6)
        1 => (523.25, 783.99, 1046.50),
        // 2: Ghibli Warm Celesta Lydian (F5, A5, C6)
        2 => (698.46, 880.0, 1046.50),
        // 3: Cyber Holographic `[SYSTEM]` Pulse (E5, B5, F#6)
        3 => (659.25, 987.77, 1479.98),
        // 4: Retro Handheld Chiptune Heal/Arcade (G5, C6, E6)
        4 => (783.99, 1046.50, 1318.51),
        // 5: Vintage Warm Rhodes Triad (D5, F#5, A5)
        _ => (587.33, 739.99, 880.0),
    };

    let freq = if cue_kind == 1 {
        if t < 0.16 {
            n1
        } else if t < 0.34 {
            n2
        } else {
            n3
        }
    } else if cue_kind == 3 || cue_kind == 4 {
        if t < 0.11 {
            n1
        } else {
            n2
        }
    } else if t < 0.14 {
        n1
    } else {
        n3
    };

    let fundamental = (2.0 * PI * freq * t).sin();
    let harmonic = if family == 4 {
        // Gentle retro square-overtone color
        (2.0 * PI * freq * 2.0 * t).sin() * 0.22
    } else {
        // Warm bell/plucked overtone
        (2.0 * PI * freq * 2.0 * t).sin() * 0.15
    };
    fundamental * 0.42 + harmonic
}

fn render_drag_physics_sample(code: u8, t: f32) -> f32 {
    match code {
        // 0: peg_lift (soft crisp upward lift tick)
        0 => (2.0 * PI * (640.0 + 380.0 * t) * t).sin() * 0.28,
        // 1: peg_lock_wood (warm solid wooden dowel snap)
        1 => (2.0 * PI * 310.0 * t).sin() * 0.45 + (2.0 * PI * 620.0 * t).sin() * 0.2,
        // 2: peg_lock_metal (bright metallic J-hook snap)
        2 => (2.0 * PI * 1380.0 * t).sin() * 0.38 + (2.0 * PI * 2150.0 * t).sin() * 0.18,
        // 3: wood_desk_thud (warm low desk impact)
        3 => (2.0 * PI * 145.0 * t).sin() * 0.55 * (1.0 - t * 4.0).max(0.0),
        // 4: desk_lamp_click (mechanical tactile toggle click)
        4 => (2.0 * PI * 1240.0 * t).sin() * 0.42,
        // 5: sparkle_chime_soft (kawaii two-tone fairy chime)
        5 => {
            let f = if t < 0.09 { 1046.5 } else { 1567.98 };
            (2.0 * PI * f * t).sin() * 0.34
        }
        // 6: book_wood_settle (damped hardcover thump)
        6 => (2.0 * PI * 195.0 * t).sin() * 0.45,
        // 7: felt_plop (soft damped wool landing)
        7 => (2.0 * PI * 230.0 * t).sin() * 0.32,
        // 8: water_bloop_8bit (bright retro pixel water bloop sweep)
        8 => (2.0 * PI * (380.0 + 2400.0 * t) * t).sin() * 0.4,
        // 9: aero_bubble_pop (glossy glassy water bubble chime)
        9 => (2.0 * PI * (720.0 + 1850.0 * t) * t).sin() * 0.38,
        // 10: swiss_tap_lock (ultra clean matte tap)
        _ => (2.0 * PI * 860.0 * t).sin() * 0.32,
    }
}

pub fn default_sound_track_ids() -> [&'static str; 17] {
    [
        "rain_glass",
        "rain_roof",
        "thunder",
        "forest_wind",
        "ocean_waves",
        "flowing_river",
        "night_crickets",
        "fireplace",
        "cafe_murmur",
        "mech_keyboard",
        "cat_purr",
        "white_noise",
        "pink_noise",
        "brown_noise",
        "binaural_alpha",
        "binaural_beta",
        "binaural_gamma",
    ]
}
