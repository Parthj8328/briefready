import {
  CATEGORY_LABELS,
  DEFAULT_PRIORITY,
  FALLBACK_QUESTIONS,
  SCOPING_CATEGORIES,
  VAGUE_TERMS,
  type AnalyzeResponse,
  type BriefSection,
  type DeliverableItem,
  type FollowUpQuestion,
  type ItemPriority,
  type ItemStatus,
  type ScopingCategory,
  type VagueMatch,
  type VerifiedItem,
} from '../shared/brief.js';

export interface RawAnalysisItem {
  category: string;
  requirement?: string | null;
  status: string;
  quote?: string | null;
  question?: string | null;
  priority?: string | null;
}

const STOP_AND_FILLER_WORDS = new Set([
  'a',
  'an',
  'the',
  'i',
  'we',
  'me',
  'my',
  'our',
  'you',
  'your',
  'it',
  'its',
  'this',
  'that',
  'these',
  'those',
  'am',
  'is',
  'are',
  'was',
  'were',
  'be',
  'been',
  'being',
  'do',
  'does',
  'did',
  'have',
  'has',
  'had',
  'need',
  'needs',
  'needed',
  'want',
  'wants',
  'wanted',
  'would',
  'should',
  'could',
  'will',
  'can',
  'to',
  'of',
  'in',
  'on',
  'at',
  'for',
  'with',
  'by',
  'from',
  'as',
  'and',
  'or',
  'but',
  'if',
  'so',
  'very',
  'really',
  'super',
  'quite',
  'pretty',
  'just',
  'also',
  'too',
  'keep',
  'make',
  'get',
  'look',
  'looks',
  'looking',
  'feel',
  'feels',
  'style',
  'design',
  'website',
  'site',
  'page',
  'pages',
  'app',
  'project',
  'thing',
  'something',
  'please',
  'possible',
  'like',
  'more',
  'less',
  'good',
]);

const MONTH_PATTERN =
  /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|monday|tuesday|wednesday|thursday|friday|saturday|sunday|q[1-4]|tomorrow|tonight|weeks?|months?|days?)\b/i;

const CURRENCY_OR_DIGIT_PATTERN = /[\d$£€₹¥]/;

const PRIORITY_RANK: Record<ItemPriority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

/**
 * Normalise ONLY case, curly/straight quotes, and repeated whitespace.
 * No fuzzy matching is performed.
 */
export function normaliseForQuoteCheck(text: string): string {
  return text
    .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Find all exact (case-insensitive, word-boundary) occurrences of vague terms
 * inside the provided text, with character offsets for UI highlighting.
 */
export function findVagueMatches(text: string): VagueMatch[] {
  const matches: VagueMatch[] = [];

  for (const term of VAGUE_TERMS) {
    const pattern = new RegExp(`\\b${escapeRegExp(term)}\\b`, 'gi');
    let match: RegExpExecArray | null = pattern.exec(text);
    while (match !== null) {
      matches.push({
        term,
        start: match.index,
        end: match.index + match[0].length,
      });
      match = pattern.exec(text);
    }
  }

  matches.sort((a, b) => a.start - b.start || b.end - a.end);

  // Deduplicate overlapping spans if any.
  const deduped: VagueMatch[] = [];
  for (const current of matches) {
    const prev = deduped[deduped.length - 1];
    if (!prev || current.start >= prev.end) {
      deduped.push(current);
    }
  }

  return deduped;
}

/**
 * Check whether an item's quote rests ONLY on vague terms (e.g. "modern", "ASAP", "keep it simple").
 */
function isVagueOnly(category: ScopingCategory, quote: string, matchedTerms: string[]): boolean {
  if (matchedTerms.length === 0) {
    return false;
  }

  // For deadlines and budgets, a vague term without any concrete number, date, or currency is unclear.
  if (category === 'deadline' && !CURRENCY_OR_DIGIT_PATTERN.test(quote) && !MONTH_PATTERN.test(quote)) {
    return true;
  }
  if (category === 'budget' && !CURRENCY_OR_DIGIT_PATTERN.test(quote)) {
    return true;
  }

  const vagueSet = new Set(VAGUE_TERMS.map((term) => term.toLowerCase()));
  const tokens = normaliseForQuoteCheck(quote)
    .replace(/[^a-z0-9\s'-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  const nonVagueSubstantive = tokens.filter((token) => {
    const cleaned = token.replace(/^[-']+|[-']+$/g, '');
    if (!cleaned) return false;
    if (vagueSet.has(cleaned)) return false;
    if (STOP_AND_FILLER_WORDS.has(cleaned)) return false;
    return true;
  });

  // Also check hyphenated vague phrases like "user-friendly".
  const remaining = nonVagueSubstantive.join(' ');
  let stripped = remaining;
  for (const term of VAGUE_TERMS) {
    stripped = stripped.replace(new RegExp(`\\b${escapeRegExp(term.toLowerCase())}\\b`, 'g'), '').trim();
  }

  return stripped.length === 0;
}

function normaliseCategory(rawCategory: string): ScopingCategory | null {
  const cleaned = rawCategory.trim().toLowerCase().replace(/\s+/g, ' ');
  for (const category of SCOPING_CATEGORIES) {
    if (cleaned === category) {
      return category;
    }
  }
  return null;
}

function normaliseStatus(rawStatus: string): ItemStatus {
  const cleaned = rawStatus.trim().toLowerCase();
  if (cleaned === 'confirmed') return 'confirmed';
  if (cleaned === 'unclear') return 'unclear';
  return 'missing';
}

function normalisePriority(rawPriority: string | null | undefined, category: ScopingCategory): ItemPriority {
  const cleaned = (rawPriority ?? '').trim().toLowerCase();
  if (cleaned === 'high' || cleaned === 'medium' || cleaned === 'low') {
    return cleaned;
  }
  return DEFAULT_PRIORITY[category];
}

function cleanOptionalText(value: string | null | undefined): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function verifyAndBuildAnalysis(
  originalMessage: string,
  rawItems: RawAnalysisItem[],
  model: string,
): AnalyzeResponse {
  const normalisedMessage = normaliseForQuoteCheck(originalMessage);
  const byCategory = new Map<ScopingCategory, RawAnalysisItem>();

  for (const rawItem of rawItems) {
    const category = normaliseCategory(rawItem.category);
    if (category && !byCategory.has(category)) {
      byCategory.set(category, rawItem);
    }
  }

  const items: VerifiedItem[] = SCOPING_CATEGORIES.map((category) => {
    const raw = byCategory.get(category);
    if (!raw) {
      return {
        category,
        requirement: '',
        status: 'missing',
        quote: null,
        question: FALLBACK_QUESTIONS[category],
        priority: DEFAULT_PRIORITY[category],
        needsReview: false,
        vagueTerms: [],
      };
    }

    let status = normaliseStatus(raw.status);
    let quote = cleanOptionalText(raw.quote);
    let requirement = cleanOptionalText(raw.requirement) ?? '';
    let question = cleanOptionalText(raw.question);
    const priority = normalisePriority(raw.priority, category);
    let needsReview = false;
    let vagueTerms: string[] = [];

    if (status === 'missing') {
      // Missing items never carry a quote.
      quote = null;
      requirement = '';
      question = question ?? FALLBACK_QUESTIONS[category];
      return {
        category,
        requirement,
        status,
        quote,
        question,
        priority,
        needsReview,
        vagueTerms,
      };
    }

    // Confirmed or unclear items MUST carry an exact quote from the message.
    const quoteNormalised = quote ? normaliseForQuoteCheck(quote) : '';
    if (!quote || quoteNormalised.length === 0 || !normalisedMessage.includes(quoteNormalised)) {
      status = 'missing';
      quote = null;
      requirement = '';
      needsReview = true;
      question = question ?? FALLBACK_QUESTIONS[category];
      return {
        category,
        requirement,
        status,
        quote,
        question,
        priority,
        needsReview,
        vagueTerms,
      };
    }

    // Detect vague terms inside the verified quote.
    const quoteMatches = findVagueMatches(quote);
    vagueTerms = Array.from(new Set(quoteMatches.map((m) => m.term)));

    // If meaning rests ONLY on vague terms, downgrade confirmed -> unclear.
    if (status === 'confirmed' && isVagueOnly(category, quote, vagueTerms)) {
      status = 'unclear';
    }

    if (status === 'unclear') {
      question = question ?? FALLBACK_QUESTIONS[category];
    } else {
      question = null;
    }

    return {
      category,
      requirement: requirement || quote,
      status,
      quote,
      question,
      priority,
      needsReview,
      vagueTerms,
    };
  });

  // Build project brief strictly from verified confirmed items ONLY.
  const brief: BriefSection[] = items.map((item) => {
    const confirmed = item.status === 'confirmed' && item.requirement.trim().length > 0;
    return {
      category: item.category,
      label: CATEGORY_LABELS[item.category],
      value: confirmed ? item.requirement.trim() : 'To be confirmed',
      confirmed,
      quote: confirmed ? item.quote : null,
    };
  });

  // Build deliverables checklist strictly from verified confirmed items ONLY.
  const deliverables: DeliverableItem[] = items
    .filter((item) => item.status === 'confirmed' && item.requirement.trim().length > 0)
    .map((item) => ({
      id: item.category,
      category: item.category,
      label: CATEGORY_LABELS[item.category],
      text: item.requirement.trim(),
      checked: false,
    }));

  // Prioritised follow-up questions for unclear and missing items.
  const questions: FollowUpQuestion[] = items
    .filter((item): item is VerifiedItem & { status: 'unclear' | 'missing' } => item.status !== 'confirmed')
    .map((item) => ({
      category: item.category,
      label: CATEGORY_LABELS[item.category],
      status: item.status,
      priority: item.priority,
      question: item.question ?? FALLBACK_QUESTIONS[item.category],
      needsReview: item.needsReview,
    }))
    .sort((a, b) => {
      const rankDiff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
      if (rankDiff !== 0) return rankDiff;
      if (a.status !== b.status) return a.status === 'unclear' ? -1 : 1;
      return 0;
    });

  const vagueMatches = findVagueMatches(originalMessage);

  const summary = {
    confirmed: items.filter((item) => item.status === 'confirmed').length,
    unclear: items.filter((item) => item.status === 'unclear').length,
    missing: items.filter((item) => item.status === 'missing').length,
    needsReview: items.filter((item) => item.needsReview).length,
    vagueTermsFound: vagueMatches.length,
  };

  return {
    message: originalMessage,
    items,
    vagueMatches,
    brief,
    deliverables,
    questions,
    summary,
    model,
  };
}
