import type { DemoNoteEvent, FluteVoiceId, MixerState, ScaleId } from '../utils/fluteMath';

export type StudioThemeId = 'aurora' | 'sunset' | 'emerald' | 'sapphire';

export interface StudioThemeOption {
  id: StudioThemeId;
  label: string;
  swatch: string;
}

export const STUDIO_THEMES: StudioThemeOption[] = [
  { id: 'aurora', label: 'Himalayan Aurora', swatch: 'linear-gradient(135deg, #6366f1 0%, #14b8a6 55%, #f59e0b 100%)' },
  { id: 'sunset', label: 'Sunset Studio', swatch: 'linear-gradient(135deg, #f43f5e 0%, #f59e0b 55%, #a855f7 100%)' },
  { id: 'emerald', label: 'Emerald Valley', swatch: 'linear-gradient(135deg, #10b981 0%, #0ea5e9 55%, #f59e0b 100%)' },
  { id: 'sapphire', label: 'Sapphire Night', swatch: 'linear-gradient(135deg, #38bdf8 0%, #8b5cf6 55%, #ec4899 100%)' },
];

export interface FluteVoiceProfile {
  id: FluteVoiceId;
  name: string;
  origin: string;
  toneSummary: string;
  bestFor: string;
  octaveOffset: number;
  harmonicWeights: [number, number, number, number, number]; // H1..H5 pure acoustic harmonics
  formantFreq: number;
  formantQ: number;
  breathAmount: number; // Continuous air (0 = pure zero-noise!)
  chiffAmount: number; // Subtle clean onset articulation only
  attackSec: number;
  releaseSec: number;
  glideSec: number;
  vibratoRateHz: number;
  vibratoDelaySec: number;
  accentColor: string;
  cardTint: string;
}

export const FLUTE_VOICES: FluteVoiceProfile[] = [
  {
    id: 'bansuri',
    name: 'Nepali Bansuri',
    origin: 'Original Himalayan Bamboo',
    toneSummary: 'Pure zero-noise Nepali bamboo bansuri with warm soulful tone and natural meend glide.',
    bestFor: 'Nepali folk ballads, romantic intros, live stage solos',
    octaveOffset: 0,
    harmonicWeights: [1.0, 0.24, 0.085, 0.025, 0.008],
    formantFreq: 1750,
    formantQ: 1.35,
    breathAmount: 0.0,
    chiffAmount: 0.0,
    attackSec: 0.068,
    releaseSec: 0.3,
    glideSec: 0.072,
    vibratoRateHz: 5.0,
    vibratoDelaySec: 0.26,
    accentColor: '#f59e0b',
    cardTint: 'rgba(245, 158, 11, 0.16)',
  },
  {
    id: 'murali',
    name: 'Indian Bansuri',
    origin: 'Classical North Indian',
    toneSummary: 'Rich velvet concert bansuri crafted for Raag Alap, smooth kan-swar, and pure singing sustain.',
    bestFor: 'Classical raags, ghazals, Bollywood melodic leads',
    octaveOffset: 0,
    harmonicWeights: [1.0, 0.31, 0.11, 0.032, 0.01],
    formantFreq: 1920,
    formantQ: 1.45,
    breathAmount: 0.0,
    chiffAmount: 0.0,
    attackSec: 0.074,
    releaseSec: 0.32,
    glideSec: 0.082,
    vibratoRateHz: 5.2,
    vibratoDelaySec: 0.24,
    accentColor: '#14b8a6',
    cardTint: 'rgba(20, 184, 166, 0.16)',
  },
  {
    id: 'concert',
    name: 'Himalayan Murali',
    origin: 'Nepali Folk Mountain Reed',
    toneSummary: 'Bright sweet singing Nepali murali with crisp clean phrasing and zero background hiss.',
    bestFor: 'Modern Nepali pop, Lok-Dohori, festive melodies',
    octaveOffset: 0,
    harmonicWeights: [0.95, 0.36, 0.15, 0.05, 0.016],
    formantFreq: 2450,
    formantQ: 1.3,
    breathAmount: 0.0,
    chiffAmount: 0.0,
    attackSec: 0.045,
    releaseSec: 0.22,
    glideSec: 0.055,
    vibratoRateHz: 5.6,
    vibratoDelaySec: 0.2,
    accentColor: '#38bdf8',
    cardTint: 'rgba(56, 189, 248, 0.16)',
  },
  {
    id: 'shakuhachi',
    name: 'Bass Bansuri (Low)',
    origin: 'Deep Indian E/G Bamboo',
    toneSummary: 'Deep resonant low-octave Indian bass bansuri with soothing hollow warmth and zero noise.',
    bestFor: 'Soulful film scores, calm intros, meditative beds',
    octaveOffset: -1,
    harmonicWeights: [1.0, 0.28, 0.12, 0.04, 0.012],
    formantFreq: 1380,
    formantQ: 1.4,
    breathAmount: 0.0,
    chiffAmount: 0.0,
    attackSec: 0.088,
    releaseSec: 0.38,
    glideSec: 0.09,
    vibratoRateHz: 4.5,
    vibratoDelaySec: 0.3,
    accentColor: '#a78bfa',
    cardTint: 'rgba(167, 139, 250, 0.16)',
  },
  {
    id: 'pan',
    name: 'Krishna Venu',
    origin: 'Devotional Indian Flute',
    toneSummary: 'Sweet crystalline devotional flute tone with pure liquid sustain and golden harmonic bloom.',
    bestFor: 'Bhajans, spiritual music, emotional hooks',
    octaveOffset: 0,
    harmonicWeights: [0.98, 0.18, 0.1, 0.028, 0.008],
    formantFreq: 2200,
    formantQ: 1.25,
    breathAmount: 0.0,
    chiffAmount: 0.0,
    attackSec: 0.052,
    releaseSec: 0.28,
    glideSec: 0.062,
    vibratoRateHz: 5.0,
    vibratoDelaySec: 0.24,
    accentColor: '#fb7185',
    cardTint: 'rgba(251, 113, 133, 0.16)',
  },
  {
    id: 'piccolo',
    name: 'Studio High Flute',
    origin: 'Nepali & Indian Lead',
    toneSummary: 'Pure sparkling high bamboo lead that floats cleanly over guitars, madal, and full drums.',
    bestFor: 'Top-line hooks, counter-melodies, climax sections',
    octaveOffset: 1,
    harmonicWeights: [0.9, 0.32, 0.11, 0.04, 0.012],
    formantFreq: 3400,
    formantQ: 1.18,
    breathAmount: 0.0,
    chiffAmount: 0.0,
    attackSec: 0.036,
    releaseSec: 0.2,
    glideSec: 0.038,
    vibratoRateHz: 5.7,
    vibratoDelaySec: 0.18,
    accentColor: '#22c55e',
    cardTint: 'rgba(34, 197, 94, 0.16)',
  },
];

export const DEFAULT_MIXER_STATE: MixerState = {
  channels: [
    { id: 'core', label: 'Flute Core', subtitle: 'Pure Tone', gainDb: 2.0, pan: 0, muted: false, solo: false, color: '#f59e0b' },
    { id: 'breath', label: 'Soft Air', subtitle: 'Onset Only', gainDb: -18.0, pan: 0, muted: true, solo: false, color: '#38bdf8' },
    { id: 'warmth', label: 'Analog Warmth', subtitle: 'Tube Body', gainDb: -10.5, pan: 0.02, muted: false, solo: false, color: '#fb7185' },
    { id: 'delay', label: 'Stereo Echo', subtitle: 'Dotted 8th', gainDb: -13.5, pan: 0.18, muted: false, solo: false, color: '#a78bfa' },
    { id: 'reverb', label: 'Hall Reverb', subtitle: 'Concert Space', gainDb: -7.0, pan: 0, muted: false, solo: false, color: '#14b8a6' },
  ],
  eq: {
    lowDb: -1.0,
    midDb: 2.0,
    highDb: 1.5,
  },
  masterDb: -1.0,
  reverbDecay: 2.5,
  delayTime: 0.34,
  delayFeedback: 0.28,
  warmthDrive: 0.16,
  vibratoDepth: 0.38,
  expression: 0.9,
  legatoGlide: true,
};

export interface MixPreset {
  id: string;
  name: string;
  mood: string;
  state: MixerState;
}

export const MIX_PRESETS: MixPreset[] = [
  {
    id: 'himalayan_ballad',
    name: 'Himalayan Ballad',
    mood: 'Pure zero-noise bansuri with lush valley hall reverb',
    state: {
      ...DEFAULT_MIXER_STATE,
      channels: [
        { id: 'core', label: 'Flute Core', subtitle: 'Pure Tone', gainDb: 2.5, pan: 0, muted: false, solo: false, color: '#f59e0b' },
        { id: 'breath', label: 'Soft Air', subtitle: 'Onset Only', gainDb: -22.0, pan: 0, muted: true, solo: false, color: '#38bdf8' },
        { id: 'warmth', label: 'Analog Warmth', subtitle: 'Tube Body', gainDb: -9.5, pan: 0.02, muted: false, solo: false, color: '#fb7185' },
        { id: 'delay', label: 'Stereo Echo', subtitle: 'Dotted 8th', gainDb: -12.5, pan: 0.16, muted: false, solo: false, color: '#a78bfa' },
        { id: 'reverb', label: 'Hall Reverb', subtitle: 'Concert Space', gainDb: -5.5, pan: 0, muted: false, solo: false, color: '#14b8a6' },
      ],
      eq: { lowDb: 0.5, midDb: 2.5, highDb: 1.5 },
      reverbDecay: 3.0,
      delayTime: 0.38,
      delayFeedback: 0.32,
      warmthDrive: 0.18,
      vibratoDepth: 0.42,
      expression: 0.92,
      legatoGlide: true,
    },
  },
  {
    id: 'studio_lead',
    name: 'Studio Lead',
    mood: 'Crystal upfront flute with zero hiss for pop tracks',
    state: {
      ...DEFAULT_MIXER_STATE,
      channels: [
        { id: 'core', label: 'Flute Core', subtitle: 'Pure Tone', gainDb: 3.0, pan: 0, muted: false, solo: false, color: '#f59e0b' },
        { id: 'breath', label: 'Soft Air', subtitle: 'Onset Only', gainDb: -28.0, pan: 0, muted: true, solo: false, color: '#38bdf8' },
        { id: 'warmth', label: 'Analog Warmth', subtitle: 'Tube Body', gainDb: -8.0, pan: 0, muted: false, solo: false, color: '#fb7185' },
        { id: 'delay', label: 'Stereo Echo', subtitle: 'Dotted 8th', gainDb: -14.5, pan: 0.22, muted: false, solo: false, color: '#a78bfa' },
        { id: 'reverb', label: 'Hall Reverb', subtitle: 'Concert Space', gainDb: -10.5, pan: 0, muted: false, solo: false, color: '#14b8a6' },
      ],
      eq: { lowDb: -2.0, midDb: 3.0, highDb: 2.5 },
      reverbDecay: 1.8,
      delayTime: 0.26,
      delayFeedback: 0.22,
      warmthDrive: 0.22,
      vibratoDepth: 0.32,
      expression: 0.95,
      legatoGlide: true,
    },
  },
  {
    id: 'cinema_score',
    name: 'Cinema Score',
    mood: 'Wide pure film cue with silky stereo tail',
    state: {
      ...DEFAULT_MIXER_STATE,
      channels: [
        { id: 'core', label: 'Flute Core', subtitle: 'Pure Tone', gainDb: 1.5, pan: -0.04, muted: false, solo: false, color: '#f59e0b' },
        { id: 'breath', label: 'Soft Air', subtitle: 'Onset Only', gainDb: -20.0, pan: 0, muted: true, solo: false, color: '#38bdf8' },
        { id: 'warmth', label: 'Analog Warmth', subtitle: 'Tube Body', gainDb: -10.0, pan: 0, muted: false, solo: false, color: '#fb7185' },
        { id: 'delay', label: 'Stereo Echo', subtitle: 'Dotted 8th', gainDb: -9.5, pan: -0.22, muted: false, solo: false, color: '#a78bfa' },
        { id: 'reverb', label: 'Hall Reverb', subtitle: 'Concert Space', gainDb: -3.5, pan: 0.06, muted: false, solo: false, color: '#14b8a6' },
      ],
      eq: { lowDb: 1.0, midDb: 1.5, highDb: 1.5 },
      reverbDecay: 3.8,
      delayTime: 0.46,
      delayFeedback: 0.4,
      warmthDrive: 0.14,
      vibratoDepth: 0.5,
      expression: 0.88,
      legatoGlide: true,
    },
  },
  {
    id: 'dry_natural',
    name: 'Dry Acoustic',
    mood: 'Pure close-mic zero-noise woodwind ready for Cubase FX',
    state: {
      ...DEFAULT_MIXER_STATE,
      channels: [
        { id: 'core', label: 'Flute Core', subtitle: 'Pure Tone', gainDb: 2.5, pan: 0, muted: false, solo: false, color: '#f59e0b' },
        { id: 'breath', label: 'Soft Air', subtitle: 'Onset Only', gainDb: -48.0, pan: 0, muted: true, solo: false, color: '#38bdf8' },
        { id: 'warmth', label: 'Analog Warmth', subtitle: 'Tube Body', gainDb: -24.0, pan: 0, muted: true, solo: false, color: '#fb7185' },
        { id: 'delay', label: 'Stereo Echo', subtitle: 'Dotted 8th', gainDb: -36.0, pan: 0, muted: true, solo: false, color: '#a78bfa' },
        { id: 'reverb', label: 'Hall Reverb', subtitle: 'Concert Space', gainDb: -20.0, pan: 0, muted: false, solo: false, color: '#14b8a6' },
      ],
      eq: { lowDb: 0, midDb: 0.5, highDb: 0.5 },
      reverbDecay: 1.1,
      delayTime: 0.25,
      delayFeedback: 0.12,
      warmthDrive: 0.04,
      vibratoDepth: 0.28,
      expression: 0.92,
      legatoGlide: true,
    },
  },
];

export const SCALE_OPTIONS: { id: ScaleId; label: string }[] = [
  { id: 'raag_yaman', label: 'Raag Yaman' },
  { id: 'raag_bhupali', label: 'Raag Bhupali' },
  { id: 'raag_bhairavi', label: 'Raag Bhairavi' },
  { id: 'major', label: 'Major Scale' },
  { id: 'minor_pentatonic', label: 'Minor Pentatonic' },
  { id: 'chromatic', label: 'All Keys' },
];

export const ROOT_OPTIONS = [
  { value: 0, label: 'C' },
  { value: 2, label: 'D' },
  { value: 4, label: 'E' },
  { value: 5, label: 'F' },
  { value: 7, label: 'G' },
  { value: 9, label: 'A' },
  { value: 11, label: 'B' },
];

export interface DemoMelody {
  id: string;
  name: string;
  style: string;
  voiceId: FluteVoiceId;
  events: DemoNoteEvent[];
}

export const DEMO_MELODIES: DemoMelody[] = [
  {
    id: 'himalayan_morning',
    name: 'Himalayan Morning',
    style: 'Raag Bhupali · Soulful Bansuri',
    voiceId: 'bansuri',
    events: [
      { midi: 62, startSec: 0.0, durationSec: 0.72, velocity: 0.74 },
      { midi: 64, startSec: 0.68, durationSec: 0.56, velocity: 0.8 },
      { midi: 66, startSec: 1.2, durationSec: 0.88, velocity: 0.88 },
      { midi: 69, startSec: 2.02, durationSec: 0.64, velocity: 0.82 },
      { midi: 71, startSec: 2.6, durationSec: 0.96, velocity: 0.92 },
      { midi: 69, startSec: 3.5, durationSec: 0.56, velocity: 0.76 },
      { midi: 66, startSec: 4.02, durationSec: 0.62, velocity: 0.82 },
      { midi: 64, startSec: 4.58, durationSec: 0.54, velocity: 0.74 },
      { midi: 62, startSec: 5.08, durationSec: 1.35, velocity: 0.85 },
      { midi: 69, startSec: 6.55, durationSec: 0.55, velocity: 0.78 },
      { midi: 71, startSec: 7.06, durationSec: 0.58, velocity: 0.86 },
      { midi: 74, startSec: 7.6, durationSec: 1.45, velocity: 0.94 },
    ],
  },
  {
    id: 'studio_ballad',
    name: 'Night Breeze Alap',
    style: 'Raag Yaman · Indian Bansuri',
    voiceId: 'murali',
    events: [
      { midi: 59, startSec: 0.0, durationSec: 0.7, velocity: 0.68 },
      { midi: 62, startSec: 0.66, durationSec: 0.6, velocity: 0.76 },
      { midi: 66, startSec: 1.2, durationSec: 0.95, velocity: 0.9 },
      { midi: 68, startSec: 2.1, durationSec: 0.5, velocity: 0.8 },
      { midi: 69, startSec: 2.55, durationSec: 0.78, velocity: 0.88 },
      { midi: 71, startSec: 3.28, durationSec: 0.66, velocity: 0.82 },
      { midi: 73, startSec: 3.9, durationSec: 0.92, velocity: 0.92 },
      { midi: 74, startSec: 4.78, durationSec: 1.28, velocity: 0.95 },
      { midi: 71, startSec: 6.1, durationSec: 0.6, velocity: 0.75 },
      { midi: 69, startSec: 6.66, durationSec: 0.68, velocity: 0.8 },
      { midi: 66, startSec: 7.3, durationSec: 1.35, velocity: 0.86 },
    ],
  },
  {
    id: 'concert_theme',
    name: 'Kathmandu Breeze',
    style: 'Himalayan Murali · Nepali Folk',
    voiceId: 'concert',
    events: [
      { midi: 64, startSec: 0.0, durationSec: 0.48, velocity: 0.78 },
      { midi: 67, startSec: 0.46, durationSec: 0.44, velocity: 0.84 },
      { midi: 71, startSec: 0.88, durationSec: 0.86, velocity: 0.92 },
      { midi: 72, startSec: 1.72, durationSec: 0.44, velocity: 0.82 },
      { midi: 71, startSec: 2.14, durationSec: 0.44, velocity: 0.8 },
      { midi: 69, startSec: 2.56, durationSec: 0.9, velocity: 0.86 },
      { midi: 67, startSec: 3.44, durationSec: 0.46, velocity: 0.78 },
      { midi: 69, startSec: 3.88, durationSec: 0.46, velocity: 0.82 },
      { midi: 71, startSec: 4.32, durationSec: 0.46, velocity: 0.88 },
      { midi: 76, startSec: 4.76, durationSec: 1.48, velocity: 0.95 },
    ],
  },
];

export const COMPUTER_KEY_BINDINGS: { code: string; label: string; offset: number }[] = [
  { code: 'KeyA', label: 'A', offset: 0 }, // C
  { code: 'KeyW', label: 'W', offset: 1 }, // C#
  { code: 'KeyS', label: 'S', offset: 2 }, // D
  { code: 'KeyE', label: 'E', offset: 3 }, // D#
  { code: 'KeyD', label: 'D', offset: 4 }, // E
  { code: 'KeyF', label: 'F', offset: 5 }, // F
  { code: 'KeyT', label: 'T', offset: 6 }, // F#
  { code: 'KeyG', label: 'G', offset: 7 }, // G
  { code: 'KeyY', label: 'Y', offset: 8 }, // G#
  { code: 'KeyH', label: 'H', offset: 9 }, // A
  { code: 'KeyU', label: 'U', offset: 10 }, // A#
  { code: 'KeyJ', label: 'J', offset: 11 }, // B
  { code: 'KeyK', label: 'K', offset: 12 }, // C+1
  { code: 'KeyO', label: 'O', offset: 13 }, // C#+1
  { code: 'KeyL', label: 'L', offset: 14 }, // D+1
  { code: 'KeyP', label: 'P', offset: 15 }, // D#+1
  { code: 'Semicolon', label: ';', offset: 16 }, // E+1
];
