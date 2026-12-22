import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Palette, Play, Square, Volume2 } from 'lucide-react';
import {
  COMPUTER_KEY_BINDINGS,
  DEMO_MELODIES,
  FLUTE_VOICES,
  ROOT_OPTIONS,
  SCALE_OPTIONS,
  type DemoMelody,
} from '../data/studioData';
import {
  getMidiRangeNotes,
  getSevenColorForMidi,
  isBlackKey,
  isMidiInScale,
  MIDI_FULL_MAX,
  MIDI_FULL_MIN,
  midiToFrequency,
  midiToNoteName,
  SEVEN_NOTE_COLORS,
  type FluteVoiceId,
  type ScaleId,
} from '../utils/fluteMath';

interface FluteKeyboardProps {
  selectedVoice: FluteVoiceId;
  onSelectVoice: (voiceId: FluteVoiceId) => void;
  baseOctave: number;
  onChangeOctave: (octave: number) => void;
  selectedScale: ScaleId;
  onSelectScale: (scale: ScaleId) => void;
  scaleRoot: number;
  onSelectRoot: (root: number) => void;
  activeNotes: Set<number>;
  lastNoteMidi: number | null;
  pitchBend: number;
  onPitchBendChange: (semitones: number) => void;
  vibratoDepth: number;
  onVibratoChange: (value: number) => void;
  expression: number;
  onExpressionChange: (value: number) => void;
  legatoGlide: boolean;
  onToggleLegato: () => void;
  onNoteDown: (midi: number, velocity?: number) => void;
  onNoteUp: (midi: number) => void;
  isDemoPlaying: boolean;
  activeDemoId: string;
  onPlayDemo: (melody: DemoMelody) => void;
  onStopDemo: () => void;
}

const WHITE_KEY_WIDTH_PX = 36;
const BLACK_KEY_WIDTH_PX = 24;
const OCTAVE_JUMPS = [0, 1, 2, 3, 4, 5, 6, 7, 8] as const;

export function FluteKeyboard({
  selectedVoice,
  onSelectVoice,
  baseOctave,
  onChangeOctave,
  selectedScale,
  onSelectScale,
  scaleRoot,
  onSelectRoot,
  activeNotes,
  lastNoteMidi,
  pitchBend,
  onPitchBendChange,
  vibratoDepth,
  onVibratoChange,
  expression,
  onExpressionChange,
  legatoGlide,
  onToggleLegato,
  onNoteDown,
  onNoteUp,
  isDemoPlaying,
  activeDemoId,
  onPlayDemo,
  onStopDemo,
}: FluteKeyboardProps) {
  const [rainbowMode, setRainbowMode] = useState(true);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const voice = FLUTE_VOICES.find((v) => v.id === selectedVoice) ?? FLUTE_VOICES[0];

  // Full grand MIDI range: C0 (12) through C8 (108) = 97 keys (57 white, 40 black)
  const allMidis = getMidiRangeNotes(MIDI_FULL_MIN, MIDI_FULL_MAX);
  const whiteMidis = allMidis.filter((m) => !isBlackKey(m));
  const totalBoardWidthPx = whiteMidis.length * WHITE_KEY_WIDTH_PX + 12;

  const computerBaseMidi = (baseOctave + 1) * 12;
  const computerHintByMidi = new Map(
    COMPUTER_KEY_BINDINGS.map((b) => [computerBaseMidi + b.offset, b.label]),
  );

  // Smoothly scroll keyboard viewport to center on the chosen octave (defaults to C4)
  useEffect(() => {
    const scroller = scrollContainerRef.current;
    if (!scroller) return;
    const targetMidi = (baseOctave + 1) * 12;
    const whitesBefore = whiteMidis.filter((m) => m < targetMidi).length;
    const targetLeft = Math.max(
      0,
      whitesBefore * WHITE_KEY_WIDTH_PX - scroller.clientWidth * 0.25,
    );
    scroller.scrollTo({ left: targetLeft, behavior: 'smooth' });
  }, [baseOctave]);

  const currentFreq =
    lastNoteMidi !== null
      ? midiToFrequency(lastNoteMidi + voice.octaveOffset * 12, pitchBend)
      : null;

  return (
    <section
      id="play-studio"
      className="mx-auto max-w-7xl scroll-mt-28 px-4 py-6 sm:px-6 md:scroll-mt-20 lg:px-8"
      aria-label="Playable MIDI Flute Studio"
    >
      <div className="studio-surface rounded-2xl p-5 sm:p-6 lg:p-7">
        {/* Header + Demo Player */}
        <div className="flex flex-col gap-4 border-b border-[var(--studio-border)] pb-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-medium text-[var(--studio-accent)]">
              01. Live Pro MIDI Flute Deck &middot; C0&ndash;C8 Full Range
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-[var(--studio-text)]">
              {voice.name} &mdash;{' '}
              <span className="font-normal text-[var(--studio-muted)]">{voice.origin}</span>
            </h2>
            <p className="mt-1 text-sm text-[var(--studio-muted)]">{voice.toneSummary}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {DEMO_MELODIES.map((melody) => {
              const running = isDemoPlaying && activeDemoId === melody.id;
              return (
                <button
                  key={melody.id}
                  type="button"
                  onClick={() => (running ? onStopDemo() : onPlayDemo(melody))}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    running
                      ? 'border-[var(--studio-accent)] bg-[var(--studio-accent)] text-[var(--studio-accent-text)]'
                      : 'border-[var(--studio-border)] bg-white/5 text-[var(--studio-text)] hover:bg-white/10'
                  }`}
                >
                  {running ? (
                    <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  ) : (
                    <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  )}
                  <span>{melody.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 6 Flute Voice Selector Buttons — color-tuned zero-noise pro instruments */}
        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {FLUTE_VOICES.map((item) => {
            const active = item.id === selectedVoice;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectVoice(item.id)}
                aria-pressed={active}
                style={{
                  borderColor: active ? item.accentColor : `${item.accentColor}55`,
                  background: active
                    ? `linear-gradient(145deg, ${item.cardTint} 0%, rgba(15, 20, 38, 0.92) 100%)`
                    : `linear-gradient(145deg, rgba(255,255,255,0.04) 0%, rgba(12,15,28,0.65) 100%)`,
                  boxShadow: active ? `0 0 0 1px ${item.accentColor}66, 0 8px 20px -10px ${item.accentColor}` : 'none',
                }}
                className="flex flex-col items-start rounded-xl border p-3.5 text-left transition-all duration-150 hover:brightness-110 cursor-pointer"
              >
                <span
                  aria-hidden="true"
                  className="mb-2.5 h-2 w-10 rounded-full"
                  style={{
                    backgroundColor: item.accentColor,
                    opacity: active ? 1 : 0.72,
                  }}
                />
                <span className="text-sm font-semibold text-white whitespace-nowrap">
                  {item.name}
                </span>
                <span
                  className="mt-0.5 text-xs line-clamp-1"
                  style={{ color: active ? '#f1f5f9' : 'var(--studio-muted)' }}
                >
                  {item.origin}
                </span>
              </button>
            );
          })}
        </div>

        {/* Expression & Scale Toolbar */}
        <div className="mt-5 grid grid-cols-1 gap-4 rounded-xl border border-[var(--studio-border)] bg-black/25 p-4 lg:grid-cols-12 lg:items-center">
          {/* Scale + Octave */}
          <div className="flex flex-wrap items-center gap-3 lg:col-span-5">
            <label className="flex flex-col gap-1 text-xs text-[var(--studio-muted)]">
              <span>Scale Guide</span>
              <select
                aria-label="Scale Guide"
                value={selectedScale}
                onChange={(e) => onSelectScale(e.target.value as ScaleId)}
                className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface-solid)] px-2.5 py-1.5 text-xs font-medium text-[var(--studio-text)]"
              >
                {SCALE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 text-xs text-[var(--studio-muted)]">
              <span>Sa / Root</span>
              <select
                aria-label="Root note"
                value={scaleRoot}
                onChange={(e) => onSelectRoot(Number(e.target.value))}
                className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface-solid)] px-2.5 py-1.5 text-xs font-medium text-[var(--studio-text)]"
              >
                {ROOT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex flex-col gap-1 text-xs text-[var(--studio-muted)]">
              <span>Key Octave (C0&ndash;C8)</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Octave down"
                  onClick={() => onChangeOctave(Math.max(0, baseOctave - 1))}
                  className="rounded-md border border-[var(--studio-border)] bg-white/5 p-1.5 text-[var(--studio-text)] hover:bg-white/10 cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <span className="w-10 text-center font-mono text-xs font-medium text-[var(--studio-text)] tabular-nums">
                  C{baseOctave}
                </span>
                <button
                  type="button"
                  aria-label="Octave up"
                  onClick={() => onChangeOctave(Math.min(8, baseOctave + 1))}
                  className="rounded-md border border-[var(--studio-border)] bg-white/5 p-1.5 text-[var(--studio-text)] hover:bg-white/10 cursor-pointer"
                >
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1 text-xs text-[var(--studio-muted)]">
              <span>Meend Glide</span>
              <button
                type="button"
                aria-pressed={legatoGlide}
                onClick={onToggleLegato}
                className={`min-w-[88px] rounded-lg border px-3 py-1.5 text-center text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  legatoGlide
                    ? 'border-[var(--studio-accent)] bg-[var(--studio-accent)]/20 text-[var(--studio-text)]'
                    : 'border-[var(--studio-border)] bg-white/5 text-[var(--studio-muted)]'
                }`}
              >
                {legatoGlide ? 'Legato ON' : 'Poly Off'}
              </button>
            </div>
          </div>

          {/* Real-time Expression Wheels */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-5">
            <label className="flex flex-col gap-1.5 text-xs text-[var(--studio-muted)]">
              <div className="flex justify-between">
                <span>Pitch Bend</span>
                <span className="font-mono text-[var(--studio-text)] tabular-nums">
                  {pitchBend > 0 ? `+${pitchBend.toFixed(1)}` : pitchBend.toFixed(1)} st
                </span>
              </div>
              <input
                type="range"
                min={-2}
                max={2}
                step={0.1}
                value={pitchBend}
                onChange={(e) => onPitchBendChange(Number(e.target.value))}
                onMouseUp={() => onPitchBendChange(0)}
                onTouchEnd={() => onPitchBendChange(0)}
                className="studio-slider w-full"
                aria-label="Pitch Bend semitones"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-xs text-[var(--studio-muted)]">
              <div className="flex justify-between">
                <span>CC1 Vibrato</span>
                <span className="font-mono text-[var(--studio-text)] tabular-nums">
                  {Math.round(vibratoDepth * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={vibratoDepth}
                onChange={(e) => onVibratoChange(Number(e.target.value))}
                className="studio-slider w-full"
                aria-label="CC1 Vibrato depth"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-xs text-[var(--studio-muted)]">
              <div className="flex justify-between">
                <span>CC11 Dynamics</span>
                <span className="font-mono text-[var(--studio-text)] tabular-nums">
                  {Math.round(expression * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.15}
                max={1}
                step={0.01}
                value={expression}
                onChange={(e) => onExpressionChange(Number(e.target.value))}
                className="studio-slider w-full"
                aria-label="CC11 Breath expression"
              />
            </label>
          </div>

          {/* Live Note Readout */}
          <div className="flex items-center justify-between rounded-lg border border-[var(--studio-border)] bg-white/[0.04] px-3.5 py-2.5 lg:col-span-2 lg:flex-col lg:items-end lg:justify-center">
            <div className="flex items-center gap-1.5 text-xs text-[var(--studio-muted)]">
              <Volume2 className="h-3.5 w-3.5 text-[var(--studio-accent)]" aria-hidden="true" />
              <span>Active Note</span>
            </div>
            <div
              data-testid="active-note-readout"
              className="font-mono text-sm font-semibold text-[var(--studio-text)] tabular-nums"
            >
              {lastNoteMidi !== null
                ? `${midiToNoteName(lastNoteMidi)} · ${currentFreq?.toFixed(1)} Hz`
                : 'Ready'}
            </div>
          </div>
        </div>

        {/* 7-Color Bar + C0–C8 Octave Jump Controls */}
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Quick Octave Jump C0..C8 */}
          <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Jump to octave">
            <span className="mr-1.5 text-xs text-[var(--studio-muted)]">Jump:</span>
            {OCTAVE_JUMPS.map((oct) => {
              const active = baseOctave === oct;
              return (
                <button
                  key={oct}
                  type="button"
                  onClick={() => onChangeOctave(oct)}
                  aria-pressed={active}
                  className={`rounded-md border px-2 py-1 font-mono text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-[var(--studio-accent)] bg-[var(--studio-accent)] text-[var(--studio-accent-text)]'
                      : 'border-[var(--studio-border)] bg-white/5 text-[var(--studio-muted)] hover:bg-white/10 hover:text-[var(--studio-text)]'
                  }`}
                >
                  C{oct}
                </button>
              );
            })}
          </div>

          {/* 7-Color Swatches + Mode Toggle */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-[11px] text-[var(--studio-muted)]">
              {SEVEN_NOTE_COLORS.map((col, idx) => (
                <span key={col.name} className="inline-flex items-center gap-1 whitespace-nowrap">
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 rounded-sm ring-1 ring-white/25"
                    style={{ backgroundColor: col.bg }}
                  />
                  <span className="font-mono text-[10px] text-[var(--studio-text)]">
                    {['C', 'D', 'E', 'F', 'G', 'A', 'B'][idx]}
                  </span>
                </span>
              ))}
            </div>

            <button
              type="button"
              aria-pressed={rainbowMode}
              onClick={() => setRainbowMode((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                rainbowMode
                  ? 'border-[var(--studio-accent)] bg-[var(--studio-accent)]/20 text-[var(--studio-text)]'
                  : 'border-[var(--studio-border)] bg-white/5 text-[var(--studio-muted)] hover:text-[var(--studio-text)]'
              }`}
            >
              <Palette className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{rainbowMode ? '7-Color ON' : 'Classic Keys'}</span>
            </button>
          </div>
        </div>

        {/* Playable Full C0–C8 (97-Key) 7-Color MIDI Keyboard */}
        <div
          ref={scrollContainerRef}
          className="mt-3 overflow-x-auto pb-2"
        >
          <div
            data-testid="midi-keyboard-surface"
            style={{ width: `${totalBoardWidthPx}px` }}
            className="relative flex h-48 select-none rounded-xl border border-white/15 bg-[#080a14] p-1.5 shadow-inner"
            role="group"
            aria-label="Full C0 to C8 7-color flute MIDI keyboard"
          >
            {/* 57 White Keys: C0..C8 */}
            {whiteMidis.map((midi) => {
              const pressed = activeNotes.has(midi);
              const inScale =
                selectedScale !== 'chromatic' && isMidiInScale(midi, scaleRoot, selectedScale);
              const hint = computerHintByMidi.get(midi);
              const colorSpec = getSevenColorForMidi(midi);
              const isCNote = midi % 12 === 0;
              const isRoot = midi % 12 === scaleRoot && selectedScale !== 'chromatic';

              return (
                <button
                  key={midi}
                  type="button"
                  aria-label={`Play ${midiToNoteName(midi)}`}
                  aria-pressed={pressed}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    onNoteDown(midi, 0.88);
                  }}
                  onPointerUp={() => onNoteUp(midi)}
                  onPointerLeave={() => {
                    if (pressed) onNoteUp(midi);
                  }}
                  onPointerCancel={() => onNoteUp(midi)}
                  style={
                    rainbowMode
                      ? {
                          width: `${WHITE_KEY_WIDTH_PX}px`,
                          backgroundColor: pressed ? '#ffffff' : colorSpec.bg,
                          borderColor: pressed ? colorSpec.bg : colorSpec.border,
                          color: pressed ? '#0f172a' : colorSpec.text,
                          opacity: selectedScale !== 'chromatic' && !inScale && !pressed ? 0.56 : 1,
                          boxShadow: pressed
                            ? `inset 0 0 0 2px ${colorSpec.bg}, 0 0 18px ${colorSpec.bg}`
                            : 'inset 0 -4px 0 rgba(0,0,0,0.22)',
                        }
                      : {
                          width: `${WHITE_KEY_WIDTH_PX}px`,
                        }
                  }
                  className={`relative flex h-full shrink-0 flex-col items-center justify-end rounded-b-md border pb-2 transition-transform duration-75 cursor-pointer ${
                    pressed ? 'translate-y-[1px]' : ''
                  } ${
                    !rainbowMode
                      ? pressed
                        ? 'border-[var(--studio-accent)] bg-[var(--studio-accent)] text-[var(--studio-accent-text)]'
                        : isRoot
                          ? 'border-black/25 bg-amber-100 text-slate-900 hover:bg-amber-200'
                          : inScale
                            ? 'border-black/25 bg-slate-100 text-slate-900 hover:bg-white'
                            : 'border-black/25 bg-slate-300/85 text-slate-600 hover:bg-slate-200'
                      : 'hover:brightness-110'
                  }`}
                >
                  {inScale && !pressed && (
                    <span
                      aria-hidden="true"
                      className="mb-1 h-1.5 w-1.5 rounded-full"
                      style={{
                        backgroundColor: rainbowMode
                          ? colorSpec.dot
                          : isRoot
                            ? '#d97706'
                            : '#0d9488',
                      }}
                    />
                  )}
                  {hint && (
                    <span className="font-mono text-[9px] font-bold opacity-85">{hint}</span>
                  )}
                  <span
                    className={`font-mono text-[9px] ${
                      isCNote ? 'font-bold underline decoration-2 underline-offset-2' : 'font-medium opacity-85'
                    }`}
                  >
                    {midiToNoteName(midi)}
                  </span>
                </button>
              );
            })}

            {/* 40 Black Keys: C#0..A#7 */}
            {allMidis.map((midi) => {
              if (!isBlackKey(midi)) return null;
              const whitesBefore = allMidis.filter((m) => m < midi && !isBlackKey(m)).length;
              const leftPx = 6 + whitesBefore * WHITE_KEY_WIDTH_PX - BLACK_KEY_WIDTH_PX / 2;
              const pressed = activeNotes.has(midi);
              const inScale =
                selectedScale !== 'chromatic' && isMidiInScale(midi, scaleRoot, selectedScale);
              const hint = computerHintByMidi.get(midi);
              const colorSpec = getSevenColorForMidi(midi);

              return (
                <button
                  key={midi}
                  type="button"
                  aria-label={`Play ${midiToNoteName(midi)}`}
                  aria-pressed={pressed}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onNoteDown(midi, 0.9);
                  }}
                  onPointerUp={(e) => {
                    e.stopPropagation();
                    onNoteUp(midi);
                  }}
                  onPointerLeave={() => {
                    if (pressed) onNoteUp(midi);
                  }}
                  onPointerCancel={() => onNoteUp(midi)}
                  style={{
                    left: `${leftPx}px`,
                    width: `${BLACK_KEY_WIDTH_PX}px`,
                    backgroundColor: pressed
                      ? colorSpec.bg
                      : rainbowMode
                        ? colorSpec.blackTint
                        : '#171923',
                    borderColor: pressed ? '#ffffff' : 'rgba(0,0,0,0.75)',
                    boxShadow: pressed
                      ? `0 0 14px ${colorSpec.bg}`
                      : '0 4px 8px rgba(0,0,0,0.55)',
                  }}
                  className="absolute top-1.5 z-10 flex h-[56%] flex-col items-center justify-end rounded-b-md border pb-1.5 text-white transition-transform duration-75 hover:brightness-125 cursor-pointer"
                >
                  {inScale && !pressed && (
                    <span
                      aria-hidden="true"
                      className="mb-1 h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: rainbowMode ? '#ffffff' : '#2dd4bf' }}
                    />
                  )}
                  {hint && <span className="font-mono text-[8px] font-bold opacity-90">{hint}</span>}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--studio-muted)]">
          <p>
            Full 97-key grand MIDI range (<span className="font-mono text-[var(--studio-text)]">C0&ndash;C8</span>) &middot; Scroll horizontally or tap Jump buttons above.
          </p>
          <p>
            Computer keys play from <span className="font-mono text-[var(--studio-text)]">C{baseOctave}</span> (<span className="font-mono text-[var(--studio-text)]">A&ndash;L</span> white, <span className="font-mono text-[var(--studio-text)]">W&ndash;P</span> sharps).
          </p>
        </div>
      </div>
    </section>
  );
}
