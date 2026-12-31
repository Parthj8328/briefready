import { useEffect, useMemo, useRef, useState } from "react";
import {
  copyTextToClipboard,
  formatBriefText,
  formatFullText,
  formatQuestionsText,
  getPrioritisedQuestions,
} from "../lib/formatBrief";

const PRIORITY_META = {
  high: { label: "High priority", className: "bg-ink text-cream" },
  medium: { label: "Medium priority", className: "bg-cream text-ink border border-ink/40" },
  low: { label: "Low priority", className: "bg-olive-light text-ink border border-olive/40" },
};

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

export function BriefView({
  analysis,
  sectionsState,
  deliverablesState,
  onUpdateSection,
  onResetSection,
  onUpdateDeliverableText,
  onResetDeliverable,
  onToggleDeliverableChecked,
  onBackToAnalysis,
  onStartOver,
  headingRef,
}) {
  const [copiedKey, setCopiedKey] = useState(null);
  const [copyError, setCopyError] = useState(null);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const questions = useMemo(
    () => getPrioritisedQuestions(analysis?.items || []),
    [analysis]
  );

  const editedCount = useMemo(() => {
    const editedSections = sectionsState.filter((s) => s.edited).length;
    const editedDeliverables = deliverablesState.filter((d) => d.edited).length;
    return editedSections + editedDeliverables;
  }, [sectionsState, deliverablesState]);

  async function handleCopy(key, text) {
    setCopyError(null);
    try {
      await copyTextToClipboard(text);
      setCopiedKey(key);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopiedKey(null), 2000);
    } catch (err) {
      setCopyError(err.message || "Could not copy to clipboard.");
    }
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="mb-2 inline-block rounded-full bg-olive px-3 py-1 text-xs font-semibold uppercase tracking-wide text-cream">
            Step 3 of 3 &middot; Project brief &amp; questions
          </p>
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="text-2xl leading-tight tracking-tight text-ink focus:outline-none sm:text-4xl"
          >
            Editable brief ready to share.
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-ink/80 sm:text-base">
            Generated strictly from verified confirmed items. Anything unclear
            or missing reads <span className="font-semibold">To be confirmed</span>.
            Edit any field below — changes are marked{" "}
            <span className="font-semibold">Edited</span>.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap">
          <button
            type="button"
            onClick={onBackToAnalysis}
            className="min-h-[44px] cursor-pointer rounded-xl border-2 border-ink bg-cream-light px-4 py-2.5 text-sm font-bold text-ink transition hover:bg-olive-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
          >
            Back to analysis
          </button>
          <button
            type="button"
            onClick={() =>
              handleCopy(
                "all",
                formatFullText(sectionsState, deliverablesState, questions)
              )
            }
            className="min-h-[44px] cursor-pointer rounded-xl border-2 border-ink bg-yellow px-4 py-2.5 text-sm font-bold text-ink shadow-[3px_3px_0px_#1e1e16] transition hover:bg-yellow-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
          >
            {copiedKey === "all" ? "Copied all" : "Copy brief & questions"}
          </button>
          <button
            type="button"
            onClick={onStartOver}
            className="min-h-[44px] cursor-pointer rounded-xl border-2 border-ink bg-ink px-4 py-2.5 text-sm font-bold text-cream transition hover:bg-ink/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow"
          >
            Start over
          </button>
        </div>
      </div>

      <p role="status" aria-live="polite" className="sr-only">
        {copiedKey === "all"
          ? "Copied brief and questions to clipboard."
          : copiedKey === "brief"
            ? "Copied brief to clipboard."
            : copiedKey === "questions"
              ? "Copied client questions to clipboard."
              : ""}
      </p>

      {copyError && (
        <div
          role="alert"
          className="mb-6 rounded-2xl border-2 border-danger bg-danger-bg px-4 py-3 text-sm font-semibold text-danger"
        >
          {copyError}
        </div>
      )}

      {editedCount > 0 && (
        <p className="mb-6 inline-flex items-center gap-2 rounded-full border-2 border-ink bg-yellow/35 px-3.5 py-1 text-xs font-bold text-ink">
          {editedCount} {editedCount === 1 ? "field" : "fields"} Edited by you
        </p>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-3xl border-2 border-ink bg-cream-light p-4 shadow-[4px_4px_0px_#1e1e16] sm:p-6 sm:shadow-[6px_6px_0px_#1e1e16]">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-xl text-ink">Project brief</h2>
                <p className="text-xs text-ink/75 sm:text-sm">
                  Edit wording before sending to the client.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  handleCopy(
                    "brief",
                    formatBriefText(sectionsState, deliverablesState)
                  )
                }
                className="cursor-pointer rounded-xl border-2 border-ink bg-white px-3.5 py-2 text-xs font-bold text-ink transition hover:bg-yellow/40 focus:outline-none focus:ring-2 focus:ring-ink sm:text-sm"
              >
                {copiedKey === "brief" ? "Copied brief" : "Copy brief"}
              </button>
            </div>

            <div className="space-y-3">
              {sectionsState.map((section) => (
                <div
                  key={section.category}
                  className="rounded-2xl border-2 border-ink/80 bg-white p-3.5"
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor={`brief-section-${section.category}`}
                      className="text-sm font-bold text-ink"
                    >
                      {section.label}
                    </label>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                          section.confirmed
                            ? "border-ink bg-olive text-cream"
                            : "border-ink/40 bg-cream text-ink/80"
                        }`}
                      >
                        {section.confirmed ? "Confirmed" : "To be confirmed"}
                      </span>
                      {section.edited && (
                        <>
                          <span className="rounded-full border border-ink bg-yellow px-2.5 py-0.5 text-xs font-bold text-ink">
                            Edited
                          </span>
                          <button
                            type="button"
                            onClick={() => onResetSection(section.category)}
                            className="cursor-pointer text-xs font-semibold text-ink/70 underline underline-offset-2 hover:text-ink focus:outline-none focus:ring-2 focus:ring-ink"
                          >
                            Reset
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  <textarea
                    id={`brief-section-${section.category}`}
                    rows={section.value.length > 70 ? 2 : 1}
                    value={section.value}
                    onChange={(event) =>
                      onUpdateSection(section.category, event.target.value)
                    }
                    className="w-full resize-y rounded-xl border border-ink/30 bg-cream-light/50 px-3 py-2 text-sm text-ink focus:border-ink focus:bg-white focus:outline-none focus:ring-2 focus:ring-yellow"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border-2 border-ink bg-cream-light p-4 shadow-[4px_4px_0px_#1e1e16] sm:p-6 sm:shadow-[6px_6px_0px_#1e1e16]">
            <h2 className="text-xl text-ink">Deliverables checklist</h2>
            <p className="mt-1 text-xs text-ink/75 sm:text-sm">
              Check off agreed deliverables and refine descriptions as needed.
            </p>

            <ul className="mt-4 space-y-2.5">
              {deliverablesState.map((item) => (
                <li
                  key={item.category}
                  className="flex items-start gap-3 rounded-2xl border-2 border-ink/80 bg-white p-3.5"
                >
                  <input
                    id={`deliverable-check-${item.category}`}
                    type="checkbox"
                    checked={item.checked}
                    onChange={() => onToggleDeliverableChecked(item.category)}
                    className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-ink"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                      <label
                        htmlFor={`deliverable-check-${item.category}`}
                        className="cursor-pointer text-sm font-bold text-ink"
                      >
                        {item.label}
                      </label>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-xs font-bold ${
                            item.confirmed
                              ? "border-ink bg-olive text-cream"
                              : "border-ink/40 bg-cream text-ink/80"
                          }`}
                        >
                          {item.confirmed ? "Confirmed" : "To be confirmed"}
                        </span>
                        {item.edited && (
                          <>
                            <span className="rounded-full border border-ink bg-yellow px-2 py-0.5 text-xs font-bold text-ink">
                              Edited
                            </span>
                            <button
                              type="button"
                              onClick={() => onResetDeliverable(item.category)}
                              className="cursor-pointer text-xs font-semibold text-ink/70 underline underline-offset-2 hover:text-ink focus:outline-none focus:ring-2 focus:ring-ink"
                            >
                              Reset
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                    <input
                      type="text"
                      aria-label={`${item.label} deliverable text`}
                      value={item.text}
                      onChange={(event) =>
                        onUpdateDeliverableText(item.category, event.target.value)
                      }
                      className="w-full rounded-xl border border-ink/30 bg-cream-light/50 px-3 py-1.5 text-sm text-ink focus:border-ink focus:bg-white focus:outline-none focus:ring-2 focus:ring-yellow"
                    />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <aside className="lg:col-span-5 lg:sticky lg:top-6 lg:self-start">
          <div className="rounded-3xl border-2 border-ink bg-cream-light p-4 shadow-[4px_4px_0px_#1e1e16] sm:p-6 sm:shadow-[6px_6px_0px_#1e1e16]">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-xl text-ink">Client questions</h2>
                <p className="text-xs text-ink/75 sm:text-sm">
                  Sorted high to low priority ({questions.length} total).
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  handleCopy("questions", formatQuestionsText(questions))
                }
                disabled={questions.length === 0}
                className="cursor-pointer rounded-xl border-2 border-ink bg-yellow px-3.5 py-2 text-xs font-bold text-ink transition hover:bg-yellow-hover focus:outline-none focus:ring-2 focus:ring-ink disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
              >
                {copiedKey === "questions" ? "Copied questions" : "Copy questions"}
              </button>
            </div>

            {questions.length > 0 ? (
              <ol className="space-y-3">
                {questions.map((item, idx) => {
                  const priorityInfo =
                    PRIORITY_META[item.priority] || PRIORITY_META.medium;
                  return (
                    <li
                      key={item.category}
                      className="rounded-2xl border-2 border-ink/80 bg-white p-4"
                    >
                      <div className="mb-2 flex flex-wrap items-center gap-1.5">
                        <span className="font-display text-xs text-ink/60">
                          {idx + 1}.
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${priorityInfo.className}`}
                        >
                          {priorityInfo.label}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-xs font-bold ${
                            item.status === "unclear"
                              ? "border-ink bg-yellow text-ink"
                              : "border-ink bg-danger text-cream"
                          }`}
                        >
                          {item.status === "unclear" ? "Unclear" : "Missing"}
                        </span>
                        {item.needs_review && (
                          <span className="rounded-full border border-danger bg-danger-bg px-2 py-0.5 text-xs font-bold text-danger">
                            Needs review
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-bold uppercase tracking-wide text-ink/65">
                        {CATEGORY_LABELS[item.category] || item.category}
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-ink break-words">
                        {item.question}
                      </p>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="rounded-2xl border border-dashed border-ink/30 bg-white/70 px-4 py-4 text-sm text-ink/80">
                No follow-up questions needed — every category is confirmed.
              </p>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
