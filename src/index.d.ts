export interface CodeSnippet {
  language?: string;
  code: string;
  caption?: string;
}

export interface PostInput {
  title: string;
  hook?: string;
  body: string;
  codeSnippets?: CodeSnippet[];
  tags?: string[];
  url?: string;
  language?: "ar" | "en" | "mixed";
  coverImage?: string;
  series?: string;
}

export interface Post {
  title: string;
  hook: string;
  body: string;
  codeSnippets: Required<CodeSnippet>[];
  tags: string[];
  url: string;
  language: "ar" | "en" | "mixed";
  direction: "rtl" | "ltr";
  coverImage: string;
  series: string;
}

export interface FormatResult {
  platform: string;
  text: string;
  characterCount: number;
  limit: number;
  withinLimit: boolean;
  hashtags: string[];
  warnings: string[];
}

export interface ThreadPost {
  index: number;
  total: number;
  text: string;
  characterCount: number;
  withinLimit: boolean;
}

export interface ThreadResult {
  platform: "x";
  posts: ThreadPost[];
  limit: number;
  hashtags: string[];
  warnings: string[];
}

export interface MarkdownResult {
  platform: "devto" | "hashnode";
  markdown: string;
  filename: string;
  characterCount: number;
  warnings: string[];
}

export interface ReadabilityIssue {
  code: string;
  severity: "info" | "warning" | "error";
  message: string;
  examples?: string[];
}

export interface DigitAnalysis {
  latin: number;
  arabicIndic: number;
  extendedArabicIndic: number;
  systems: string[];
  mixed: boolean;
  dominant: string | null;
}

export interface ReadabilityResult {
  score: number;
  grade: string;
  metrics: {
    characters: number;
    words: number;
    sentences: number;
    paragraphs: number;
    averageSentenceWords: number;
    longSentences: number;
    weakPhrases: number;
    passiveMarkers: number;
  };
  weakPhraseHits: { phrase: string; count: number }[];
  digits: DigitAnalysis;
  issues: ReadabilityIssue[];
}

export interface HookRuleResult {
  rule: string;
  points: number;
  max: number;
  passed: boolean;
  detail: string;
}

export interface HookScore {
  hook: string;
  score: number;
  grade: string;
  breakdown: HookRuleResult[];
  suggestions: string[];
}

export interface CalendarSlot {
  date: string;
  weekday: number;
  time: string;
  topic: string | null;
  platform: string;
}

export type PublishRecord = string | { date: string; published?: boolean };

export declare function createPost(input: PostInput): Post;
export declare function formatLinkedIn(
  input: PostInput,
  options?: { limit?: number; maxParagraphChars?: number; hashtagLimit?: number; includeCode?: boolean },
): FormatResult;
export declare function splitThread(
  input: PostInput,
  options?: { limit?: number; hashtagLimit?: number },
): ThreadResult;
export declare function formatInstagram(
  input: PostInput,
  options?: { limit?: number; hashtagLimit?: number; marker?: string },
): FormatResult;
export declare function exportMarkdown(
  input: PostInput,
  options?: { platform?: "devto" | "hashnode"; published?: boolean; canonicalUrl?: string; description?: string },
): MarkdownResult;
export declare function formatAll(
  input: PostInput,
  options?: Record<string, unknown>,
): { post: Post; linkedin: FormatResult; x: ThreadResult; instagram: FormatResult; devto: MarkdownResult; hashnode: MarkdownResult };
export declare function shortParagraphs(body: string, maxChars?: number): string[];

export declare const WEAK_PHRASES: string[];
export declare const PASSIVE_MARKERS: string[];
export declare function analyzeReadability(
  input: string | PostInput,
  options?: { longSentenceWords?: number; longParagraphChars?: number },
): ReadabilityResult;
export declare function scoreHook(hook: string): HookScore;

export declare function planCalendar(options: {
  startDate: string;
  weeks?: number;
  days?: number[];
  topics?: string[];
  platforms?: string[];
  time?: string;
}): CalendarSlot[];
export declare function currentStreak(records: PublishRecord[], today: string): number;
export declare function longestStreak(records: PublishRecord[]): number;
export declare function slotStreak(slots: CalendarSlot[], records: PublishRecord[], today: string): number;
export declare function adherence(
  slots: CalendarSlot[],
  records: PublishRecord[],
  today: string,
): { due: number; published: number; missed: number; percent: number; nextSlot: CalendarSlot | null };

export declare function countGraphemes(text: string): number;
export declare function graphemes(text: string): string[];
export declare function countXCharacters(text: string, urlLength?: number): number;
export declare function extractUrls(text: string): string[];
export declare function splitParagraphs(body: string): string[];
export declare function splitSentences(text: string): string[];
export declare function splitWords(text: string): string[];
export declare function containsArabic(text: string): boolean;
export declare function detectDirection(text: string): "rtl" | "ltr";
export declare function toHashtag(tag: string): string;
export declare function suggestHashtags(tags?: string[], limit?: number): string[];
export declare function slugify(text: string): string;
export declare function analyzeDigits(text: string): DigitAnalysis;
export declare function toLatinDigits(text: string): string;
