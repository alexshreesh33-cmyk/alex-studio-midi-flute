import { Play, Square, SlidersHorizontal, Palette } from 'lucide-react';
import { STUDIO_THEMES, type StudioThemeId } from '../data/studioData';

interface HeroStudioProps {
  theme: StudioThemeId;
  onChangeTheme: (theme: StudioThemeId) => void;
  isDemoPlaying: boolean;
  activeDemoName: string;
  onToggleDemo: () => void;
  onJumpToConsole: () => void;
  midiStatusText: string;
}

export function HeroStudio({
  theme,
  onChangeTheme,
  isDemoPlaying,
  activeDemoName,
  onToggleDemo,
  onJumpToConsole,
  midiStatusText,
}: HeroStudioProps) {
  return (
    <section
      id="top"
      className="mx-auto max-w-7xl px-4 pt-8 pb-6 sm:px-6 lg:px-8 lg:pt-10"
    >
      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        {/* Left column: Headline, Owner identity, CTAs & Theme switcher */}
        <div className="studio-surface flex flex-col justify-between rounded-2xl p-6 sm:p-8 lg:col-span-6">
          <div>
            <p className="text-xs font-medium tracking-wide text-[var(--studio-accent)]">
              Owner · Alex Shreesh &nbsp;·&nbsp; Real Indian &amp; Nepali Flute Studio
            </p>
            <h1
              className="mt-3 font-display text-3xl font-bold leading-[1.12] tracking-tight text-[var(--studio-text)] sm:text-4xl lg:text-[2.75rem]"
              style={{ textWrap: 'balance' }}
            >
              Original Indian &amp; Nepali Flutes, Live Mixing Console
            </h1>
            <p className="mt-4 max-w-[60ch] text-sm leading-relaxed text-[var(--studio-muted)] sm:text-[15px]">
              Play crystal-clear zero-noise Nepali Bansuri, Classical Indian Bansuri, Himalayan Murali,
              Krishna Venu, and Bass Bansuri across the full 7-color C0&ndash;C8 MIDI keyboard and
              sculpt every tone live inside the colorful mixing console.
            </p>
          </div>

          <div className="mt-7 space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onToggleDemo}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--studio-accent)] px-5 py-2.5 text-sm font-semibold text-[var(--studio-accent-text)] transition-transform duration-150 hover:opacity-95 active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isDemoPlaying ? (
                  <>
                    <Square className="h-4 w-4 fill-current" aria-hidden="true" />
                    <span>Stop {activeDemoName}</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    <span>Play Flute Demo</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onJumpToConsole}
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--studio-border-strong)] bg-white/5 px-4 py-2.5 text-sm font-medium text-[var(--studio-text)] transition-colors hover:bg-white/10 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                <span>Open Mix Console</span>
              </button>
            </div>

            {/* Colorful Background Theme Picker */}
            <div className="border-t border-[var(--studio-border)] pt-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-[var(--studio-muted)]">
                  <Palette className="h-3.5 w-3.5 text-[var(--studio-accent)]" aria-hidden="true" />
                  <span>Studio Color Theme</span>
                </div>
                <span className="font-mono text-xs text-[var(--studio-muted)] tabular-nums">
                  {midiStatusText}
                </span>
              </div>

              <div className="mt-2.5 grid grid-cols-2 gap-2">
                {STUDIO_THEMES.map((item) => {
                  const active = theme === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onChangeTheme(item.id)}
                      aria-pressed={active}
                      className={`inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'border-[var(--studio-accent)] bg-white/12 text-[var(--studio-text)]'
                          : 'border-[var(--studio-border)] bg-white/[0.03] text-[var(--studio-muted)] hover:bg-white/[0.08] hover:text-[var(--studio-text)]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="h-3 w-3 shrink-0 rounded-full ring-1 ring-white/30"
                        style={{ background: item.swatch }}
                      />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Right column: Studio Flute & Console photography */}
        <div className="relative min-h-[260px] overflow-hidden rounded-2xl border border-[var(--studio-border)] bg-[#14172a] lg:col-span-6 lg:min-h-0">
          <img
            src="/src/assets/images/hero_flute_studio_1797952124550.jpg"
            alt="Bamboo bansuri flute, silver concert flute, and MIDI keyboard on a dark walnut studio desk under colorful studio lighting"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center lg:absolute lg:inset-0"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent"
          />
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 sm:p-6">
            <div>
              <p className="font-display text-lg font-semibold text-white">
                Alex Shreesh Signature Console
              </p>
              <p className="mt-0.5 text-xs text-white/80">
                6 zero-noise pro flutes &nbsp;·&nbsp; C0&ndash;C8 7-color MIDI &nbsp;·&nbsp; 5-strip mixer
              </p>
            </div>
            <p className="hidden sm:block font-mono text-xs text-amber-300 tabular-nums whitespace-nowrap shrink-0">
              48 kHz · 24-bit Ref
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
