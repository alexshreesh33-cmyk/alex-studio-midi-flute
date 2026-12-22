import { Piano } from 'lucide-react';

export type NavSection = 'play' | 'console';

interface TopBarProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  midiConnectedName: string | null;
  onConnectMidi: () => void;
}

const NAV_ITEMS: { id: NavSection; label: string }[] = [
  { id: 'play', label: 'Play Flute' },
  { id: 'console', label: 'Mix Console' },
];

export function TopBar({ activeSection, onNavigate, midiConnectedName, onConnectMidi }: TopBarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--studio-border)] bg-[var(--studio-bg)]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line brand wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('play');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="font-display text-lg font-bold tracking-tight text-[var(--studio-text)] whitespace-nowrap shrink-0"
        >
          Alex Shreesh Studio
        </a>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'text-[var(--studio-text)]'
                    : 'text-[var(--studio-muted)] hover:text-[var(--studio-text)]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[15px] h-0.5 bg-[var(--studio-accent)]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onConnectMidi}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--studio-accent)] px-4 py-2 text-xs font-semibold text-[var(--studio-accent-text)] transition-transform duration-150 hover:opacity-95 active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Piano className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{midiConnectedName ? 'MIDI Connected' : 'Connect MIDI'}</span>
          </button>
        </div>
      </div>

      {/* Compact mobile nav bar */}
      <nav
        aria-label="Mobile navigation"
        className="flex md:hidden items-center gap-1 overflow-x-auto border-t border-[var(--studio-border)] px-3 py-1.5"
      >
        {NAV_ITEMS.map((item) => {
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-white/15 text-[var(--studio-text)]'
                  : 'text-[var(--studio-muted)] hover:text-[var(--studio-text)]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
