import { useEffect, useMemo, useRef, useState } from "react";
import { buildHighlightedSegments, findQuoteRange } from "../lib/highlight";

const CATEGORY_LABELS = {
  "project type": "Project type",
  "business/audience": "Business / audience",
  pages: "Pages",
  features: "Features",
  "design style": "Design style",
  "content and images": "Content and images",
  deadline: "Deadline",
  budget: "Budget",
  "online payment": "Online payment",
  responsibilities: "Responsibilities",
  "acceptance criteria": "Acceptance criteria",
};

const STATUS_META = {
  confirmed: {
    label: "Confirmed",
    heading: "Confirmed",
    description: "Clearly stated and verified word-for-word from the message.",
    badgeClass: "bg-olive text-cream border-ink",
    cardAccent: "border-l-olive",
    countClass: "bg-olive-light text-ink border-ink",
  },
  unclear: {
    label: "Unclear",
    heading: "Unclear",
    description: "Mentioned in the message, but vague or incomplete.",
    badgeClass: "bg-yellow text-ink border-ink",
    cardAccent: "border-l-yellow",
    countClass: "bg-yellow/30 text-ink border-ink",
  },
  missing: {
    label: "Missing",
    heading: "Missing",
    description: "Not mentioned in the message (or quote failed verification).",
    badgeClass: "bg-danger text-cream border-ink",
    cardAccent: "border-l-danger",
    countClass: "bg-danger-bg text-ink border-ink",
  },
};

const PRIORITY_META = {
  high: { label: "High priority", className: "bg-ink text-cream" },
  medium: { label: "Medium priority", className: "bg-cream text-ink border border-ink/40" },
  low: { label: "Low priority", className: "bg-olive-light text-ink border border-olive/40" },
};

function formatCategory(category) {
  return CATEGORY_LABELS[category] || category;
}

function ScopingItemCard({ item, isSelected, onToggleQuote, originalMessage }) {
  const statusInfo = STATUS_META[item.status] || STATUS_META.missing;
  const priorityInfo = PRIORITY_META[item.priority] || PRIORITY_META.medium;
  const hasQuote = Boolean(item.quote && item.status !== "missing");
  const quoteMatches = useMemo(
    () => (hasQuote ? Boolean(findQuoteRange(originalMessage, item.quote)) : false),
    [hasQuote, originalMessage, item.quote]
  );

  return (
    <article
      className={`rounded-2xl border-2 border-l-[6px] bg-white p-4 transition ${
        statusInfo.cardAccent
      } ${
        isSelected
          ? "border-ink shadow-[4px_4px_0px_#fdbe02]"
          : "border-ink/80"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-base text-ink">
          {formatCategory(item.category)}
        </h3>
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${statusInfo.badgeClass}`}
          >
            {statusInfo.label}
          </span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${priorityInfo.className}`}
          >
            {priorityInfo.label}
          </span>
          {item.needs_review && (
            <span className="rounded-full border-2 border-danger bg-danger-bg px-2.5 py-0.5 text-xs font-bold text-danger">
              Needs review
            </span>
          )}
        </div>
      </div>

      {item.needs_review && (
        <p className="mt-2 rounded-xl border border-danger/40 bg-danger-bg px-3 py-2 text-xs font-medium text-danger">
          The AI quote could not be matched verbatim in your message, so this
          item was reset to missing.
        </p>
      )}

      {item.requirement && item.status !== "missing" && (
        <p className="mt-2.5 text-sm font-semibold text-ink break-words">
          {item.requirement}
        </p>
      )}

      {hasQuote && (
        <div className="mt-2.5 flex flex-col gap-2 rounded-xl border border-ink/20 bg-cream/70 p-3 sm:flex-row sm:items-start sm:justify-between">
          <blockquote className="min-w-0 text-sm italic text-ink/85 break-words">
            &ldquo;{item.quote}&rdquo;
          </blockquote>
          {quoteMatches && (
            <button
              type="button"
              onClick={() => onToggleQuote(item.category)}
              aria-pressed={isSelected}
              className={`min-h-[36px] shrink-0 self-start cursor-pointer rounded-lg border border-ink px-3 py-1.5 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink sm:self-auto ${
                isSelected
                  ? "bg-yellow text-ink"
                  : "bg-white text-ink hover:bg-yellow/40"
              }`}
            >
              {isSelected ? "Highlighted" : "Trace quote"}
            </button>
          )}
        </div>
      )}

      {item.question && item.status !== "confirmed" && (
        <p className="mt-2.5 text-sm text-ink/80 break-words">
          <span className="font-bold text-ink">Follow-up question: </span>
          {item.question}
        </p>
      )}
    </article>
  );
}

export function AnalysisView({
  originalMessage,
  analysis,
  onBack,
  onOpenBrief,
  headingRef,
}) {
  const [selectedCategory, setSelectedCategory] = useState(null);
  const messageCardRef = useRef(null);

  useEffect(() => {
    function handleEscape(event) {
      if (event.key === "Escape") {
        setSelectedCategory(null);
      }
    }
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, []);

  const items = analysis?.items || [];
  const vagueTerms = analysis?.vague_terms_found || [];

  const grouped = useMemo(() => {
    const groups = { confirmed: [], unclear: [], missing: [] };
    for (const item of items) {
      if (groups[item.status]) groups[item.status].push(item);
      else groups.missing.push(item);
    }
    return groups;
  }, [items]);

  const selectedItem = useMemo(
    () => items.find((item) => item.category === selectedCategory) || null,
    [items, selectedCategory]
  );

  const segments = useMemo(
    () =>
      buildHighlightedSegments(
        originalMessage,
        selectedItem?.quote || null,
        vagueTerms
      ),
    [originalMessage, selectedItem, vagueTerms]
  );

  function handleToggleQuote(category) {
    setSelectedCategory((prev) => {
      const next = prev === category ? null : category;
      // On narrow mobile screens, bring the original message card into view so the highlight is visible.
      if (next && window.innerWidth < 1024 && messageCardRef.current) {
        messageCardRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      return next;
    });
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 inline-block rounded-full bg-olive px-3 py-1 text-xs font-semibold uppercase tracking-wide text-cream">
            Step 2 of 3 &middot; Verified analysis
          </p>
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="text-2xl leading-tight tracking-tight text-ink focus:outline-none sm:text-4xl"
          >
            Every claim traced to the message.
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-ink/80 sm:text-base">
            Select <span className="font-semibold">Trace quote</span> on any
            confirmed or unclear item to highlight its exact words in the
            original client message. Press <kbd className="rounded border border-ink/40 bg-white px-1 py-0.5 text-xs font-semibold">Esc</kbd> to clear.
          </p>
        </div>

        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] w-full shrink-0 cursor-pointer rounded-xl border-2 border-ink bg-cream-light px-4 py-2.5 text-sm font-bold text-ink transition hover:bg-olive-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink sm:w-auto"
          >
            Back to message
          </button>
          <button
            type="button"
            onClick={onOpenBrief}
            className="min-h-[44px] w-full shrink-0 cursor-pointer rounded-xl border-2 border-ink bg-yellow px-4 py-2.5 text-sm font-bold text-ink shadow-[3px_3px_0px_#1e1e16] transition hover:bg-yellow-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink sm:w-auto"
          >
            View brief &amp; questions
          </button>
        </div>
      </div>

      <dl className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className={`rounded-2xl border-2 p-4 ${STATUS_META.confirmed.countClass}`}>
          <dt className="text-xs font-bold uppercase tracking-wide text-olive">
            Confirmed
          </dt>
          <dd className="mt-1 font-display text-3xl text-ink">
            {grouped.confirmed.length}
          </dd>
        </div>
        <div className={`rounded-2xl border-2 p-4 ${STATUS_META.unclear.countClass}`}>
          <dt className="text-xs font-bold uppercase tracking-wide text-ink">
            Unclear
          </dt>
          <dd className="mt-1 font-display text-3xl text-ink">
            {grouped.unclear.length}
          </dd>
        </div>
        <div className={`rounded-2xl border-2 p-4 ${STATUS_META.missing.countClass}`}>
          <dt className="text-xs font-bold uppercase tracking-wide text-danger">
            Missing
          </dt>
          <dd className="mt-1 font-display text-3xl text-ink">
            {grouped.missing.length}
          </dd>
        </div>
        <div className="rounded-2xl border-2 border-ink bg-cream-light p-4">
          <dt className="text-xs font-bold uppercase tracking-wide text-ink/70">
            Vague words
          </dt>
          <dd className="mt-1 font-display text-3xl text-ink">
            {vagueTerms.length}
          </dd>
        </div>
      </dl>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <aside
          ref={messageCardRef}
          className="scroll-mt-4 lg:col-span-5 lg:sticky lg:top-6 lg:self-start"
        >
          <div className="rounded-3xl border-2 border-ink bg-cream-light p-4 shadow-[4px_4px_0px_#1e1e16] sm:p-5 sm:shadow-[6px_6px_0px_#1e1e16]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg text-ink">Original message</h2>
              {selectedItem && (
                <button
                  type="button"
                  onClick={() => setSelectedCategory(null)}
                  className="cursor-pointer rounded-lg border border-ink bg-white px-2.5 py-1 text-xs font-bold text-ink transition hover:bg-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
                >
                  Clear highlight
                </button>
              )}
            </div>

            <div className="mt-3 flex flex-wrap gap-3 text-xs font-semibold text-ink/80">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-3 w-3 rounded border border-ink/50 bg-yellow/35" />
                Vague term
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-3 w-3 rounded border border-ink bg-yellow" />
                Selected quote
              </span>
            </div>

            {selectedItem && (
              <p className="mt-3 rounded-xl border border-ink bg-yellow/25 px-3 py-2 text-xs font-semibold text-ink">
                Showing quote for:{" "}
                <span className="font-bold">
                  {formatCategory(selectedItem.category)}
                </span>{" "}
                ({STATUS_META[selectedItem.status]?.label})
              </p>
            )}

            <div className="mt-3 max-h-[45vh] overflow-y-auto rounded-2xl border-2 border-ink bg-white p-4 text-sm leading-relaxed text-ink whitespace-pre-wrap break-words sm:text-base lg:max-h-[60vh]">
              {segments.map((segment, index) => {
                if (segment.kind === "quote") {
                  return (
                    <mark
                      key={index}
                      className="rounded bg-yellow px-0.5 font-semibold text-ink ring-1 ring-ink"
                    >
                      {segment.text}
                    </mark>
                  );
                }
                if (segment.kind === "quote-vague") {
                  return (
                    <mark
                      key={index}
                      className="rounded bg-yellow px-0.5 font-bold text-ink underline decoration-2 decoration-danger underline-offset-2 ring-1 ring-ink"
                      title="Vague term inside selected quote"
                    >
                      {segment.text}
                    </mark>
                  );
                }
                if (segment.kind === "vague") {
                  return (
                    <mark
                      key={index}
                      className="rounded bg-yellow/35 px-0.5 font-medium text-ink underline decoration-dashed decoration-ink/60 underline-offset-2"
                      title="Vague term — needs clarification"
                    >
                      {segment.text}
                    </mark>
                  );
                }
                return <span key={index}>{segment.text}</span>;
              })}
            </div>

            <div className="mt-4">
              <p className="text-xs font-bold uppercase tracking-wide text-ink/70">
                Vague terms detected
              </p>
              {vagueTerms.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {vagueTerms.map((term) => (
                    <span
                      key={term}
                      className="rounded-full border border-ink/50 bg-yellow/35 px-2.5 py-0.5 text-xs font-bold text-ink"
                    >
                      {term}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-1 text-xs text-ink/70">
                  No terms from the vague-word list were found.
                </p>
              )}
            </div>
          </div>
        </aside>

        <div className="space-y-6 lg:col-span-7">
          {["confirmed", "unclear", "missing"].map((statusKey) => {
            const meta = STATUS_META[statusKey];
            const groupItems = grouped[statusKey];
            return (
              <section
                key={statusKey}
                aria-labelledby={`group-${statusKey}`}
                className="rounded-3xl border-2 border-ink bg-cream-light p-5"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2
                      id={`group-${statusKey}`}
                      className="text-xl text-ink"
                    >
                      {meta.heading}
                    </h2>
                    <p className="text-xs text-ink/75 sm:text-sm">
                      {meta.description}
                    </p>
                  </div>
                  <span
                    className={`rounded-full border-2 px-3 py-1 text-xs font-bold ${meta.badgeClass}`}
                  >
                    {groupItems.length} {meta.label}
                  </span>
                </div>

                {groupItems.length > 0 ? (
                  <div className="space-y-3">
                    {groupItems.map((item) => (
                      <ScopingItemCard
                        key={item.category}
                        item={item}
                        isSelected={selectedCategory === item.category}
                        onToggleQuote={handleToggleQuote}
                        originalMessage={originalMessage}
                      />
                    ))}
                  </div>
                ) : (
                  <p className="rounded-2xl border border-dashed border-ink/30 bg-white/60 px-4 py-3 text-sm text-ink/70">
                    No {meta.label.toLowerCase()} items in this analysis.
                  </p>
                )}
              </section>
            );
          })}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onOpenBrief}
              className="min-h-[44px] w-full cursor-pointer rounded-xl border-2 border-ink bg-yellow px-5 py-3 text-sm font-bold text-ink shadow-[3px_3px_0px_#1e1e16] transition hover:bg-yellow-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink sm:w-auto sm:text-base"
            >
              Continue to brief &amp; questions
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
