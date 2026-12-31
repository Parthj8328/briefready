export const MAX_MESSAGE_LENGTH = 5000;

export const SAMPLE_MESSAGE =
  'Hi, I need a modern e-commerce website for my clothing store. I need it ASAP, keep it simple.';

export const SCOPING_CATEGORIES = [
  'project type',
  'business/audience',
  'pages',
  'features',
  'design style',
  'content and images',
  'deadline',
  'budget',
  'online payment',
  'responsibilities',
  'acceptance criteria',
] as const;

export type ScopingCategory = (typeof SCOPING_CATEGORIES)[number];

export type ItemStatus = 'confirmed' | 'unclear' | 'missing';

export type ItemPriority = 'high' | 'medium' | 'low';

export const VAGUE_TERMS = [
  'modern',
  'simple',
  'ASAP',
  'soon',
  'nice',
  'professional',
  'clean',
  'cheap',
  'user-friendly',
] as const;

export const CATEGORY_LABELS: Record<ScopingCategory, string> = {
  'project type': 'Project type',
  'business/audience': 'Business / audience',
  pages: 'Pages',
  features: 'Features',
  'design style': 'Design style',
  'content and images': 'Content and images',
  deadline: 'Deadline',
  budget: 'Budget',
  'online payment': 'Online payment',
  responsibilities: 'Responsibilities',
  'acceptance criteria': 'Acceptance criteria',
};

export const DEFAULT_PRIORITY: Record<ScopingCategory, ItemPriority> = {
  'project type': 'high',
  'business/audience': 'high',
  pages: 'medium',
  features: 'high',
  'design style': 'medium',
  'content and images': 'high',
  deadline: 'high',
  budget: 'high',
  'online payment': 'high',
  responsibilities: 'medium',
  'acceptance criteria': 'high',
};

export const FALLBACK_QUESTIONS: Record<ScopingCategory, string> = {
  'project type':
    'What type of project do you need (for example, marketing website, e-commerce store, web app, or redesign)?',
  'business/audience':
    'Who is your business and who are the primary customers or users this project should serve?',
  pages:
    'Which specific pages or screens should be included in the first version?',
  features:
    'What core features or user actions are must-haves for launch (for example, search, filters, accounts, or booking)?',
  'design style':
    'Can you share 2–3 reference websites or describe the colours, typography, and visual style you prefer?',
  'content and images':
    'Will you provide all copy, logos, and product images, or should content creation and photography be included?',
  deadline:
    'What is your target launch date, and are there any hard milestones or events driving that date?',
  budget:
    'What is your target budget range for this project (including any separate budget for hosting or third-party tools)?',
  'online payment':
    'Do you need online payments? If yes, which payment providers, currencies, and checkout options are required?',
  responsibilities:
    'Who will handle ongoing tasks such as domain setup, hosting, maintenance, and approving milestones?',
  'acceptance criteria':
    'How will we know the project is complete and ready to launch? Are there specific success checks or sign-off steps?',
};

export interface VerifiedItem {
  category: ScopingCategory;
  requirement: string;
  status: ItemStatus;
  quote: string | null;
  question: string | null;
  priority: ItemPriority;
  needsReview: boolean;
  vagueTerms: string[];
}

export interface VagueMatch {
  term: string;
  start: number;
  end: number;
}

export interface BriefSection {
  category: ScopingCategory;
  label: string;
  value: string;
  confirmed: boolean;
  quote: string | null;
}

export interface DeliverableItem {
  id: string;
  category: ScopingCategory;
  label: string;
  text: string;
  checked: boolean;
}

export interface FollowUpQuestion {
  category: ScopingCategory;
  label: string;
  status: 'unclear' | 'missing';
  priority: ItemPriority;
  question: string;
  needsReview: boolean;
}

export interface AnalysisSummary {
  confirmed: number;
  unclear: number;
  missing: number;
  needsReview: number;
  vagueTermsFound: number;
}

export interface AnalyzeResponse {
  message: string;
  items: VerifiedItem[];
  vagueMatches: VagueMatch[];
  brief: BriefSection[];
  deliverables: DeliverableItem[];
  questions: FollowUpQuestion[];
  summary: AnalysisSummary;
  model: string;
}
