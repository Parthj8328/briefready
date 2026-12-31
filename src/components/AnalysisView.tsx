import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  MinusCircle,
  Quote,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  type AnalyzeResponse,
  type ItemStatus,
  type VerifiedItem,
} from '../../shared/brief.js';
import { HighlightedMessage } from './HighlightedMessage.js';

interface AnalysisViewProps {
  analysis: AnalyzeResponse;
  onOpenBrief: () => void;
}

const STATUS_META: Record<
  ItemStatus,
  {
    title: string;
    badgeLabel: string;
    description: string;
    badgeClass: string;
    borderClass: string;
    icon: typeof CheckCircle2;
  }
> = {
  confirmed: {
    title: 'Confirmed',
    badgeLabel: 'Confirmed',
    description: 'Clearly stated with an exact quote verified in the message.',
    badgeClass: 'bg-olive text-cream border-olive-dark',
    borderClass: 'border-olive',
    icon: CheckCircle2,
  },
  unclear: {
    title: 'Unclear',
    badgeLabel: 'Unclear',
    description: 'Mentioned, but vague or ambiguous — needs client clarification.',
    badgeClass: 'bg-sun text-ink border-ink',
    borderClass: 'border-ink',
    icon: HelpCircle,
  },
  missing: {
    title: 'Missing',
    badgeLabel: 'Missing',
    description: 'Not stated (or quote failed verification) — do not assume scope.',
    badgeClass: 'bg-cream text-ink border-ink/50',
    borderClass: 'border-ink/40',
    icon: MinusCircle,
  },
};

export function AnalysisView({ analysis, onOpenBrief }: AnalysisViewProps) {
  const [activeQuote, setActiveQuote] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const grouped: Record<ItemStatus, VerifiedItem[]> = {
    confirmed: analysis.items.filter((item) => item.status === 'confirmed'),
    unclear: analysis.items.filter((item) => item.status === 'unclear'),
    missing: analysis.items.filter((item) => item.status === 'missing'),
  };

  const handleSelectItem = (item: VerifiedItem) => {
    if (!item.quote) return;
    if (activeCategory === item.category) {
      setActiveCategory(null);
      setActiveQuote(null);
    } else {
      setActiveCategory(item.category);
      setActiveQuote(item.quote);
    }
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl text-ink sm:text-4xl">Verified analysis</h1>
          <p className="mt-1.5 text-sm text-ink/75 sm:text-base">
            Every confirmed or unclear requirement is matched word-for-word against the original
            message.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenBrief}
          className="inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-ink bg-sun px-5 py-3 text-sm font-display uppercase tracking-wide text-ink shadow-[4px_4px_0_0_#1e1e16] transition hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[3px_3px_0_0_#1e1e16] focus:outline-none focus-visible:ring-2 focus-visible:ring-ink"
        >
          Open brief &amp; questions
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Summary strip */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border-2 border-olive bg-olive px-4 py-3 text-cream">
          <div className="text-xs font-bold uppercase tracking-wider text-cream/85">Confirmed</div>
          <div className="mt-1 font-display text-2xl tabular-nums">{analysis.summary.confirmed}</div>
        </div>
        <div className="rounded-2xl border-2 border-ink bg-sun px-4 py-3 text-ink">
          <div className="text-xs font-bold uppercase tracking-wider text-ink/80">Unclear</div>
          <div className="mt-1 font-display text-2xl tabular-nums">{analysis.summary.unclear}</div>
        </div>
        <div className="rounded-2xl border-2 border-ink/60 bg-cream-soft px-4 py-3 text-ink">
          <div className="text-xs font-bold uppercase tracking-wider text-ink/75">Missing</div>
          <div className="mt-1 font-display text-2xl tabular-nums">{analysis.summary.missing}</div>
        </div>
        <div className="rounded-2xl border-2 border-ink bg-ink px-4 py-3 text-cream">
          <div className="text-xs font-bold uppercase tracking-wider text-cream/80">
            Vague terms
          </div>
          <div className="mt-1 font-display text-2xl tabular-nums">
            {analysis.summary.vagueTermsFound}
          </div>
        </div>
      </div>

      {analysis.summary.needsReview > 0 && (
        <div
          role="status"
          className="mb-6 flex items-start gap-2.5 rounded-2xl border-2 border-red-800 bg-red-50 px-4 py-3 text-sm font-medium text-red-950"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-800" aria-hidden="true" />
          <span>
            {analysis.summary.needsReview}{' '}
            {analysis.summary.needsReview === 1 ? 'item failed' : 'items failed'} exact quote
            verification and {analysis.summary.needsReview === 1 ? 'was' : 'were'} downgraded to{' '}
            <strong>Missing</strong> and flagged <strong>Needs review</strong>.
          </span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        <div className="lg:sticky lg:top-6 lg:col-span-5">
          <HighlightedMessage
            message={analysis.message}
            vagueMatches={analysis.vagueMatches}
            activeQuote={activeQuote}
          />
          {activeQuote && (
            <button
              type="button"
              onClick={() => {
                setActiveCategory(null);
                setActiveQuote(null);
              }}
              className="mt-2.5 text-xs font-semibold text-ink/70 underline underline-offset-2 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-sun rounded"
            >
              Clear quote highlight
            </button>
          )}
        </div>

        <div className="space-y-7 lg:col-span-7">
          {(['confirmed', 'unclear', 'missing'] as const).map((status) => {
            const meta = STATUS_META[status];
            const StatusIcon = meta.icon;
            const list = grouped[status];

            return (
              <div key={status}>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b-2 border-ink/15 pb-2">
                  <div className="flex items-center gap-2">
                    <StatusIcon className="h-5 w-5 text-ink" aria-hidden="true" />
                    <h2 className="font-display text-xl text-ink">
                      {meta.title} ({list.length})
                    </h2>
                  </div>
                  <span className="text-xs text-ink/70">{meta.description}</span>
                </div>

                {list.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-ink/30 bg-cream-soft/60 px-4 py-4 text-sm text-ink/65">
                    No {status} items in this message.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {list.map((item) => {
                      const isSelected = activeCategory === item.category;
                      const isClickable = Boolean(item.quote);

                      return (
                        <li
                          key={item.category}
                          className={`rounded-2xl border-2 bg-cream-soft p-4 transition ${
                            isSelected ? 'border-olive ring-2 ring-sun' : meta.borderClass
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="text-sm font-bold uppercase tracking-wide text-ink">
                              {CATEGORY_LABELS[item.category]}
                            </h3>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`inline-flex items-center rounded-lg border px-2 py-0.5 text-xs font-bold ${meta.badgeClass}`}
                              >
                                {meta.badgeLabel}
                              </span>
                              <span className="inline-flex items-center rounded-lg border border-ink/25 bg-white px-2 py-0.5 text-xs font-semibold text-ink/80 capitalize">
                                {item.priority} priority
                              </span>
                              {item.needsReview && (
                                <span className="inline-flex items-center gap-1 rounded-lg border border-red-800 bg-red-100 px-2 py-0.5 text-xs font-bold text-red-900">
                                  <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                                  Needs review
                                </span>
                              )}
                            </div>
                          </div>

                          {item.requirement ? (
                            <p className="mt-2.5 text-sm font-medium leading-relaxed text-ink">
                              {item.requirement}
                            </p>
                          ) : (
                            <p className="mt-2.5 text-sm italic text-ink/65">
                              To be confirmed
                            </p>
                          )}

                          {item.quote && (
                            <button
                              type="button"
                              onClick={() => handleSelectItem(item)}
                              aria-pressed={isSelected}
                              className={`mt-3 flex w-full items-start gap-2 rounded-xl border px-3 py-2 text-left text-xs leading-relaxed transition focus:outline-none focus-visible:ring-2 focus-visible:ring-sun ${
                                isSelected
                                  ? 'border-olive-dark bg-olive text-cream'
                                  : 'border-ink/20 bg-white text-ink hover:border-ink'
                              }`}
                            >
                              <Quote
                                className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                                  isSelected ? 'text-sun' : 'text-olive'
                                }`}
                                aria-hidden="true"
                              />
                              <span>
                                &ldquo;{item.quote}&rdquo;
                                {isClickable && (
                                  <span
                                    className={`ml-2 font-semibold underline underline-offset-2 ${
                                      isSelected ? 'text-sun' : 'text-olive'
                                    }`}
                                  >
                                    {isSelected ? 'Highlighted' : 'Locate in message'}
                                  </span>
                                )}
                              </span>
                            </button>
                          )}

                          {item.vagueTerms.length > 0 && (
                            <p className="mt-2 text-xs font-medium text-ink/75">
                              Vague terms found:{' '}
                              <span className="font-bold text-ink">
                                {item.vagueTerms.join(', ')}
                              </span>
                            </p>
                          )}

                          {item.question && (
                            <div className="mt-3 rounded-xl border border-ink/15 bg-cream px-3 py-2 text-xs leading-relaxed text-ink">
                              <span className="font-bold">Follow-up question: </span>
                              {item.question}
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
