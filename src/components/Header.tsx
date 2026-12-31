import { CheckSquare, FileText, RotateCcw, SearchCheck } from 'lucide-react';

export type AppView = 'input' | 'analysis' | 'brief';

interface HeaderProps {
  activeView: AppView;
  hasAnalysis: boolean;
  onSelectView: (view: AppView) => void;
  onStartOver: () => void;
}

export function Header({ activeView, hasAnalysis, onSelectView, onStartOver }: HeaderProps) {
  const steps: Array<{ id: AppView; label: string; icon: typeof FileText; disabled: boolean }> = [
    { id: 'input', label: 'Request', icon: FileText, disabled: false },
    { id: 'analysis', label: 'Analysis', icon: SearchCheck, disabled: !hasAnalysis },
    { id: 'brief', label: 'Brief', icon: CheckSquare, disabled: !hasAnalysis },
  ];

  return (
    <header className="border-b-2 border-ink bg-ink text-cream">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onSelectView('input')}
            className="flex items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-sun focus-visible:ring-offset-2 focus-visible:ring-offset-ink rounded-lg"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sun text-ink font-display text-lg leading-none">
              B
            </span>
            <span className="font-display text-xl tracking-tight text-cream">BriefReady</span>
          </button>

          {hasAnalysis && (
            <button
              type="button"
              onClick={onStartOver}
              className="inline-flex items-center gap-1.5 rounded-xl border border-cream/30 px-3 py-1.5 text-xs font-semibold text-cream transition hover:border-sun hover:text-sun focus:outline-none focus-visible:ring-2 focus-visible:ring-sun sm:hidden"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Start over
            </button>
          )}
        </div>

        <nav aria-label="BriefReady steps" className="flex items-center gap-2">
          <div className="flex w-full rounded-xl bg-cream/10 p-1 sm:w-auto">
            {steps.map((step, idx) => {
              const Icon = step.icon;
              const isActive = activeView === step.id;
              return (
                <button
                  key={step.id}
                  type="button"
                  disabled={step.disabled}
                  onClick={() => onSelectView(step.id)}
                  aria-current={isActive ? 'step' : undefined}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-sun sm:flex-initial ${
                    isActive
                      ? 'bg-sun text-ink'
                      : step.disabled
                        ? 'cursor-not-allowed text-cream/40'
                        : 'text-cream hover:bg-cream/15'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {idx + 1}. {step.label}
                  </span>
                </button>
              );
            })}
          </div>

          {hasAnalysis && (
            <button
              type="button"
              onClick={onStartOver}
              className="hidden items-center gap-1.5 rounded-xl border border-cream/30 px-3 py-2 text-xs font-semibold text-cream transition hover:border-sun hover:text-sun focus:outline-none focus-visible:ring-2 focus-visible:ring-sun sm:inline-flex"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Start over
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}
