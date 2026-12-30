/**
 * manbar-studio — منبر
 * Turn one Arabic/English technical post into platform-ready versions:
 * LinkedIn, X threads, Instagram captions and dev.to/Hashnode Markdown,
 * with Arabic readability checks, a transparent hook scorer and a
 * content calendar planner. Zero dependencies.
 */

export { createPost } from "./model.js";
export {
  exportMarkdown,
  formatAll,
  formatInstagram,
  formatLinkedIn,
  shortParagraphs,
  splitThread,
} from "./formatters.js";
export {
  PASSIVE_MARKERS,
  WEAK_PHRASES,
  analyzeReadability,
  scoreHook,
} from "./readability.js";
export {
  adherence,
  currentStreak,
  longestStreak,
  planCalendar,
  slotStreak,
} from "./calendar.js";
export {
  analyzeDigits,
  containsArabic,
  countGraphemes,
  countXCharacters,
  detectDirection,
  extractUrls,
  graphemes,
  slugify,
  splitParagraphs,
  splitSentences,
  splitWords,
  suggestHashtags,
  toHashtag,
  toLatinDigits,
} from "./text.js";
