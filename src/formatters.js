/**
 * Platform formatters: one canonical post in, platform-ready text out.
 * Every formatter returns the text plus measurements and warnings, and
 * never silently truncates content.
 */

import { createPost } from "./model.js";
import {
  countGraphemes,
  countXCharacters,
  slugify,
  splitParagraphs,
  splitSentences,
  suggestHashtags,
} from "./text.js";

/** Re-chunk paragraphs so none exceeds maxChars graphemes (sentence aware). */
export function shortParagraphs(body, maxChars = 280) {
  const chunks = [];
  for (const paragraph of splitParagraphs(body)) {
    if (countGraphemes(paragraph) <= maxChars) {
      chunks.push(paragraph);
      continue;
    }
    let current = "";
    for (const sentence of splitSentences(paragraph)) {
      const candidate = current ? `${current} ${sentence}` : sentence;
      if (current && countGraphemes(candidate) > maxChars) {
        chunks.push(current);
        current = sentence;
      } else {
        current = candidate;
      }
    }
    if (current) chunks.push(current);
  }
  return chunks;
}

/**
 * LinkedIn: hook line, airy short paragraphs, first code snippet inline,
 * canonical link, then a hashtag line. Default limit 3,000 characters.
 */
export function formatLinkedIn(input, options = {}) {
  const post = createPost(input);
  const {
    limit = 3000,
    maxParagraphChars = 280,
    hashtagLimit = 5,
    includeCode = true,
  } = options;

  const hashtags = suggestHashtags(post.tags, hashtagLimit);
  const parts = [post.hook, ...shortParagraphs(post.body, maxParagraphChars)];

  if (includeCode && post.codeSnippets.length > 0) {
    const snippet = post.codeSnippets[0];
    parts.push(snippet.caption ? `${snippet.caption}\n${snippet.code}` : snippet.code);
  }
  if (post.url) parts.push(post.url);
  if (hashtags.length) parts.push(hashtags.join(" "));

  const text = parts.join("\n\n");
  const characterCount = countGraphemes(text);
  const warnings = [];
  if (characterCount > limit) {
    warnings.push(
      `LinkedIn text is ${characterCount} characters, over the ${limit} limit; shorten the body or drop the code snippet.`,
    );
  }
  if (post.codeSnippets.length > 1) {
    warnings.push(
      `Only the first of ${post.codeSnippets.length} code snippets is included; LinkedIn posts read better with one.`,
    );
  }
  if (hashtags.length === 0) {
    warnings.push("No hashtags: add tags to the post to improve discoverability.");
  }

  return { platform: "linkedin", text, characterCount, limit, withinLimit: characterCount <= limit, hashtags, warnings };
}

/** Atomic units for threading: hook, sentences, code blocks, link. */
function threadUnits(post) {
  const units = [{ kind: "hook", text: post.hook }];
  for (const paragraph of splitParagraphs(post.body)) {
    for (const sentence of splitSentences(paragraph)) {
      units.push({ kind: "sentence", text: sentence });
    }
  }
  for (const snippet of post.codeSnippets) {
    const fence = `\`\`\`${snippet.language}\n${snippet.code}\n\`\`\``;
    units.push({
      kind: "code",
      text: snippet.caption ? `${snippet.caption}\n${fence}` : fence,
    });
  }
  if (post.url) units.push({ kind: "url", text: post.url });
  return units;
}

/** Split an over-long sentence by words; URLs stay whole. */
function splitLongSentence(text, budget) {
  const pieces = [];
  let current = "";
  for (const word of text.split(/\s+/u).filter(Boolean)) {
    const candidate = current ? `${current} ${word}` : word;
    if (current && countXCharacters(candidate) > budget) {
      pieces.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) pieces.push(current);
  return pieces;
}

/**
 * X/Twitter thread: numbered posts "… (2/5)" within the limit
 * (URLs weigh 23). Code blocks and URLs are never split; a code block
 * that alone exceeds the limit gets its own post plus a warning.
 */
export function splitThread(input, options = {}) {
  const post = createPost(input);
  const { limit = 280, hashtagLimit = 3 } = options;
  const hashtags = suggestHashtags(post.tags, hashtagLimit);
  const warnings = [];

  // Expand units so every packable piece fits a post on its own.
  const reserve = 8; // room for " (12/12)"
  const pieces = [];
  for (const unit of threadUnits(post)) {
    if (unit.kind === "code" || unit.kind === "url") {
      pieces.push(unit);
      if (countXCharacters(unit.text) + reserve > limit) {
        warnings.push(
          unit.kind === "code"
            ? "A code block exceeds the post limit and was kept whole in its own post; consider linking to a gist instead."
            : "The link alone exceeds the post limit and was kept whole.",
        );
      }
    } else if (countXCharacters(unit.text) + reserve <= limit) {
      pieces.push(unit);
    } else {
      for (const part of splitLongSentence(unit.text, limit - reserve)) {
        pieces.push({ kind: "sentence", text: part });
      }
    }
  }
  if (hashtags.length) pieces.push({ kind: "hashtags", text: hashtags.join(" ") });

  // Greedy pack; numbering width depends on the total, so iterate to a
  // fixed point (at most a few passes as totals cross 9 -> 10 etc.).
  let total = 1;
  let packed = [];
  for (let pass = 0; pass < 5; pass += 1) {
    packed = [];
    let current = [];
    const fits = (candidate, index) => {
      const suffix = ` (${index}/${total})`;
      return countXCharacters(candidate.join("\n\n") + suffix) <= limit;
    };
    for (const piece of pieces) {
      const candidate = [...current, piece.text];
      if (current.length && !fits(candidate, packed.length + 1)) {
        packed.push(current);
        current = [piece.text];
      } else {
        current = candidate;
      }
    }
    if (current.length) packed.push(current);
    if (packed.length === total) break;
    total = packed.length;
  }

  const posts = packed.map((group, index) => {
    const text = `${group.join("\n\n")} (${index + 1}/${packed.length})`;
    return {
      index: index + 1,
      total: packed.length,
      text,
      characterCount: countXCharacters(text),
      withinLimit: countXCharacters(text) <= limit,
    };
  });

  return { platform: "x", posts, limit, hashtags, warnings };
}

/**
 * Instagram caption: title line, readable line breaks, a dotted spacer,
 * then the hashtag block. Code is replaced by a pointer to the link
 * (captions cannot render code). Emoji-light: one optional marker.
 */
export function formatInstagram(input, options = {}) {
  const post = createPost(input);
  const { limit = 2200, hashtagLimit = 15, marker = "📌" } = options;
  const hashtags = suggestHashtags(post.tags, Math.min(hashtagLimit, 30));
  const warnings = [];

  const parts = [`${marker ? `${marker} ` : ""}${post.title}`];
  parts.push(...shortParagraphs(post.body, 220));

  if (post.codeSnippets.length > 0) {
    warnings.push("Code snippets are not rendered in Instagram captions; a pointer line was added instead.");
    parts.push(
      post.language === "en"
        ? "Full code and explanation at the link in bio."
        : "الكود كامل والشرح في الرابط في البايو.",
    );
  }
  if (post.url) parts.push(post.url);
  if (hashtags.length) parts.push(`.\n.\n.\n${hashtags.join(" ")}`);

  const text = parts.join("\n\n");
  const characterCount = countGraphemes(text);
  if (characterCount > limit) {
    warnings.push(`Caption is ${characterCount} characters, over the ${limit} limit.`);
  }
  if (hashtags.length > 30) warnings.push("Instagram allows at most 30 hashtags.");

  return { platform: "instagram", text, characterCount, limit, withinLimit: characterCount <= limit, hashtags, warnings };
}

function yamlString(value) {
  return `"${String(value).replace(/\\/gu, "\\\\").replace(/"/gu, '\\"')}"`;
}

/**
 * Markdown export with YAML front matter for dev.to or Hashnode.
 * dev.to takes at most 4 comma-separated tags; Hashnode gets a YAML list.
 */
export function exportMarkdown(input, options = {}) {
  const post = createPost(input);
  const {
    platform = "devto",
    published = false,
    canonicalUrl = post.url,
    description = "",
  } = options;
  if (platform !== "devto" && platform !== "hashnode") {
    throw new TypeError('platform must be "devto" or "hashnode"');
  }

  const warnings = [];
  const frontMatter = ["---", `title: ${yamlString(post.title)}`];
  if (platform === "devto") {
    frontMatter.push(`published: ${published ? "true" : "false"}`);
    if (post.tags.length) {
      if (post.tags.length > 4) {
        warnings.push(`dev.to allows at most 4 tags; kept the first 4 of ${post.tags.length}.`);
      }
      frontMatter.push(`tags: ${post.tags.slice(0, 4).join(", ")}`);
    }
    if (post.series) frontMatter.push(`series: ${yamlString(post.series)}`);
  } else {
    if (post.tags.length) {
      frontMatter.push("tags:");
      for (const tag of post.tags) frontMatter.push(`  - ${yamlString(tag)}`);
    }
  }
  if (description) frontMatter.push(`description: ${yamlString(description)}`);
  if (canonicalUrl) frontMatter.push(`canonical_url: ${yamlString(canonicalUrl)}`);
  if (post.coverImage) frontMatter.push(`cover_image: ${yamlString(post.coverImage)}`);
  frontMatter.push("---", "");

  const bodyParts = [...splitParagraphs(post.body)];
  for (const snippet of post.codeSnippets) {
    const fence = `\`\`\`${snippet.language}\n${snippet.code}\n\`\`\``;
    bodyParts.push(snippet.caption ? `${snippet.caption}\n\n${fence}` : fence);
  }

  const markdown = `${frontMatter.join("\n")}${bodyParts.join("\n\n")}\n`;
  return {
    platform,
    markdown,
    filename: `${slugify(post.title) || "post"}.md`,
    characterCount: countGraphemes(markdown),
    warnings,
  };
}

/** Render every platform at once. */
export function formatAll(input, options = {}) {
  const post = createPost(input);
  return {
    post,
    linkedin: formatLinkedIn(post, options.linkedin),
    x: splitThread(post, options.x),
    instagram: formatInstagram(post, options.instagram),
    devto: exportMarkdown(post, { ...options.markdown, platform: "devto" }),
    hashnode: exportMarkdown(post, { ...options.markdown, platform: "hashnode" }),
  };
}
