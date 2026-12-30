/**
 * The content model: one canonical post that every formatter renders.
 *
 * A post is plain data:
 * {
 *   title: string,                 // required
 *   hook?: string,                 // opening line; defaults to title
 *   body: string,                  // required, blank-line paragraphs
 *   codeSnippets?: [{ language?, code, caption? }],
 *   tags?: string[],
 *   url?: string,                  // canonical link
 *   language?: "ar" | "en" | "mixed",
 *   coverImage?: string,
 *   series?: string,
 * }
 */

import { detectDirection } from "./text.js";

function requireString(value, field) {
  if (typeof value !== "string" || !value.trim()) {
    throw new TypeError(`post.${field} must be a non-empty string`);
  }
  return value.trim();
}

function normalizeTags(tags) {
  if (tags == null) return [];
  if (!Array.isArray(tags)) throw new TypeError("post.tags must be an array of strings");
  const seen = new Set();
  const normalized = [];
  for (const tag of tags) {
    if (typeof tag !== "string") throw new TypeError("post.tags must contain only strings");
    const value = tag.trim().replace(/^#+/u, "");
    const key = value.toLowerCase();
    if (value && !seen.has(key)) {
      seen.add(key);
      normalized.push(value);
    }
  }
  return normalized;
}

function normalizeSnippets(snippets) {
  if (snippets == null) return [];
  if (!Array.isArray(snippets)) {
    throw new TypeError("post.codeSnippets must be an array");
  }
  return snippets.map((snippet, index) => {
    if (!snippet || typeof snippet.code !== "string" || !snippet.code.trim()) {
      throw new TypeError(`post.codeSnippets[${index}].code must be a non-empty string`);
    }
    return {
      language: typeof snippet.language === "string" ? snippet.language.trim() : "",
      code: snippet.code.replace(/\s+$/u, ""),
      caption: typeof snippet.caption === "string" ? snippet.caption.trim() : "",
    };
  });
}

/**
 * Validate and normalize a post. Returns a new object; the input is
 * never mutated. Throws TypeError with the offending field on bad input.
 */
export function createPost(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new TypeError("post must be an object");
  }

  const title = requireString(input.title, "title");
  const body = requireString(input.body, "body").replace(/\r\n?/g, "\n");

  let url = "";
  if (input.url != null && String(input.url).trim()) {
    url = String(input.url).trim();
    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      throw new TypeError("post.url must be a valid absolute URL");
    }
    if (!/^https?:$/u.test(parsed.protocol)) {
      throw new TypeError("post.url must use http or https");
    }
  }

  const language =
    input.language === "ar" || input.language === "en" || input.language === "mixed"
      ? input.language
      : detectDirection(`${title}\n${body}`) === "rtl"
        ? "ar"
        : "en";

  return {
    title,
    hook: typeof input.hook === "string" && input.hook.trim() ? input.hook.trim() : title,
    body,
    codeSnippets: normalizeSnippets(input.codeSnippets),
    tags: normalizeTags(input.tags),
    url,
    language,
    direction: language === "en" ? "ltr" : "rtl",
    coverImage:
      typeof input.coverImage === "string" ? input.coverImage.trim() : "",
    series: typeof input.series === "string" ? input.series.trim() : "",
  };
}
