const CURLY_QUOTE_MAP = {
  "\u2018": "'",
  "\u2019": "'",
  "\u201a": "'",
  "\u201b": "'",
  "\u201c": '"',
  "\u201d": '"',
  "\u201e": '"',
  "\u201f": '"',
};

function normaliseChar(char) {
  return (CURLY_QUOTE_MAP[char] ?? char).toLowerCase();
}

function normaliseWithMap(text) {
  let normalised = "";
  const indexMap = [];
  let inWhitespace = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (/\s/.test(ch)) {
      if (normalised.length > 0 && !inWhitespace) {
        normalised += " ";
        indexMap.push({ start: i, end: i + 1 });
        inWhitespace = true;
      } else if (inWhitespace) {
        indexMap[indexMap.length - 1].end = i + 1;
      }
      continue;
    }

    inWhitespace = false;
    normalised += normaliseChar(ch);
    indexMap.push({ start: i, end: i + 1 });
  }

  if (normalised.endsWith(" ")) {
    normalised = normalised.slice(0, -1);
    indexMap.pop();
  }

  return { normalised, indexMap };
}

function normaliseSimple(text) {
  return normaliseWithMap(text).normalised;
}

/**
 * Find the exact [start, end) range in originalMessage matching quote,
 * using the same minimal normalisation as the backend (case, repeated spaces,
 * and curly/straight quotes only).
 */
export function findQuoteRange(originalMessage, quote) {
  if (!originalMessage || !quote) return null;
  const target = normaliseSimple(quote);
  if (!target) return null;

  const { normalised, indexMap } = normaliseWithMap(originalMessage);
  const matchIndex = normalised.indexOf(target);
  if (matchIndex === -1) return null;

  const start = indexMap[matchIndex].start;
  const end = indexMap[matchIndex + target.length - 1].end;
  return { start, end };
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Find all whole-word occurrences of the given vague terms in originalMessage.
 */
export function findVagueTermRanges(originalMessage, vagueTerms) {
  if (!originalMessage || !Array.isArray(vagueTerms) || vagueTerms.length === 0) {
    return [];
  }

  const ranges = [];
  for (const term of vagueTerms) {
    if (!term || !term.trim()) continue;
    const pattern = new RegExp(`(?<![A-Za-z0-9_])${escapeRegExp(term)}(?![A-Za-z0-9_])`, "gi");
    let match;
    while ((match = pattern.exec(originalMessage)) !== null) {
      ranges.push({ start: match.index, end: match.index + match[0].length });
    }
  }

  ranges.sort((a, b) => a.start - b.start || a.end - b.end);

  const merged = [];
  for (const range of ranges) {
    const prev = merged[merged.length - 1];
    if (prev && range.start <= prev.end) {
      prev.end = Math.max(prev.end, range.end);
    } else {
      merged.push({ ...range });
    }
  }
  return merged;
}

/**
 * Split originalMessage into safe text segments labelled for highlighting:
 * "plain", "vague", "quote", or "quote-vague".
 */
export function buildHighlightedSegments(originalMessage, activeQuote, vagueTerms) {
  if (!originalMessage) return [];

  const quoteRange = activeQuote ? findQuoteRange(originalMessage, activeQuote) : null;
  const vagueRanges = findVagueTermRanges(originalMessage, vagueTerms);

  const boundaries = new Set([0, originalMessage.length]);
  if (quoteRange) {
    boundaries.add(quoteRange.start);
    boundaries.add(quoteRange.end);
  }
  for (const range of vagueRanges) {
    boundaries.add(range.start);
    boundaries.add(range.end);
  }

  const points = Array.from(boundaries).sort((a, b) => a - b);
  const segments = [];

  for (let i = 0; i < points.length - 1; i += 1) {
    const start = points[i];
    const end = points[i + 1];
    if (start === end) continue;

    const inQuote = Boolean(quoteRange && start >= quoteRange.start && end <= quoteRange.end);
    const inVague = vagueRanges.some((r) => start >= r.start && end <= r.end);

    let kind = "plain";
    if (inQuote && inVague) kind = "quote-vague";
    else if (inQuote) kind = "quote";
    else if (inVague) kind = "vague";

    segments.push({ text: originalMessage.slice(start, end), kind });
  }

  return segments;
}
