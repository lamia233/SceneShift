import { Sparkles, Settings, Upload, Play, Home } from 'lucide-react';
import { AppView, BackendHealth } from '../../types/scene';

interface NavbarProps {
  view: AppView;
  health: BackendHealth;
  onGoHome: () => void;
  onEnterUpload: () => void;
  onExploreDemo: () => void;
  onOpenSettings: () => void;
}

export function Navbar({
  view,
  health,
  onGoHome,
  onEnterUpload,
  onExploreDemo,
  onOpenSettings,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#090B10]/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onGoHome}
          className="group flex items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8B7CFF] rounded-lg"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B7CFF] to-[#48D9D0] shadow-glow transition-transform group-hover:scale-105">
            <Sparkles className="h-5 w-5 text-[#090B10]" />
          </div>
          <div>
            <span className="font-display text-lg font-semibold tracking-tight text-[#F5F5FA]">
              SceneShift
            </span>
            <span className="hidden sm:block text-[11px] text-[#9399A8] leading-none">
              Living Photographs
            </span>
          </div>
        </button>

        <nav className="flex items-center gap-2 sm:gap-3" aria-label="Primary navigation">
          {view !== 'landing' && (
            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-[#9399A8] transition hover:bg-white/5 hover:text-[#F5F5FA]"
            >
              <Home className="h-4 w-4" />
              <span className="hidden sm:inline">Home</span>
            </button>
          )}

          <button
            type="button"
            onClick={onExploreDemo}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-sm font-medium text-[#E8E7FF] transition hover:border-[#48D9D0]/50 hover:bg-[#48D9D0]/10"
          >
            <Play className="h-3.5 w-3.5 text-[#48D9D0]" />
            <span>Demo</span>
          </button>

          <button
            type="button"
            onClick={onEnterUpload}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#8B7CFF] px-3.5 py-1.5 text-sm font-medium text-[#090B10] transition hover:bg-[#9D90FF] shadow-glow"
          >
            <Upload className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Upload Photo</span>
            <span className="sm:hidden">Upload</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open settings and API configuration"
            className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-[#111722] px-2.5 py-1.5 text-xs text-[#9399A8] transition hover:border-white/25 hover:text-[#F5F5FA]"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                health.ai_configured
                  ? 'bg-[#48D9D0]'
                  : health.status === 'ok'
                    ? 'bg-amber-400'
                    : 'bg-rose-400'
              }`}
              title={
                health.ai_configured
                  ? `Live AI Ready (${health.provider})`
                  : health.status === 'ok'
                    ? 'Backend online — Demo mode (no API key)'
                    : 'Backend offline — Offline Demo available'
              }
            />
            <Settings className="h-4 w-4" />
          </button>
        </nav>
      </div>
    </header>
  );
}
