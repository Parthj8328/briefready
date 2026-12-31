import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  RotateCcw,
} from 'lucide-react';
import type {
  AnalyzeResponse,
  BriefSection,
  DeliverableItem,
  ItemPriority,
} from '../../shared/brief.js';

interface BriefViewProps {
  analysis: AnalyzeResponse;
  onBackToAnalysis: () => void;
  onStartOver: () => void;
}

const PRIORITY_BADGE: Record<ItemPriority, string> = {
  high: 'bg-ink text-sun border-ink',
  medium: 'bg-sun text-ink border-ink',
  low: 'bg-cream text-ink border-ink/40',
};

type CopiedTarget = 'brief' | 'checklist' | 'questions' | null;

export function BriefView({ analysis, onBackToAnalysis, onStartOver }: BriefViewProps) {
  const [editedValues, setEditedValues] = useState<Record<string, string>>({});
  const [deliverables, setDeliverables] = useState<DeliverableItem[]>(() =>
    analysis.deliverables.map((item) => ({ ...item })),
  );
  const [copiedTarget, setCopiedTarget] = useState<CopiedTarget>(null);

  const briefSections: Array<BriefSection & { currentValue: string; isEdited: boolean }> = useMemo(
    () =>
      analysis.brief.map((section) => {
        const hasEdit = Object.prototype.hasOwnProperty.call(editedValues, section.category);
        const currentValue = hasEdit ? editedValues[section.category] : section.value;
        const isEdited = hasEdit && currentValue !== section.value;
        return {
          ...section,
          currentValue,
          isEdited,
        };
      }),
    [analysis.brief, editedValues],
  );

  const editedCount = briefSections.filter((s) => s.isEdited).length;

  const handleEditSection = (category: string, value: string, originalValue: string) => {
    setEditedValues((prev) => {
      if (value === originalValue) {
        const next = { ...prev };
        delete next[category];
        return next;
      }
      return { ...prev, [category]: value };
    });
  };

  const handleResetSection = (category: string) => {
    setEditedValues((prev) => {
      const next = { ...prev };
      delete next[category];
      return next;
    });
  };

  const handleToggleDeliverable = (id: string) => {
    setDeliverables((prev) =>
      prev.map((item) => (item.id === id ? { ...item, checked: !item.checked } : item)),
    );
  };

  const copyText = async (text: string, target: Exclude<CopiedTarget, null>) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTarget(target);
      window.setTimeout(() => {
        setCopiedTarget((curr) => (curr === target ? null : curr));
      }, 2000);
    } catch {
      // Fallback for restricted clipboard contexts.
      const area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
      setCopiedTarget(target);
      window.setTimeout(() => {
        setCopiedTarget((curr) => (curr === target ? null : curr));
      }, 2000);
    }
  };

  const formatBriefForCopy = (): string => {
    const lines = ['PROJECT BRIEF', '=============', ''];
    for (const section of briefSections) {
      const tag = section.isEdited
        ? ' [Edited]'
        : section.confirmed
          ? ' [Confirmed]'
          : ' [To be confirmed]';
      lines.push(`${section.label}${tag}:`);
      lines.push(section.currentValue.trim() || 'To be confirmed');
      lines.push('');
    }
    return lines.join('\n').trim();
  };

  const formatChecklistForCopy = (): string => {
    if (deliverables.length === 0) {
      return 'DELIVERABLES CHECKLIST\nNo verified confirmed items yet — confirm scope with the client first.';
    }
    const lines = ['DELIVERABLES CHECKLIST', '----------------------'];
    for (const item of deliverables) {
      lines.push(`[${item.checked ? 'x' : ' '}] ${item.label}: ${item.text}`);
    }
    return lines.join('\n');
  };

  const formatQuestionsForCopy = (): string => {
    if (analysis.questions.length === 0) {
      return 'FOLLOW-UP QUESTIONS\nAll scoping categories are confirmed.';
    }
    const lines = ['FOLLOW-UP QUESTIONS FOR CLIENT', '------------------------------'];
    analysis.questions.forEach((q, idx) => {
      const statusLabel = q.status === 'unclear' ? 'Unclear' : 'Missing';
      lines.push(
        `${idx + 1}. [${q.priority.toUpperCase()} | ${statusLabel}] ${q.label}: ${q.question}`,
      );
    });
    return lines.join('\n');
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <button
            type="button"
            onClick={onBackToAnalysis}
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-ink/70 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-sun rounded"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to analysis
          </button>
          <h1 className="font-display text-3xl text-ink sm:text-4xl">Project brief &amp; questions</h1>
          <p className="mt-1.5 text-sm text-ink/75 sm:text-base">
            Built strictly from verified confirmed items. Everything else starts as &ldquo;To be
            confirmed&rdquo;. Any field you change is marked <strong>Edited</strong>.
          </p>
        </div>

        <button
          type="button"
          onClick={onStartOver}
          className="inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-ink bg-cream-soft px-4 py-2.5 text-sm font-bold text-ink transition hover:bg-sun focus:outline-none focus-visible:ring-2 focus-visible:ring-ink"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Start over
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Editable Brief */}
        <div className="rounded-3xl border-2 border-ink bg-cream-soft p-5 shadow-[6px_6px_0_0_#1e1e16] sm:p-6 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl text-ink">Editable brief</h2>
              {editedCount > 0 && (
                <p className="mt-0.5 text-xs font-semibold text-olive-dark">
                  {editedCount} {editedCount === 1 ? 'section' : 'sections'} edited by you
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => copyText(formatBriefForCopy(), 'brief')}
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-ink bg-sun px-3.5 py-2 text-xs font-bold text-ink transition hover:bg-ink hover:text-cream focus:outline-none focus-visible:ring-2 focus-visible:ring-ink"
            >
              {copiedTarget === 'brief' ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Copied brief
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy brief
                </>
              )}
            </button>
          </div>

          <div className="space-y-4">
            {briefSections.map((section) => (
              <div
                key={section.category}
                className="rounded-2xl border-2 border-ink/20 bg-white p-4"
              >
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor={`brief-${section.category}`}
                    className="text-xs font-bold uppercase tracking-wide text-ink"
                  >
                    {section.label}
                  </label>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {section.isEdited && (
                      <span className="inline-flex items-center rounded-lg border border-ink bg-sun px-2 py-0.5 text-xs font-bold text-ink">
                        Edited
                      </span>
                    )}
                    <span
                      className={`inline-flex items-center rounded-lg border px-2 py-0.5 text-xs font-bold ${
                        section.confirmed
                          ? 'border-olive-dark bg-olive text-cream'
                          : 'border-ink/35 bg-cream text-ink'
                      }`}
                    >
                      {section.confirmed ? 'Confirmed' : 'To be confirmed'}
                    </span>
                    {section.isEdited && (
                      <button
                        type="button"
                        onClick={() => handleResetSection(section.category)}
                        className="text-xs font-semibold text-ink/65 underline underline-offset-2 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-sun rounded"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>

                <textarea
                  id={`brief-${section.category}`}
                  rows={2}
                  value={section.currentValue}
                  onChange={(e) =>
                    handleEditSection(section.category, e.target.value, section.value)
                  }
                  className="w-full resize-y rounded-xl border border-ink/30 bg-cream-soft/50 px-3 py-2 text-sm leading-relaxed text-ink focus:border-ink focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-sun"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Checklist & Prioritised Questions */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-3xl border-2 border-ink bg-cream-soft p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl text-ink">Deliverables checklist</h2>
              <button
                type="button"
                onClick={() => copyText(formatChecklistForCopy(), 'checklist')}
                className="inline-flex items-center gap-1.5 rounded-xl border-2 border-ink bg-cream px-3 py-1.5 text-xs font-bold text-ink transition hover:bg-sun focus:outline-none focus-visible:ring-2 focus-visible:ring-ink"
              >
                {copiedTarget === 'checklist' ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Copy
                  </>
                )}
              </button>
            </div>

            {deliverables.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-ink/35 bg-cream px-4 py-4 text-sm text-ink/75">
                No verified confirmed items yet. Ask the follow-up questions below before committing
                deliverables.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {deliverables.map((item) => (
                  <li key={item.id}>
                    <label className="flex cursor-pointer items-start gap-3 rounded-2xl border-2 border-ink/15 bg-white p-3 transition hover:border-olive">
                      <input
                        type="checkbox"
                        checked={item.checked}
                        onChange={() => handleToggleDeliverable(item.id)}
                        className="mt-1 h-4 w-4 shrink-0 rounded border-ink accent-olive"
                      />
                      <span
                        className={`text-sm leading-relaxed ${
                          item.checked ? 'text-ink/50 line-through' : 'text-ink'
                        }`}
                      >
                        <strong className="font-bold">{item.label}:</strong> {item.text}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-3xl border-2 border-ink bg-ink p-5 text-cream sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-xl text-cream">Follow-up questions</h2>
                <p className="mt-0.5 text-xs text-cream/75">
                  Ordered by scoping priority ({analysis.questions.length})
                </p>
              </div>
              <button
                type="button"
                onClick={() => copyText(formatQuestionsForCopy(), 'questions')}
                className="inline-flex items-center gap-1.5 rounded-xl border-2 border-sun bg-sun px-3 py-1.5 text-xs font-bold text-ink transition hover:bg-cream hover:border-cream focus:outline-none focus-visible:ring-2 focus-visible:ring-cream"
              >
                {copiedTarget === 'questions' ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Copy
                  </>
                )}
              </button>
            </div>

            {analysis.questions.length === 0 ? (
              <p className="rounded-2xl border border-cream/25 bg-cream/10 px-4 py-4 text-sm text-cream/85">
                Every scoping category is confirmed — no follow-up questions required.
              </p>
            ) : (
              <ol className="space-y-3">
                {analysis.questions.map((item, idx) => (
                  <li
                    key={item.category}
                    className="rounded-2xl border border-cream/20 bg-cream p-3.5 text-ink"
                  >
                    <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                      <span className="font-display text-xs text-ink/70">#{idx + 1}</span>
                      <span
                        className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[11px] font-bold uppercase ${PRIORITY_BADGE[item.priority]}`}
                      >
                        {item.priority}
                      </span>
                      <span className="inline-flex items-center rounded-md border border-ink/25 bg-white px-1.5 py-0.5 text-[11px] font-semibold capitalize text-ink">
                        {item.status}
                      </span>
                      <span className="text-xs font-bold text-ink">{item.label}</span>
                      {item.needsReview && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-red-800 bg-red-100 px-1.5 py-0.5 text-[11px] font-bold text-red-900">
                          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                          Needs review
                        </span>
                      )}
                    </div>
                    <p className="text-sm leading-relaxed text-ink/90">{item.question}</p>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
