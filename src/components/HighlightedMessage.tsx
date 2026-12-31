import type { VagueMatch } from '../../shared/brief.js';

interface HighlightedMessageProps {
  message: string;
  vagueMatches: VagueMatch[];
  activeQuote: string | null;
}

interface TextRange {
  start: number;
  end: number;
}

/**
 * Find the exact character range in `original` that matches `quote` under
 * the same normalisation rules used by the backend (case, curly/straight quotes,
 * repeated whitespace).
 */
function findQuoteRange(original: string, quote: string): TextRange | null {
  const normaliseChar = (ch: string): string => {
    if (/[\u2018\u2019\u201A\u201B]/.test(ch)) return "'";
    if (/[\u201C\u201D\u201E\u201F]/.test(ch)) return '"';
    return ch.toLowerCase();
  };

  let normOrig = '';
  const origIndices: number[] = [];
  let prevWasSpace = false;

  for (let i = 0; i < original.length; i += 1) {
    const ch = original[i];
    if (/\s/.test(ch)) {
      if (normOrig.length === 0 || prevWasSpace) continue;
      normOrig += ' ';
      origIndices.push(i);
      prevWasSpace = true;
    } else {
      normOrig += normaliseChar(ch);
      origIndices.push(i);
      prevWasSpace = false;
    }
  }

  const normQuote = quote
    .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

  if (!normQuote) return null;

  const trimmedOrig = normOrig.trimEnd();
  const matchIdx = trimmedOrig.indexOf(normQuote);
  if (matchIdx === -1) return null;

  const start = origIndices[matchIdx];
  const lastNormIdx = matchIdx + normQuote.length - 1;
  const end = origIndices[lastNormIdx] + 1;

  return { start, end };
}

export function HighlightedMessage({ message, vagueMatches, activeQuote }: HighlightedMessageProps) {
  const quoteRange = activeQuote ? findQuoteRange(message, activeQuote) : null;

  // Build sorted boundary points so overlapping vague-term and quote highlights render cleanly.
  const points = new Set<number>([0, message.length]);
  for (const match of vagueMatches) {
    if (match.start >= 0 && match.end <= message.length && match.start < match.end) {
      points.add(match.start);
      points.add(match.end);
    }
  }
  if (quoteRange) {
    points.add(quoteRange.start);
    points.add(quoteRange.end);
  }

  const sorted = Array.from(points).sort((a, b) => a - b);
  const segments: Array<{
    text: string;
    start: number;
    isVague: boolean;
    isQuote: boolean;
  }> = [];

  for (let i = 0; i < sorted.length - 1; i += 1) {
    const start = sorted[i];
    const end = sorted[i + 1];
    if (start >= end) continue;
    const isVague = vagueMatches.some((m) => start >= m.start && end <= m.end);
    const isQuote = quoteRange !== null && start >= quoteRange.start && end <= quoteRange.end;
    segments.push({
      text: message.slice(start, end),
      start,
      isVague,
      isQuote,
    });
  }

  return (
    <div className="rounded-2xl border-2 border-ink bg-cream-soft p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-lg text-ink">Original message</h2>
        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-ink/80">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded border border-ink bg-sun" aria-hidden="true" />
            Vague term
          </span>
          {activeQuote && (
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-3 w-3 rounded border border-olive-dark bg-olive" aria-hidden="true" />
              Selected quote
            </span>
          )}
        </div>
      </div>

      <p className="whitespace-pre-wrap break-words text-base leading-7 text-ink">
        {segments.map((seg) => {
          if (seg.isQuote && seg.isVague) {
            return (
              <mark
                key={seg.start}
                className="rounded bg-olive px-1 py-0.5 text-cream underline decoration-sun decoration-2 underline-offset-4"
                title="Selected quote containing a vague term"
              >
                {seg.text}
              </mark>
            );
          }
          if (seg.isQuote) {
            return (
              <mark
                key={seg.start}
                className="rounded bg-olive px-1 py-0.5 text-cream"
                title="Selected verified quote"
              >
                {seg.text}
              </mark>
            );
          }
          if (seg.isVague) {
            return (
              <mark
                key={seg.start}
                className="rounded bg-sun px-1 py-0.5 font-semibold text-ink"
                title="Vague term — needs clarification"
              >
                {seg.text}
              </mark>
            );
          }
          return <span key={seg.start}>{seg.text}</span>;
        })}
      </p>

      <div className="mt-4 border-t border-ink/15 pt-3 text-xs text-ink/75">
        {vagueMatches.length === 0 ? (
          <span>No vague trigger words detected in this message.</span>
        ) : (
          <span>
            {vagueMatches.length} vague {vagueMatches.length === 1 ? 'term' : 'terms'} highlighted.
            Click any quoted item on the right to trace it back here.
          </span>
        )}
      </div>
    </div>
  );
}
