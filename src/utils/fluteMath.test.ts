import test from 'node:test';
import assert from 'node:assert/strict';
import {
  midiToFrequency,
  midiToNoteName,
  isBlackKey,
  isMidiInScale,
  dbToLinear,
  formatDb,
  formatPan,
  computeEffectiveChannelGain,
  hasAnySolo,
  pitchBend14BitToSemitones,
  normalizeMixerState,
  calculateChecklistProgress,
  getDemoMelodyDuration,
  getMidiRangeNotes,
  getSevenColorForMidi,
  MIDI_FULL_MIN,
  MIDI_FULL_MAX,
  SEVEN_NOTE_COLORS,
  type MixerState,
} from './fluteMath';

test('midiToFrequency returns accurate tuning for A4, C4, and pitch bend', () => {
  assert.ok(Math.abs(midiToFrequency(69) - 440) < 0.001);
  assert.ok(Math.abs(midiToFrequency(60) - 261.6256) < 0.01);
  assert.ok(Math.abs(midiToFrequency(69, 12) - 880) < 0.001);
  assert.ok(Math.abs(midiToFrequency(69, -12) - 220) < 0.001);
});

test('midiToNoteName and isBlackKey handle octave boundaries cleanly', () => {
  assert.equal(midiToNoteName(60), 'C4');
  assert.equal(midiToNoteName(61), 'C#4');
  assert.equal(midiToNoteName(69), 'A4');
  assert.equal(isBlackKey(60), false);
  assert.equal(isBlackKey(61), true);
  assert.equal(isBlackKey(64), false);
  assert.equal(isBlackKey(66), true);
});

test('isMidiInScale identifies Raag Yaman and Raag Bhupali notes accurately', () => {
  // Root D (2): Raag Yaman has sharp 4th (F# + 6 semitones = G# = 8)
  assert.equal(isMidiInScale(60, 0, 'raag_yaman'), true); // C = Sa
  assert.equal(isMidiInScale(66, 0, 'raag_yaman'), true); // F# = Tivra Ma
  assert.equal(isMidiInScale(65, 0, 'raag_yaman'), false); // Natural F excluded
  assert.equal(isMidiInScale(62, 2, 'raag_bhupali'), true); // D root
  assert.equal(isMidiInScale(67, 2, 'raag_bhupali'), false); // 4th excluded in Bhupali
});

test('dbToLinear, formatDb, and formatPan convert console values safely', () => {
  assert.equal(dbToLinear(-48), 0);
  assert.equal(dbToLinear(-60), 0);
  assert.ok(Math.abs(dbToLinear(0) - 1) < 0.0001);
  assert.ok(Math.abs(dbToLinear(-6) - 0.5012) < 0.01);
  assert.equal(formatDb(-48), '-∞ dB');
  assert.equal(formatDb(2.5), '+2.5 dB');
  assert.equal(formatDb(0), '0.0 dB');
  assert.equal(formatPan(0), 'C');
  assert.equal(formatPan(-0.5), 'L50');
  assert.equal(formatPan(0.75), 'R75');
});

test('computeEffectiveChannelGain honors mute and solo priority', () => {
  const channels = [
    { gainDb: 0, muted: false, solo: false },
    { gainDb: 0, muted: true, solo: true },
  ];
  assert.equal(hasAnySolo(channels), true);
  assert.equal(computeEffectiveChannelGain(channels[0], true), 0);
  assert.equal(computeEffectiveChannelGain(channels[1], true), 1);
  assert.equal(computeEffectiveChannelGain({ gainDb: 0, muted: true, solo: false }, false), 0);
});

test('pitchBend14BitToSemitones centers at 8192 and scales endpoints', () => {
  assert.equal(pitchBend14BitToSemitones(0, 64, 2), 0); // 8192
  assert.ok(Math.abs(pitchBend14BitToSemitones(0, 0, 2) - -2) < 0.001);
  assert.ok(Math.abs(pitchBend14BitToSemitones(127, 127, 2) - 2) < 0.001);
});

test('normalizeMixerState clamps out-of-range persisted values safely', () => {
  const fallback: MixerState = {
    channels: [
      { id: 'core', label: 'Flute Core', subtitle: 'Dry', gainDb: 0, pan: 0, muted: false, solo: false, color: '#f59e0b' },
    ],
    eq: { lowDb: 0, midDb: 0, highDb: 0 },
    masterDb: -1,
    reverbDecay: 2.2,
    delayTime: 0.34,
    delayFeedback: 0.3,
    warmthDrive: 0.25,
    vibratoDepth: 0.45,
    expression: 0.85,
    legatoGlide: true,
  };
  const normalized = normalizeMixerState(
    {
      masterDb: 99,
      reverbDecay: 0.01,
      eq: { lowDb: -40, midDb: 4, highDb: 30 },
      channels: [{ id: 'core', label: 'Flute Core', subtitle: 'Dry', gainDb: -99, pan: 5, muted: true, solo: false, color: '#000' }],
    },
    fallback,
  );
  assert.equal(normalized.masterDb, 6);
  assert.equal(normalized.reverbDecay, 0.6);
  assert.equal(normalized.eq.lowDb, -12);
  assert.equal(normalized.eq.highDb, 12);
  assert.equal(normalized.channels[0].gainDb, -48);
  assert.equal(normalized.channels[0].pan, 1);
  assert.equal(normalized.channels[0].muted, true);
});

test('calculateChecklistProgress and getDemoMelodyDuration compute accurate totals', () => {
  assert.deepEqual(calculateChecklistProgress(['a', 'b', 'a'], 8), {
    completed: 2,
    total: 8,
    percent: 25,
  });
  assert.equal(
    getDemoMelodyDuration([
      { midi: 64, startSec: 0, durationSec: 0.5, velocity: 0.8 },
      { midi: 67, startSec: 0.5, durationSec: 1.2, velocity: 0.9 },
    ]),
    1.7,
  );
});

test('full C0–C8 MIDI range spans 97 keys with 7 distinct rainbow colors', () => {
  const notes = getMidiRangeNotes(MIDI_FULL_MIN, MIDI_FULL_MAX);
  assert.equal(notes.length, 97);
  assert.equal(midiToNoteName(notes[0]), 'C0');
  assert.equal(midiToNoteName(notes[notes.length - 1]), 'C8');
  assert.equal(notes.filter((m) => !isBlackKey(m)).length, 57);
  assert.equal(notes.filter((m) => isBlackKey(m)).length, 40);

  assert.equal(SEVEN_NOTE_COLORS.length, 7);
  const distinctBgs = new Set(SEVEN_NOTE_COLORS.map((c) => c.bg));
  assert.equal(distinctBgs.size, 7);
  assert.equal(getSevenColorForMidi(60).sargam, 'Sa'); // C4
  assert.equal(getSevenColorForMidi(62).sargam, 'Re'); // D4
  assert.equal(getSevenColorForMidi(71).sargam, 'Ni'); // B4
  assert.equal(getSevenColorForMidi(12).name, getSevenColorForMidi(108).name); // C0 === C8 color
});
