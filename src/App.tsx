/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { fluteEngine } from './audio/fluteEngine';
import { FluteKeyboard } from './components/FluteKeyboard';
import { HeroStudio } from './components/HeroStudio';
import { MixConsole } from './components/MixConsole';
import { TopBar, type NavSection } from './components/TopBar';
import {
  COMPUTER_KEY_BINDINGS,
  DEFAULT_MIXER_STATE,
  DEMO_MELODIES,
  MIX_PRESETS,
  type DemoMelody,
  type StudioThemeId,
} from './data/studioData';
import {
  normalizeMixerState,
  pitchBend14BitToSemitones,
  type ConsoleChannelState,
  type FluteVoiceId,
  type MixerState,
  type ScaleId,
} from './utils/fluteMath';

const STORAGE_KEY = 'alex_shreesh_flute_studio_v2';

interface PersistedStudioState {
  theme: StudioThemeId;
  selectedVoice: FluteVoiceId;
  activePresetId: string | null;
  mixer: MixerState;
}

function loadPersistedState(): PersistedStudioState {
  const fallback: PersistedStudioState = {
    theme: 'aurora',
    selectedVoice: 'bansuri',
    activePresetId: 'himalayan_ballad',
    mixer: DEFAULT_MIXER_STATE,
  };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedStudioState>;
    const validThemes: StudioThemeId[] = ['aurora', 'sunset', 'emerald', 'sapphire'];
    const theme = validThemes.includes(parsed.theme as StudioThemeId)
      ? (parsed.theme as StudioThemeId)
      : fallback.theme;
    return {
      theme,
      selectedVoice: parsed.selectedVoice ?? fallback.selectedVoice,
      activePresetId: parsed.activePresetId ?? fallback.activePresetId,
      mixer: normalizeMixerState(parsed.mixer, DEFAULT_MIXER_STATE),
    };
  } catch {
    return fallback;
  }
}

export default function App() {
  const initial = loadPersistedState();

  const [activeSection, setActiveSection] = useState<NavSection>('play');
  const [theme, setTheme] = useState<StudioThemeId>(initial.theme);
  const [selectedVoice, setSelectedVoice] = useState<FluteVoiceId>(initial.selectedVoice);
  const [baseOctave, setBaseOctave] = useState<number>(4);
  const [selectedScale, setSelectedScale] = useState<ScaleId>('raag_bhupali');
  const [scaleRoot, setScaleRoot] = useState<number>(2); // D root matches classic bansuri demo
  const [mixer, setMixer] = useState<MixerState>(initial.mixer);
  const [activePresetId, setActivePresetId] = useState<string | null>(initial.activePresetId);

  const [activeNotes, setActiveNotes] = useState<Set<number>>(new Set());
  const [lastNoteMidi, setLastNoteMidi] = useState<number | null>(null);
  const [pitchBend, setPitchBend] = useState<number>(0);

  const [isDemoPlaying, setIsDemoPlaying] = useState<boolean>(false);
  const [activeDemoId, setActiveDemoId] = useState<string>(DEMO_MELODIES[0].id);

  const [midiConnectedName, setMidiConnectedName] = useState<string | null>(null);
  const [midiMessage, setMidiMessage] = useState<string>('USB MIDI ready · Click Connect MIDI');

  const mixerRef = useRef<MixerState>(mixer);
  const baseOctaveRef = useRef<number>(baseOctave);
  mixerRef.current = mixer;
  baseOctaveRef.current = baseOctave;

  // Apply theme attribute to document root
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Persist user studio state
  useEffect(() => {
    try {
      const payload: PersistedStudioState = {
        theme,
        selectedVoice,
        activePresetId,
        mixer,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota issues
    }
  }, [theme, selectedVoice, activePresetId, mixer]);

  // Sync voice and mixer parameters with audio engine
  useEffect(() => {
    fluteEngine.setVoice(selectedVoice);
  }, [selectedVoice]);

  useEffect(() => {
    fluteEngine.applyMixerState(mixer);
  }, [mixer]);

  const handleNoteDown = useCallback((midi: number, velocity = 0.86) => {
    fluteEngine.noteOn(midi, velocity, mixerRef.current);
    setActiveNotes((prev) => {
      const next = new Set(prev);
      next.add(midi);
      return next;
    });
    setLastNoteMidi(midi);
  }, []);

  const handleNoteUp = useCallback((midi: number) => {
    fluteEngine.noteOff(midi);
    setActiveNotes((prev) => {
      const next = new Set(prev);
      next.delete(midi);
      return next;
    });
  }, []);

  const handlePitchBendChange = useCallback((semitones: number) => {
    setPitchBend(semitones);
    fluteEngine.setPitchBend(semitones);
  }, []);

  // Computer keyboard bindings
  useEffect(() => {
    const keyMap = new Map(COMPUTER_KEY_BINDINGS.map((b) => [b.code, b.offset]));
    const pressedKeys = new Set<string>();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const offset = keyMap.get(e.code);
      if (offset === undefined) return;
      e.preventDefault();
      pressedKeys.add(e.code);
      const midi = Math.min(108, Math.max(12, (baseOctaveRef.current + 1) * 12 + offset));
      handleNoteDown(midi, 0.85);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const offset = keyMap.get(e.code);
      if (offset === undefined) return;
      if (pressedKeys.has(e.code)) {
        pressedKeys.delete(e.code);
        const midi = Math.min(108, Math.max(12, (baseOctaveRef.current + 1) * 12 + offset));
        handleNoteUp(midi);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [handleNoteDown, handleNoteUp]);

  // Real Web MIDI API hardware keyboard integration
  const handleConnectMidi = useCallback(async () => {
    if (typeof navigator.requestMIDIAccess !== 'function') {
      setMidiMessage('Browser lacks Web MIDI — use keyboard or Chrome');
      return;
    }

    try {
      const access = await navigator.requestMIDIAccess();
      const bindInputs = () => {
        const inputs = Array.from(access.inputs.values());
        if (inputs.length === 0) {
          setMidiConnectedName(null);
          setMidiMessage('No USB MIDI keyboard found — plug in & retry');
          return;
        }
        const primaryName = inputs[0].name || 'USB MIDI Keyboard';
        setMidiConnectedName(primaryName);
        setMidiMessage(`Live MIDI: ${primaryName}`);

        inputs.forEach((input) => {
          input.onmidimessage = (event: MIDIMessageEvent) => {
            if (!event.data) return;
            const [status, data1 = 0, data2 = 0] = event.data;
            const command = status & 0xf0;
            if (command === 0x90 && data2 > 0) {
              handleNoteDown(data1, Math.max(0.18, data2 / 127));
            } else if (command === 0x80 || (command === 0x90 && data2 === 0)) {
              handleNoteUp(data1);
            } else if (command === 0xe0) {
              const bend = pitchBend14BitToSemitones(data1, data2, 2);
              handlePitchBendChange(bend);
            } else if (command === 0xb0) {
              if (data1 === 1) {
                setMixer((prev) => ({ ...prev, vibratoDepth: data2 / 127 }));
              } else if (data1 === 11 || data1 === 7) {
                setMixer((prev) => ({ ...prev, expression: Math.max(0.12, data2 / 127) }));
              } else if (data1 === 64) {
                fluteEngine.setSustain(data2 >= 64);
              }
            }
          };
        });
      };

      bindInputs();
      access.onstatechange = bindInputs;
    } catch {
      setMidiMessage('MIDI access denied — enable in browser settings');
    }
  }, [handleNoteDown, handleNoteUp, handlePitchBendChange]);

  const handlePlayDemo = useCallback((melody: DemoMelody) => {
    setSelectedVoice(melody.voiceId);
    setActiveDemoId(melody.id);
    setIsDemoPlaying(true);
    fluteEngine.playDemo(
      melody.events,
      melody.voiceId,
      mixerRef.current,
      (midi) => {
        setLastNoteMidi(midi);
        setActiveNotes(midi !== null ? new Set([midi]) : new Set());
      },
      () => {
        setIsDemoPlaying(false);
        setActiveNotes(new Set());
      },
    );
  }, []);

  const handleStopDemo = useCallback(() => {
    fluteEngine.stopDemo();
    setIsDemoPlaying(false);
    setActiveNotes(new Set());
  }, []);

  const handleToggleHeroDemo = useCallback(() => {
    if (isDemoPlaying) {
      handleStopDemo();
    } else {
      const target = DEMO_MELODIES.find((m) => m.id === activeDemoId) ?? DEMO_MELODIES[0];
      handlePlayDemo(target);
    }
  }, [isDemoPlaying, activeDemoId, handlePlayDemo, handleStopDemo]);

  const handleNavigate = useCallback((section: NavSection) => {
    setActiveSection(section);
    const idMap: Record<NavSection, string> = {
      play: 'play-studio',
      console: 'mix-console',
    };
    const el = document.getElementById(idMap[section]);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleApplyPreset = useCallback((presetId: string) => {
    const preset = MIX_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setActivePresetId(preset.id);
    setMixer({
      ...preset.state,
      channels: preset.state.channels.map((ch) => ({ ...ch })),
      eq: { ...preset.state.eq },
    });
  }, []);

  const handleUpdateChannel = useCallback(
    (channelId: ConsoleChannelState['id'], patch: Partial<ConsoleChannelState>) => {
      setActivePresetId(null);
      setMixer((prev) => ({
        ...prev,
        channels: prev.channels.map((ch) =>
          ch.id === channelId ? { ...ch, ...patch } : ch,
        ),
      }));
    },
    [],
  );

  const handleUpdateEq = useCallback((band: 'lowDb' | 'midDb' | 'highDb', value: number) => {
    setActivePresetId(null);
    setMixer((prev) => ({
      ...prev,
      eq: { ...prev.eq, [band]: value },
    }));
  }, []);

  const handleUpdateMixerParam = useCallback(
    <K extends keyof MixerState>(key: K, value: MixerState[K]) => {
      setActivePresetId(null);
      setMixer((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const handleResetMixer = useCallback(() => {
    setActivePresetId('himalayan_ballad');
    setMixer({
      ...DEFAULT_MIXER_STATE,
      channels: DEFAULT_MIXER_STATE.channels.map((ch) => ({ ...ch })),
      eq: { ...DEFAULT_MIXER_STATE.eq },
    });
  }, []);

  const activeDemo = DEMO_MELODIES.find((m) => m.id === activeDemoId) ?? DEMO_MELODIES[0];

  return (
    <div className="studio-backdrop min-h-screen text-[var(--studio-text)]">
      {/* Decorative colorful layered background art */}
      <div className="studio-bg-art" aria-hidden="true">
        <div className="studio-bg-grid" />
        <div
          className="absolute -left-24 top-20 h-[420px] w-[420px] rounded-full blur-3xl opacity-35"
          style={{ background: 'radial-gradient(circle, var(--studio-accent) 0%, transparent 70%)' }}
        />
        <div
          className="absolute -right-20 top-[28%] h-[460px] w-[460px] rounded-full blur-3xl opacity-30"
          style={{ background: 'radial-gradient(circle, var(--studio-secondary) 0%, transparent 70%)' }}
        />
        <div
          className="absolute bottom-[-80px] left-[28%] h-[380px] w-[560px] rounded-full blur-3xl opacity-25"
          style={{ background: 'radial-gradient(circle, rgba(167, 139, 250, 0.85) 0%, transparent 70%)' }}
        />
        <svg
          className="absolute inset-0 h-full w-full opacity-25"
          viewBox="0 0 1440 900"
          fill="none"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="waveGrad1" x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.0" />
              <stop offset="28%" stopColor="#f59e0b" stopOpacity="0.7" />
              <stop offset="56%" stopColor="#14b8a6" stopOpacity="0.7" />
              <stop offset="82%" stopColor="#a78bfa" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#fb7185" stopOpacity="0.0" />
            </linearGradient>
            <linearGradient id="waveGrad2" x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.0" />
              <stop offset="35%" stopColor="#38bdf8" stopOpacity="0.55" />
              <stop offset="68%" stopColor="#fb7185" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.0" />
            </linearGradient>
          </defs>
          <path
            d="M0 190 C 240 120, 480 280, 760 190 C 1040 100, 1260 240, 1440 165"
            stroke="url(#waveGrad1)"
            strokeWidth="1.8"
          />
          <path
            d="M0 440 C 280 520, 560 350, 860 445 C 1140 535, 1300 390, 1440 430"
            stroke="url(#waveGrad2)"
            strokeWidth="1.4"
          />
          <path
            d="M0 710 C 300 640, 620 790, 940 695 C 1180 625, 1340 740, 1440 690"
            stroke="url(#waveGrad1)"
            strokeWidth="1.5"
          />
        </svg>
      </div>

      <div className="relative z-10">
        <TopBar
          activeSection={activeSection}
          onNavigate={handleNavigate}
          midiConnectedName={midiConnectedName}
          onConnectMidi={handleConnectMidi}
        />

        <main>
          <HeroStudio
            theme={theme}
            onChangeTheme={setTheme}
            isDemoPlaying={isDemoPlaying}
            activeDemoName={activeDemo.name}
            onToggleDemo={handleToggleHeroDemo}
            onJumpToConsole={() => handleNavigate('console')}
            midiStatusText={midiMessage}
          />

          <FluteKeyboard
            selectedVoice={selectedVoice}
            onSelectVoice={setSelectedVoice}
            baseOctave={baseOctave}
            onChangeOctave={setBaseOctave}
            selectedScale={selectedScale}
            onSelectScale={setSelectedScale}
            scaleRoot={scaleRoot}
            onSelectRoot={setScaleRoot}
            activeNotes={activeNotes}
            lastNoteMidi={lastNoteMidi}
            pitchBend={pitchBend}
            onPitchBendChange={handlePitchBendChange}
            vibratoDepth={mixer.vibratoDepth}
            onVibratoChange={(v) => handleUpdateMixerParam('vibratoDepth', v)}
            expression={mixer.expression}
            onExpressionChange={(v) => handleUpdateMixerParam('expression', v)}
            legatoGlide={mixer.legatoGlide}
            onToggleLegato={() => handleUpdateMixerParam('legatoGlide', !mixer.legatoGlide)}
            onNoteDown={handleNoteDown}
            onNoteUp={handleNoteUp}
            isDemoPlaying={isDemoPlaying}
            activeDemoId={activeDemoId}
            onPlayDemo={handlePlayDemo}
            onStopDemo={handleStopDemo}
          />

          <MixConsole
            mixer={mixer}
            activePresetId={activePresetId}
            onApplyPreset={handleApplyPreset}
            onUpdateChannel={handleUpdateChannel}
            onUpdateEq={handleUpdateEq}
            onUpdateMixerParam={handleUpdateMixerParam}
            onResetMixer={handleResetMixer}
          />
        </main>

        <footer className="border-t border-[var(--studio-border)] bg-black/25 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-2 px-4 py-6 text-xs text-[var(--studio-muted)] sm:flex-row sm:items-center sm:px-6 lg:px-8">
            <p className="font-medium text-[var(--studio-text)]">
              Alex Shreesh Flute Studio &middot; Owned &amp; Curated by Alex Shreesh
            </p>
            <p>
              Zero-Noise Indian &amp; Nepali Flutes &middot; Full C0–C8 7-Color MIDI &middot; Colorful Studio Console
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
