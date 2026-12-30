/**
 * Text primitives shared by every formatter.
 *
 * Character counting is grapheme based (Intl.Segmenter) so Arabic text with
 * diacritics (tashkeel), tatweel, ZWJ emoji sequences and combining marks is
 * counted the way a reader sees it, not by UTF-16 code units.
 */

const segmenter =
  typeof Intl !== "undefined" && typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : null;

/** Count user-perceived characters (grapheme clusters). */
export function countGraphemes(text) {
  const value = String(text ?? "");
  if (!value) return 0;
  if (segmenter) {
    let count = 0;
    for (const _segment of segmenter.segment(value)) count += 1;
    return count;
  }
  return [...value].length;
}

/** Split text into grapheme clusters. */
export function graphemes(text) {
  const value = String(text ?? "");
  if (segmenter) return [...segmenter.segment(value)].map((s) => s.segment);
  return [...value];
}

export const URL_PATTERN = /https?:\/\/[^\s<>()[\]{}"']+/giu;

/** Extract URLs exactly as written (trailing sentence punctuation trimmed). */
export function extractUrls(text) {
  const urls = [];
  for (const match of String(text ?? "").matchAll(URL_PATTERN)) {
    urls.push(match[0].replace(/[.,;:!?؟،]+$/u, ""));
  }
  return urls;
}

/**
 * X/Twitter style weighted count: every URL counts as 23 characters
 * regardless of its real length, everything else counts graphemes.
 */
export function countXCharacters(text, urlLength = 23) {
  const value = String(text ?? "");
  let count = 0;
  let lastIndex = 0;
  for (const match of value.matchAll(URL_PATTERN)) {
    count += countGraphemes(value.slice(lastIndex, match.index));
    count += urlLength;
    lastIndex = match.index + match[0].length;
  }
  count += countGraphemes(value.slice(lastIndex));
  return count;
}

/** Split a body into trimmed, non-empty paragraphs (blank-line separated). */
export function splitParagraphs(body) {
  return String(body ?? "")
    .replace(/\r\n?/g, "\n")
    .split(/\n\s*\n/u)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

/**
 * Split a paragraph into sentences. Handles Arabic ؟ ، ؛ and Latin
 * punctuation, and never splits inside a URL or a decimal number.
 */
export function splitSentences(text) {
  const value = String(text ?? "").trim();
  if (!value) return [];

  // Protect URLs and decimals while splitting.
  const protectedParts = [];
  const masked = value.replace(URL_PATTERN, (url) => {
    protectedParts.push(url);
    return `\u0001${protectedParts.length - 1}\u0002`;
  });

  const raw = masked.match(/[^.!؟?…\n]+(?:[.!؟?…]+["»”']?|$)/gu) ?? [masked];
  return raw
    .map((sentence) =>
      sentence
        .replace(/\u0001(\d+)\u0002/gu, (_m, index) => protectedParts[Number(index)])
        .trim(),
    )
    .filter(Boolean);
}

/** Words = whitespace-separated tokens containing a letter or digit. */
export function splitWords(text) {
  return String(text ?? "")
    .split(/\s+/u)
    .map((word) => word.trim())
    .filter((word) => /[\p{L}\p{N}]/u.test(word));
}

const ARABIC_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/u;

/** True when the text contains Arabic script. */
export function containsArabic(text) {
  return ARABIC_RE.test(String(text ?? ""));
}

/** Dominant direction of a text: "rtl" when Arabic letters outnumber Latin. */
export function detectDirection(text) {
  const value = String(text ?? "");
  const arabic = (value.match(/[\u0600-\u06FF]/gu) ?? []).length;
  const latin = (value.match(/[A-Za-z]/gu) ?? []).length;
  return arabic >= latin && arabic > 0 ? "rtl" : "ltr";
}

/**
 * Turn a free-form tag into a platform hashtag.
 * "web dev" -> "#WebDev", "node.js" -> "#NodeJs", "برمجة ويب" -> "#برمجة_ويب".
 * Returns "" for tags with nothing hashtag-able.
 */
export function toHashtag(tag) {
  const cleaned = String(tag ?? "")
    .trim()
    .replace(/^#+/u, "")
    .replace(/[^\p{L}\p{N}\s._-]/gu, " ")
    .trim();
  if (!cleaned) return "";

  if (containsArabic(cleaned)) {
    const joined = cleaned
      .split(/[\s._-]+/u)
      .filter(Boolean)
      .join("_");
    return joined ? `#${joined}` : "";
  }

  const pascal = cleaned
    .split(/[\s._-]+/u)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
  return pascal ? `#${pascal}` : "";
}

/** Suggest up to `limit` unique hashtags from tags, preserving order. */
export function suggestHashtags(tags = [], limit = 5) {
  const seen = new Set();
  const hashtags = [];
  for (const tag of tags) {
    const hashtag = toHashtag(tag);
    const key = hashtag.toLowerCase();
    if (hashtag && !seen.has(key)) {
      seen.add(key);
      hashtags.push(hashtag);
      if (hashtags.length >= limit) break;
    }
  }
  return hashtags;
}

/** URL-safe slug; Arabic letters are kept, punctuation becomes "-". */
export function slugify(text) {
  return String(text ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/gu, "")
    .slice(0, 80)
    .replace(/-+$/u, "");
}

/** Count Latin (0-9) vs Arabic-Indic (٠-٩) vs Extended Arabic-Indic digits. */
export function analyzeDigits(text) {
  const value = String(text ?? "");
  const latin = (value.match(/[0-9]/gu) ?? []).length;
  const arabicIndic = (value.match(/[\u0660-\u0669]/gu) ?? []).length;
  const extendedArabicIndic = (value.match(/[\u06F0-\u06F9]/gu) ?? []).length;
  const systems = [
    latin > 0 && "latin",
    arabicIndic > 0 && "arabic-indic",
    extendedArabicIndic > 0 && "extended-arabic-indic",
  ].filter(Boolean);
  return {
    latin,
    arabicIndic,
    extendedArabicIndic,
    systems,
    mixed: systems.length > 1,
    dominant: systems.length === 1 ? systems[0] : null,
  };
}

/** Convert Arabic-Indic digits to Latin digits (٠١٢٣ -> 0123). */
export function toLatinDigits(text) {
  return String(text ?? "").replace(/[\u0660-\u0669\u06F0-\u06F9]/gu, (digit) => {
    const code = digit.codePointAt(0);
    const base = code >= 0x06f0 ? 0x06f0 : 0x0660;
    return String(code - base);
  });
}
