export type FluteVoiceId =
  | 'bansuri'
  | 'concert'
  | 'murali'
  | 'shakuhachi'
  | 'pan'
  | 'piccolo';

export type ScaleId =
  | 'chromatic'
  | 'major'
  | 'minor_pentatonic'
  | 'raag_yaman'
  | 'raag_bhupali'
  | 'raag_bhairavi';

export interface ConsoleChannelState {
  id: 'core' | 'breath' | 'warmth' | 'delay' | 'reverb';
  label: string;
  subtitle: string;
  gainDb: number; // -48 to +6
  pan: number; // -1 (L) to +1 (R)
  muted: boolean;
  solo: boolean;
  color: string;
}

export interface EqSettings {
  lowDb: number; // -12 to +12 at 140Hz
  midDb: number; // -12 to +12 at 1.2kHz
  highDb: number; // -12 to +12 at 6.5kHz
}

export interface MixerState {
  channels: ConsoleChannelState[];
  eq: EqSettings;
  masterDb: number; // -48 to +6
  reverbDecay: number; // 0.6 to 4.5s
  delayTime: number; // 0.12 to 0.75s
  delayFeedback: number; // 0 to 0.72
  warmthDrive: number; // 0 to 1
  vibratoDepth: number; // 0 to 1
  expression: number; // 0 to 1 (CC11)
  legatoGlide: boolean;
}

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;

export const MIDI_FULL_MIN = 12; // C0
export const MIDI_FULL_MAX = 108; // C8

export interface NoteColorSpec {
  name: string;
  sargam: string;
  bg: string;
  bgHover: string;
  border: string;
  text: string;
  dot: string;
  blackTint: string;
}

// 7 distinct rainbow / sargam colors mapped to diatonic notes C, D, E, F, G, A, B
export const SEVEN_NOTE_COLORS: readonly NoteColorSpec[] = [
  { name: 'Red', sargam: 'Sa', bg: '#ef4444', bgHover: '#f87171', border: '#991b1b', text: '#ffffff', dot: '#fee2e2', blackTint: '#7f1d1d' },
  { name: 'Orange', sargam: 'Re', bg: '#f97316', bgHover: '#fb923c', border: '#9a3412', text: '#ffffff', dot: '#ffedd5', blackTint: '#7c2d12' },
  { name: 'Yellow', sargam: 'Ga', bg: '#facc15', bgHover: '#fde047', border: '#a16207', text: '#1e1b08', dot: '#713f12', blackTint: '#713f12' },
  { name: 'Green', sargam: 'Ma', bg: '#22c55e', bgHover: '#4ade80', border: '#166534', text: '#052e16', dot: '#14532d', blackTint: '#14532d' },
  { name: 'Cyan', sargam: 'Pa', bg: '#06b6d4', bgHover: '#22d3ee', border: '#155e75', text: '#042f2e', dot: '#164e63', blackTint: '#155e75' },
  { name: 'Indigo', sargam: 'Dha', bg: '#6366f1', bgHover: '#818cf8', border: '#3730a3', text: '#ffffff', dot: '#e0e7ff', blackTint: '#312e81' },
  { name: 'Violet', sargam: 'Ni', bg: '#a855f7', bgHover: '#c084fc', border: '#6b21a8', text: '#ffffff', dot: '#f3e8ff', blackTint: '#581c87' },
];

const PC_TO_DIATONIC_INDEX: readonly number[] = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];

export function getSevenColorForMidi(midi: number): NoteColorSpec {
  const pc = ((Math.round(midi) % 12) + 12) % 12;
  return SEVEN_NOTE_COLORS[PC_TO_DIATONIC_INDEX[pc]];
}

export function getMidiRangeNotes(minMidi = MIDI_FULL_MIN, maxMidi = MIDI_FULL_MAX): number[] {
  const low = Math.floor(clamp(minMidi, 0, 127));
  const high = Math.floor(clamp(maxMidi, low, 127));
  return Array.from({ length: high - low + 1 }, (_, i) => low + i);
}

export const SCALE_INTERVALS: Record<ScaleId, readonly number[]> = {
  chromatic: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  major: [0, 2, 4, 5, 7, 9, 11],
  minor_pentatonic: [0, 3, 5, 7, 10],
  raag_yaman: [0, 2, 4, 6, 7, 9, 11], // Sa Re Ga Ma# Pa Dha Ni
  raag_bhupali: [0, 2, 4, 7, 9], // Sa Re Ga Pa Dha
  raag_bhairavi: [0, 1, 3, 5, 7, 8, 10], // Sa re ga Ma Pa dha ni
};

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function midiToFrequency(midi: number, bendSemitones = 0): number {
  const safeMidi = clamp(midi + bendSemitones, 0, 127);
  return 440 * Math.pow(2, (safeMidi - 69) / 12);
}

export function midiToNoteName(midi: number): string {
  const rounded = Math.round(clamp(midi, 0, 127));
  const note = NOTE_NAMES[rounded % 12];
  const octave = Math.floor(rounded / 12) - 1;
  return `${note}${octave}`;
}

export function isBlackKey(midi: number): boolean {
  const pc = ((Math.round(midi) % 12) + 12) % 12;
  return pc === 1 || pc === 3 || pc === 6 || pc === 8 || pc === 10;
}

export function isMidiInScale(midi: number, rootPitchClass: number, scaleId: ScaleId): boolean {
  const normalizedRoot = ((Math.round(rootPitchClass) % 12) + 12) % 12;
  const interval = (((Math.round(midi) - normalizedRoot) % 12) + 12) % 12;
  return SCALE_INTERVALS[scaleId].includes(interval);
}

export function dbToLinear(db: number): number {
  if (!Number.isFinite(db) || db <= -48) return 0;
  return Math.pow(10, clamp(db, -48, 12) / 20);
}

export function formatDb(db: number): string {
  if (!Number.isFinite(db) || db <= -48) return '-∞ dB';
  const clamped = clamp(db, -48, 12);
  const rounded = Math.round(clamped * 10) / 10;
  return `${rounded > 0 ? '+' : ''}${rounded.toFixed(1)} dB`;
}

export function formatPan(pan: number): string {
  const clamped = clamp(pan, -1, 1);
  if (Math.abs(clamped) < 0.04) return 'C';
  const pct = Math.round(Math.abs(clamped) * 100);
  return clamped < 0 ? `L${pct}` : `R${pct}`;
}

export function computeEffectiveChannelGain(
  channel: Pick<ConsoleChannelState, 'gainDb' | 'muted' | 'solo'>,
  anySoloActive: boolean,
): number {
  if (anySoloActive && !channel.solo) return 0;
  if (channel.muted && !channel.solo) return 0;
  return dbToLinear(channel.gainDb);
}

export function hasAnySolo(channels: Pick<ConsoleChannelState, 'solo'>[]): boolean {
  return channels.some((ch) => ch.solo);
}

export function pitchBend14BitToSemitones(lsb: number, msb: number, rangeSemitones = 2): number {
  const raw = ((msb & 0x7f) << 7) | (lsb & 0x7f);
  const normalized = (raw - 8192) / 8192;
  return clamp(normalized, -1, 1) * rangeSemitones;
}

export function normalizeMixerState(partial: Partial<MixerState> | null | undefined, fallback: MixerState): MixerState {
  if (!partial || typeof partial !== 'object') return fallback;
  const channels = fallback.channels.map((baseCh) => {
    const incoming = Array.isArray(partial.channels)
      ? partial.channels.find((c) => c && c.id === baseCh.id)
      : undefined;
    if (!incoming) return baseCh;
    return {
      ...baseCh,
      gainDb: clamp(Number(incoming.gainDb ?? baseCh.gainDb), -48, 6),
      pan: clamp(Number(incoming.pan ?? baseCh.pan), -1, 1),
      muted: Boolean(incoming.muted),
      solo: Boolean(incoming.solo),
    };
  });

  const eq = {
    lowDb: clamp(Number(partial.eq?.lowDb ?? fallback.eq.lowDb), -12, 12),
    midDb: clamp(Number(partial.eq?.midDb ?? fallback.eq.midDb), -12, 12),
    highDb: clamp(Number(partial.eq?.highDb ?? fallback.eq.highDb), -12, 12),
  };

  return {
    channels,
    eq,
    masterDb: clamp(Number(partial.masterDb ?? fallback.masterDb), -48, 6),
    reverbDecay: clamp(Number(partial.reverbDecay ?? fallback.reverbDecay), 0.6, 4.5),
    delayTime: clamp(Number(partial.delayTime ?? fallback.delayTime), 0.12, 0.75),
    delayFeedback: clamp(Number(partial.delayFeedback ?? fallback.delayFeedback), 0, 0.72),
    warmthDrive: clamp(Number(partial.warmthDrive ?? fallback.warmthDrive), 0, 1),
    vibratoDepth: clamp(Number(partial.vibratoDepth ?? fallback.vibratoDepth), 0, 1),
    expression: clamp(Number(partial.expression ?? fallback.expression), 0.05, 1),
    legatoGlide: typeof partial.legatoGlide === 'boolean' ? partial.legatoGlide : fallback.legatoGlide,
  };
}

export function calculateChecklistProgress(completedIds: string[], totalSteps: number): {
  completed: number;
  total: number;
  percent: number;
} {
  const safeTotal = Math.max(1, Math.floor(totalSteps));
  const uniqueCompleted = new Set(completedIds).size;
  const completed = clamp(uniqueCompleted, 0, safeTotal);
  return {
    completed,
    total: safeTotal,
    percent: Math.round((completed / safeTotal) * 100),
  };
}

export interface DemoNoteEvent {
  midi: number;
  startSec: number;
  durationSec: number;
  velocity: number; // 0..1
}

export function getDemoMelodyDuration(events: DemoNoteEvent[]): number {
  return events.reduce((max, ev) => Math.max(max, ev.startSec + ev.durationSec), 0);
}
