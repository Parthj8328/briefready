export function Header() {
  return (
    <header className="border-b-2 border-ink bg-ink text-cream">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-yellow text-ink"
            aria-hidden="true"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M9 11l3 3L22 4" />
              <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
            </svg>
          </div>
          <div>
            <p className="font-display text-lg leading-tight tracking-tight sm:text-xl">
              BriefReady
            </p>
            <p className="text-xs text-cream/80 sm:text-sm">
              Vague request to checkable brief
            </p>
          </div>
        </div>

        <span className="shrink-0 rounded-full border border-cream/30 bg-olive/30 px-3 py-1 text-xs font-semibold text-cream">
          Nothing stored
        </span>
      </div>
    </header>
  );
}
