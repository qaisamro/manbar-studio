/**
 * Arabic-first readability checks and a transparent hook scorer.
 * Every deduction is listed with its rule, so a writer can see exactly
 * why a score is what it is — no black box.
 */

import {
  analyzeDigits,
  containsArabic,
  countGraphemes,
  splitParagraphs,
  splitSentences,
  splitWords,
} from "./text.js";

/** Phrases that usually weaken Arabic or English technical writing. */
export const WEAK_PHRASES = [
  "في الحقيقة",
  "في الواقع",
  "من المهم أن نلاحظ",
  "جدير بالذكر",
  "لا شك أن",
  "بشكل عام",
  "يتم استخدام",
  "تم القيام",
  "يعتبر من",
  "في ظل",
  "على صعيد آخر",
  "in order to",
  "it is important to note",
  "it should be noted",
  "due to the fact that",
  "a lot of",
  "very very",
];

/** Passive-voice markers common in Arabic technical prose. */
export const PASSIVE_MARKERS = ["يتم", "تمّ", "تم ", "يُعد", "يُعتبر", "يُستخدم", "يُلاحظ"];

function countOccurrences(haystack, needle) {
  let count = 0;
  let index = haystack.indexOf(needle);
  while (index !== -1) {
    count += 1;
    index = haystack.indexOf(needle, index + needle.length);
  }
  return count;
}

/**
 * Analyze readability of Arabic (or mixed) technical text.
 * Returns metrics, a 0-100 score and an issue list with severities.
 */
export function analyzeReadability(input, options = {}) {
  const text = typeof input === "string" ? input : `${input?.title ?? ""}\n\n${input?.body ?? ""}`;
  const { longSentenceWords = 25, longParagraphChars = 400 } = options;

  const sentences = splitSentences(text);
  const words = splitWords(text);
  const paragraphs = splitParagraphs(text);
  const sentenceLengths = sentences.map((sentence) => splitWords(sentence).length);
  const longSentences = sentences.filter(
    (_sentence, index) => sentenceLengths[index] > longSentenceWords,
  );
  const averageSentenceWords = sentences.length
    ? Math.round((words.length / sentences.length) * 10) / 10
    : 0;

  const weakPhraseHits = [];
  for (const phrase of WEAK_PHRASES) {
    const count = countOccurrences(text.toLowerCase(), phrase.toLowerCase());
    if (count > 0) weakPhraseHits.push({ phrase, count });
  }

  const passiveHits = containsArabic(text)
    ? PASSIVE_MARKERS.reduce(
        (sum, marker) => sum + countOccurrences(text, marker),
        0,
      )
    : 0;

  const digits = analyzeDigits(text);
  const longParagraphs = paragraphs.filter(
    (paragraph) => countGraphemes(paragraph) > longParagraphChars,
  );

  const issues = [];
  let score = 100;

  if (averageSentenceWords > 20) {
    score -= 15;
    issues.push({
      code: "long-average-sentence",
      severity: "warning",
      message: `Average sentence is ${averageSentenceWords} words; technical posts read better under 20.`,
    });
  }
  if (longSentences.length > 0) {
    score -= Math.min(20, longSentences.length * 5);
    issues.push({
      code: "long-sentences",
      severity: "warning",
      message: `${longSentences.length} sentence(s) exceed ${longSentenceWords} words; split them.`,
      examples: longSentences.slice(0, 3),
    });
  }
  const weakTotal = weakPhraseHits.reduce((sum, hit) => sum + hit.count, 0);
  if (weakTotal > 0) {
    score -= Math.min(15, weakTotal * 3);
    issues.push({
      code: "weak-phrases",
      severity: "info",
      message: `Weak/filler phrases found: ${weakPhraseHits.map((hit) => `«${hit.phrase}»×${hit.count}`).join("، ")}.`,
    });
  }
  if (sentences.length >= 4 && passiveHits / sentences.length > 0.5) {
    score -= 10;
    issues.push({
      code: "passive-voice",
      severity: "info",
      message: `Passive markers (يتم/تمّ/يُستخدم…) appear ${passiveHits} times; prefer active verbs with a clear actor.`,
    });
  }
  if (digits.mixed) {
    score -= 10;
    issues.push({
      code: "mixed-digits",
      severity: "warning",
      message: `Mixed digit systems (${digits.systems.join(" + ")}); pick one — Latin digits are the safer default for technical Arabic.`,
    });
  }
  if (longParagraphs.length > 0) {
    score -= Math.min(10, longParagraphs.length * 5);
    issues.push({
      code: "long-paragraphs",
      severity: "info",
      message: `${longParagraphs.length} paragraph(s) exceed ${longParagraphChars} characters; break them for mobile readers.`,
    });
  }
  if (sentences.length === 0) {
    score = 0;
    issues.push({ code: "empty", severity: "error", message: "No sentences found." });
  }

  score = Math.max(0, Math.min(100, score));
  return {
    score,
    grade: score >= 85 ? "A" : score >= 70 ? "B" : score >= 55 ? "C" : score >= 40 ? "D" : "F",
    metrics: {
      characters: countGraphemes(text),
      words: words.length,
      sentences: sentences.length,
      paragraphs: paragraphs.length,
      averageSentenceWords,
      longSentences: longSentences.length,
      weakPhrases: weakTotal,
      passiveMarkers: passiveHits,
    },
    weakPhraseHits,
    digits,
    issues,
  };
}

const CURIOSITY_WORDS = [
  "لماذا", "كيف", "سر", "خطأ", "أخطاء", "توقف", "بدلاً", "بدلا",
  "why", "how", "mistake", "stop", "secret", "instead", "never", "always",
];
const WEAK_OPENINGS = [
  "اليوم سأتحدث", "في هذا المنشور", "أريد أن أشارك", "مرحباً بالجميع",
  "today i want", "in this post", "hello everyone", "i want to share",
];

/**
 * Score a hook/headline with transparent, individually reported rules.
 * Returns 0-100, a grade, the per-rule breakdown and suggestions.
 */
export function scoreHook(hook) {
  const text = String(hook ?? "").trim();
  const length = countGraphemes(text);
  const lower = text.toLowerCase();
  const breakdown = [];
  const suggestions = [];

  const rule = (name, points, max, passed, detail, suggestion) => {
    breakdown.push({ rule: name, points: passed ? points : 0, max, passed, detail });
    if (!passed && suggestion) suggestions.push(suggestion);
  };

  rule(
    "length",
    20, 20,
    length >= 25 && length <= 100,
    `${length} characters (ideal 25-100)`,
    length < 25
      ? "Hook is very short; add the concrete payoff or the audience."
      : "Hook is long; the feed truncates — front-load the point.",
  );
  rule(
    "specific-number",
    15, 15,
    /[0-9٠-٩]/u.test(text),
    "contains a number",
    "A specific number (3 أخطاء، 40٪، 5 دقائق) makes the promise concrete.",
  );
  rule(
    "question-or-tension",
    15, 15,
    /[؟?]/u.test(text) || CURIOSITY_WORDS.some((word) => lower.includes(word)),
    "question or curiosity word",
    "Open a loop: a question, or words like لماذا/كيف/خطأ.",
  );
  rule(
    "reader-addressed",
    10, 10,
    /(^|\s)(أنت|لك|عندك|your|you)(\s|$|[؟?.,،])/iu.test(text),
    "speaks to the reader",
    "Address the reader directly (أنت / your) instead of announcing.",
  );
  rule(
    "concrete-topic",
    15, 15,
    splitWords(text).length >= 5,
    `${splitWords(text).length} words`,
    "Name the actual topic/tool; vague hooks get scrolled past.",
  );
  const weakOpening = WEAK_OPENINGS.find((opening) => lower.startsWith(opening));
  rule(
    "strong-opening",
    15, 15,
    !weakOpening,
    weakOpening ? `starts with «${weakOpening}»` : "no weak announcement opening",
    "Drop the announcement («اليوم سأتحدث…») and start with the insight itself.",
  );
  const shouty = /[!؟?]{3,}/u.test(text) || (text.match(/[A-Z]/gu) ?? []).length > 12;
  rule(
    "no-clickbait-noise",
    10, 10,
    !shouty,
    shouty ? "excess punctuation or shouting caps" : "clean punctuation",
    "Remove stacked punctuation / ALL CAPS; it reads as clickbait.",
  );

  const score = breakdown.reduce((sum, entry) => sum + entry.points, 0);
  return {
    hook: text,
    score,
    grade: score >= 85 ? "A" : score >= 70 ? "B" : score >= 55 ? "C" : score >= 40 ? "D" : "F",
    breakdown,
    suggestions,
  };
}
