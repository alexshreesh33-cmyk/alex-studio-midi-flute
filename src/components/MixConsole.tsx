import { useEffect, useRef, useState } from 'react';
import { RotateCcw, Sliders } from 'lucide-react';
import { fluteEngine } from '../audio/fluteEngine';
import { MIX_PRESETS } from '../data/studioData';
import {
  formatDb,
  formatPan,
  type ConsoleChannelState,
  type MixerState,
} from '../utils/fluteMath';

interface MixConsoleProps {
  mixer: MixerState;
  activePresetId: string | null;
  onApplyPreset: (presetId: string) => void;
  onUpdateChannel: (
    channelId: ConsoleChannelState['id'],
    patch: Partial<ConsoleChannelState>,
  ) => void;
  onUpdateEq: (band: 'lowDb' | 'midDb' | 'highDb', value: number) => void;
  onUpdateMixerParam: <K extends keyof MixerState>(key: K, value: MixerState[K]) => void;
  onResetMixer: () => void;
}

export function MixConsole({
  mixer,
  activePresetId,
  onApplyPreset,
  onUpdateChannel,
  onUpdateEq,
  onUpdateMixerParam,
  onResetMixer,
}: MixConsoleProps) {
  const [meter, setMeter] = useState<{ left: number; right: number; spectrum: number[] }>({
    left: 0,
    right: 0,
    spectrum: new Array(24).fill(0),
  });
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    let lastUpdate = 0;
    const tick = (time: number) => {
      if (time - lastUpdate > 45) {
        lastUpdate = time;
        setMeter(fluteEngine.readMeterLevels());
      }
      rafRef.current = window.requestAnimationFrame(tick);
    };
    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const anySolo = mixer.channels.some((c) => c.solo);

  return (
    <section
      id="mix-console"
      className="mx-auto max-w-7xl scroll-mt-28 px-4 py-6 sm:px-6 md:scroll-mt-20 lg:px-8"
      aria-label="Pro Mixing Console"
    >
      <div className="studio-surface overflow-hidden rounded-2xl">
        {/* Console visual banner strip */}
        <div className="relative flex flex-col gap-4 border-b border-[var(--studio-border)] px-5 py-6 sm:px-7 lg:flex-row lg:items-end lg:justify-between">
          <img
            src="/src/assets/images/studio_console_art_1797952128893.jpg"
            alt="Analog-digital studio mixing console with warm glowing level meters"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover opacity-28"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#0c0d18]/92 via-[#0c0d18]/80 to-[#0c0d18]/88"
          />

          <div className="relative z-10">
            <p className="text-xs font-medium text-[var(--studio-accent)]">
              02. Console Mix &middot; Alex Shreesh Signature Chain
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-white">
              Pro Flute Mixing Console
            </h2>
            <p className="mt-1 text-sm text-white/75">
              Real-time stereo channel strips, 3-band EQ, concert hall reverb, and warm tape saturation.
            </p>
          </div>

          <div className="relative z-10 flex flex-wrap items-center gap-2">
            {MIX_PRESETS.map((preset) => {
              const active = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onApplyPreset(preset.id)}
                  aria-pressed={active}
                  title={preset.mood}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-[var(--studio-accent)] bg-[var(--studio-accent)] text-[var(--studio-accent-text)]'
                      : 'border-white/20 bg-black/40 text-white hover:bg-white/15'
                  }`}
                >
                  {preset.name}
                </button>
              );
            })}
            <button
              type="button"
              onClick={onResetMixer}
              aria-label="Reset mixing console"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-black/40 px-3 py-1.5 text-xs font-medium text-white/85 transition-colors hover:bg-white/15 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Main Console Grid: 5 Channel Strips + Master Strip */}
        <div className="p-5 sm:p-6 lg:p-7">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {mixer.channels.map((ch) => {
              const silenced = (anySolo && !ch.solo) || (ch.muted && !ch.solo);
              return (
                <div
                  key={ch.id}
                  className="flex flex-col items-center rounded-xl border border-[var(--studio-border)] bg-black/28 px-3 py-4"
                >
                  {/* Color accent bar */}
                  <span
                    aria-hidden="true"
                    className="mb-2 h-1.5 w-10 rounded-full"
                    style={{ backgroundColor: ch.color, opacity: silenced ? 0.25 : 1 }}
                  />
                  <h3 className="text-center text-sm font-semibold text-[var(--studio-text)] whitespace-nowrap">
                    {ch.label}
                  </h3>
                  <p className="text-[11px] text-[var(--studio-muted)]">{ch.subtitle}</p>

                  {/* Pan control */}
                  <div className="mt-3 w-full">
                    <div className="mb-1 flex justify-between text-[10px] text-[var(--studio-muted)]">
                      <span>Pan</span>
                      <span className="font-mono text-[var(--studio-text)] tabular-nums">
                        {formatPan(ch.pan)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-1}
                      max={1}
                      step={0.02}
                      value={ch.pan}
                      onChange={(e) =>
                        onUpdateChannel(ch.id, { pan: Number(e.target.value) })
                      }
                      aria-label={`${ch.label} pan`}
                      className="studio-slider w-full"
                    />
                  </div>

                  {/* Vertical Fader */}
                  <div className="mt-3 flex items-center justify-center gap-2">
                    <div className="flex h-40 flex-col justify-between py-1 font-mono text-[9px] text-[var(--studio-muted)] tabular-nums select-none">
                      <span>+6</span>
                      <span>0</span>
                      <span>-12</span>
                      <span>-24</span>
                      <span>-∞</span>
                    </div>
                    <div className="fader-vertical-wrap">
                      <input
                        type="range"
                        min={-48}
                        max={6}
                        step={0.5}
                        value={ch.gainDb}
                        onChange={(e) =>
                          onUpdateChannel(ch.id, { gainDb: Number(e.target.value) })
                        }
                        aria-label={`${ch.label} volume fader`}
                        className="studio-fader-vertical"
                      />
                    </div>
                  </div>

                  <p className="mt-1 font-mono text-xs font-medium text-[var(--studio-text)] tabular-nums">
                    {formatDb(ch.gainDb)}
                  </p>

                  {/* Mute / Solo buttons */}
                  <div className="mt-3 flex w-full gap-1.5">
                    <button
                      type="button"
                      onClick={() => onUpdateChannel(ch.id, { muted: !ch.muted })}
                      aria-pressed={ch.muted}
                      aria-label={`Mute ${ch.label}`}
                      className={`flex-1 rounded-md border py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        ch.muted
                          ? 'border-rose-400 bg-rose-500/85 text-white'
                          : 'border-[var(--studio-border)] bg-white/5 text-[var(--studio-muted)] hover:bg-white/10 hover:text-[var(--studio-text)]'
                      }`}
                    >
                      M
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateChannel(ch.id, { solo: !ch.solo })}
                      aria-pressed={ch.solo}
                      aria-label={`Solo ${ch.label}`}
                      className={`flex-1 rounded-md border py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        ch.solo
                          ? 'border-amber-400 bg-amber-500 text-slate-950'
                          : 'border-[var(--studio-border)] bg-white/5 text-[var(--studio-muted)] hover:bg-white/10 hover:text-[var(--studio-text)]'
                      }`}
                    >
                      S
                    </button>
                  </div>
                </div>
              );
            })}

            {/* Master Stereo Bus Strip */}
            <div className="flex flex-col items-center rounded-xl border border-[var(--studio-accent)]/45 bg-black/40 px-3 py-4">
              <span
                aria-hidden="true"
                className="mb-2 h-1.5 w-10 rounded-full bg-[var(--studio-accent)]"
              />
              <h3 className="text-center text-sm font-semibold text-[var(--studio-text)] whitespace-nowrap">
                Master Out
              </h3>
              <p className="text-[11px] text-[var(--studio-muted)]">Stereo Limiter</p>

              {/* Stereo L/R Live VU Meters */}
              <div className="mt-3 flex h-44 w-full items-end justify-center gap-3">
                <div className="flex h-full flex-col items-center gap-1">
                  <div className="relative flex h-full w-4 items-end overflow-hidden rounded-sm border border-white/15 bg-black/70">
                    <div
                      data-testid="vu-meter-left"
                      className="w-full transition-transform duration-75 origin-bottom"
                      style={{
                        height: '100%',
                        transform: `scaleY(${Math.max(0.02, meter.left)})`,
                        background:
                          'linear-gradient(0deg, #10b981 0%, #2dd4bf 52%, #f59e0b 80%, #f43f5e 100%)',
                      }}
                    />
                  </div>
                  <span className="font-mono text-[10px] text-[var(--studio-muted)]">L</span>
                </div>

                <div className="flex h-full flex-col items-center gap-1">
                  <div className="relative flex h-full w-4 items-end overflow-hidden rounded-sm border border-white/15 bg-black/70">
                    <div
                      data-testid="vu-meter-right"
                      className="w-full transition-transform duration-75 origin-bottom"
                      style={{
                        height: '100%',
                        transform: `scaleY(${Math.max(0.02, meter.right)})`,
                        background:
                          'linear-gradient(0deg, #10b981 0%, #2dd4bf 52%, #f59e0b 80%, #f43f5e 100%)',
                      }}
                    />
                  </div>
                  <span className="font-mono text-[10px] text-[var(--studio-muted)]">R</span>
                </div>

                <div className="fader-vertical-wrap">
                  <input
                    type="range"
                    min={-48}
                    max={6}
                    step={0.5}
                    value={mixer.masterDb}
                    onChange={(e) => onUpdateMixerParam('masterDb', Number(e.target.value))}
                    aria-label="Master output volume fader"
                    className="studio-fader-vertical"
                  />
                </div>
              </div>

              <p
                data-testid="master-db-readout"
                className="mt-1 font-mono text-xs font-semibold text-[var(--studio-accent)] tabular-nums"
              >
                {formatDb(mixer.masterDb)}
              </p>

              <p className="mt-3 text-center text-[11px] text-[var(--studio-muted)]">
                Ceiling -1.0 dBTP
              </p>
            </div>
          </div>

          {/* Bottom Rack: 3-Band EQ + FX Sculpting + Live Spectrum Bars */}
          <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* 3-Band Console EQ */}
            <div className="rounded-xl border border-[var(--studio-border)] bg-black/25 p-4 lg:col-span-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--studio-text)]">
                <Sliders className="h-3.5 w-3.5 text-[var(--studio-accent)]" aria-hidden="true" />
                <span>3-Band Console EQ</span>
              </div>
              <div className="mt-3 space-y-3">
                <label className="block text-xs text-[var(--studio-muted)]">
                  <div className="mb-1 flex justify-between">
                    <span>Low Warmth (140 Hz)</span>
                    <span className="font-mono text-[var(--studio-text)] tabular-nums">
                      {mixer.eq.lowDb > 0 ? `+${mixer.eq.lowDb.toFixed(1)}` : mixer.eq.lowDb.toFixed(1)} dB
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-12}
                    max={12}
                    step={0.5}
                    value={mixer.eq.lowDb}
                    onChange={(e) => onUpdateEq('lowDb', Number(e.target.value))}
                    className="studio-slider w-full"
                  />
                </label>

                <label className="block text-xs text-[var(--studio-muted)]">
                  <div className="mb-1 flex justify-between">
                    <span>Sweet Presence (1.35 kHz)</span>
                    <span className="font-mono text-[var(--studio-text)] tabular-nums">
                      {mixer.eq.midDb > 0 ? `+${mixer.eq.midDb.toFixed(1)}` : mixer.eq.midDb.toFixed(1)} dB
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-12}
                    max={12}
                    step={0.5}
                    value={mixer.eq.midDb}
                    onChange={(e) => onUpdateEq('midDb', Number(e.target.value))}
                    className="studio-slider w-full"
                  />
                </label>

                <label className="block text-xs text-[var(--studio-muted)]">
                  <div className="mb-1 flex justify-between">
                    <span>Silk Breath Air (6.5 kHz)</span>
                    <span className="font-mono text-[var(--studio-text)] tabular-nums">
                      {mixer.eq.highDb > 0 ? `+${mixer.eq.highDb.toFixed(1)}` : mixer.eq.highDb.toFixed(1)} dB
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-12}
                    max={12}
                    step={0.5}
                    value={mixer.eq.highDb}
                    onChange={(e) => onUpdateEq('highDb', Number(e.target.value))}
                    className="studio-slider w-full"
                  />
                </label>
              </div>
            </div>

            {/* FX Send Parameters */}
            <div className="rounded-xl border border-[var(--studio-border)] bg-black/25 p-4 lg:col-span-4">
              <p className="text-xs font-semibold text-[var(--studio-text)]">
                Space &amp; Tone Processors
              </p>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
                <label className="block text-xs text-[var(--studio-muted)]">
                  <div className="mb-1 flex justify-between">
                    <span>Hall Reverb Decay</span>
                    <span className="font-mono text-[var(--studio-text)] tabular-nums">
                      {mixer.reverbDecay.toFixed(1)} s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.6}
                    max={4.5}
                    step={0.1}
                    value={mixer.reverbDecay}
                    onChange={(e) => onUpdateMixerParam('reverbDecay', Number(e.target.value))}
                    className="studio-slider w-full"
                  />
                </label>

                <label className="block text-xs text-[var(--studio-muted)]">
                  <div className="mb-1 flex justify-between">
                    <span>Echo Time &amp; Feedback</span>
                    <span className="font-mono text-[var(--studio-text)] tabular-nums">
                      {Math.round(mixer.delayTime * 1000)} ms
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.14}
                    max={0.72}
                    step={0.02}
                    value={mixer.delayTime}
                    onChange={(e) => onUpdateMixerParam('delayTime', Number(e.target.value))}
                    className="studio-slider w-full"
                  />
                </label>

                <label className="block text-xs text-[var(--studio-muted)]">
                  <div className="mb-1 flex justify-between">
                    <span>Analog Tube Warmth</span>
                    <span className="font-mono text-[var(--studio-text)] tabular-nums">
                      {Math.round(mixer.warmthDrive * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={mixer.warmthDrive}
                    onChange={(e) => onUpdateMixerParam('warmthDrive', Number(e.target.value))}
                    className="studio-slider w-full"
                  />
                </label>
              </div>
            </div>

            {/* Real-time Spectrum Analyzer */}
            <div className="flex flex-col justify-between rounded-xl border border-[var(--studio-border)] bg-black/30 p-4 lg:col-span-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[var(--studio-text)]">Harmonic Spectrum</span>
                <span className="font-mono text-[11px] text-[var(--studio-muted)] tabular-nums">
                  100 Hz – 12 kHz
                </span>
              </div>
              <div
                aria-hidden="true"
                className="mt-3 flex h-24 items-end gap-1"
              >
                {meter.spectrum.map((val, i) => (
                  <div
                    key={i}
                    className="flex-1 rounded-t-sm transition-transform duration-75 origin-bottom"
                    style={{
                      height: '100%',
                      transform: `scaleY(${Math.max(0.05, val)})`,
                      background:
                        'linear-gradient(180deg, var(--studio-accent) 0%, var(--studio-secondary) 70%, rgba(99,102,241,0.7) 100%)',
                    }}
                  />
                ))}
              </div>
              <p className="mt-2 text-xs text-[var(--studio-muted)]">
                Play any key or demo melody to shape live overtones and hall decay.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
