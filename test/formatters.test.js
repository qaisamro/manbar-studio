import assert from "node:assert/strict";
import test from "node:test";

import {
  createPost,
  exportMarkdown,
  formatAll,
  formatInstagram,
  formatLinkedIn,
  splitThread,
} from "../src/index.js";

const post = {
  title: "3 أخطاء تبطئ تطبيق React عندك",
  hook: "تطبيقك بطيء؟ غالباً السبب واحد من 3 أخطاء بسيطة.",
  body: [
    "أول خطأ هو إعادة التصيير بدون داعٍ. كل تغيير صغير في الحالة يعيد رسم الشجرة كاملة، والمستخدم يشعر بالبطء فوراً.",
    "الحل أن تقيس قبل أن تحسّن. افتح أدوات المتصفح، سجّل جلسة قصيرة، وانظر أين يضيع الوقت فعلاً بدل التخمين.",
    "الخطأ الثاني تحميل كل شيء دفعة واحدة. قسّم الحزمة وحمّل الصفحات عند الحاجة فقط، وستلاحظ فرقاً واضحاً في أول تحميل.",
  ].join("\n\n"),
  codeSnippets: [
    {
      language: "jsx",
      caption: "مثال سريع:",
      code: "const Row = memo(function Row({ item }) {\n  return <li>{item.name}</li>;\n});",
    },
  ],
  tags: ["react", "web dev", "برمجة", "أداء", "javascript", "frontend"],
  url: "https://example.com/react-performance",
};

test("createPost normalizes tags, hook and language", () => {
  const created = createPost({ title: "عنوان", body: "نص", tags: ["#React", "react", " ويب "] });
  assert.deepEqual(created.tags, ["React", "ويب"]);
  assert.equal(created.hook, "عنوان");
  assert.equal(created.language, "ar");
  assert.equal(created.direction, "rtl");
});

test("createPost rejects missing title/body and bad urls", () => {
  assert.throws(() => createPost({ body: "x" }), /title/);
  assert.throws(() => createPost({ title: "x" }), /body/);
  assert.throws(() => createPost({ title: "x", body: "y", url: "not a url" }), /url/);
  assert.throws(() => createPost({ title: "x", body: "y", codeSnippets: [{}] }), /code/);
});

test("formatLinkedIn starts with the hook and ends with hashtags", () => {
  const result = formatLinkedIn(post);
  assert.ok(result.text.startsWith(post.hook));
  assert.ok(result.text.includes("#React"));
  assert.ok(result.text.includes("#برمجة"));
  assert.ok(result.text.includes(post.url));
  assert.equal(result.withinLimit, true);
  assert.ok(result.characterCount <= 3000);
});

test("formatLinkedIn warns instead of truncating over the limit", () => {
  const result = formatLinkedIn(post, { limit: 100 });
  assert.equal(result.withinLimit, false);
  assert.ok(result.warnings.some((warning) => warning.includes("over the 100 limit")));
  assert.ok(result.text.length > 100);
});

test("splitThread numbers posts and respects the limit", () => {
  const { posts } = splitThread(post);
  assert.ok(posts.length >= 2);
  posts.forEach((entry, index) => {
    assert.ok(entry.text.endsWith(`(${index + 1}/${posts.length})`));
    assert.ok(entry.characterCount <= 280, `post ${index + 1} too long: ${entry.characterCount}`);
  });
});

test("splitThread never splits a code block", () => {
  const { posts } = splitThread(post);
  const withCode = posts.filter((entry) => entry.text.includes("memo(function Row"));
  assert.equal(withCode.length, 1);
  assert.ok(withCode[0].text.includes("```jsx"));
  assert.ok(withCode[0].text.includes("});"));
});

test("splitThread keeps URLs whole and weighs them as 23", () => {
  const longUrl = `https://example.com/${"very-long-path/".repeat(12)}article`;
  const { posts } = splitThread({ ...post, url: longUrl, codeSnippets: [] });
  assert.ok(posts.some((entry) => entry.text.includes(longUrl)));
  assert.ok(posts.every((entry) => entry.withinLimit));
});

test("splitThread warns when a code block alone exceeds the limit", () => {
  const bigCode = Array.from({ length: 30 }, (_, i) => `console.log(${i});`).join("\n");
  const result = splitThread({ ...post, codeSnippets: [{ language: "js", code: bigCode }] });
  assert.ok(result.warnings.some((warning) => warning.includes("code block exceeds")));
  assert.ok(result.posts.some((entry) => entry.text.includes(bigCode)));
});

test("formatInstagram builds a hashtag block and drops raw code", () => {
  const result = formatInstagram(post);
  assert.ok(result.text.startsWith("📌 "));
  assert.ok(result.text.includes(".\n.\n.\n#React"));
  assert.ok(!result.text.includes("memo(function"));
  assert.ok(result.warnings.some((warning) => warning.includes("not rendered")));
});

test("exportMarkdown devto front matter caps tags at four", () => {
  const result = exportMarkdown(post, { platform: "devto", published: true });
  assert.ok(result.markdown.startsWith("---\n"));
  assert.ok(result.markdown.includes("published: true"));
  assert.ok(result.markdown.includes("tags: react, web dev, برمجة, أداء"));
  assert.ok(result.markdown.includes("canonical_url:"));
  assert.ok(result.markdown.includes("```jsx"));
  assert.ok(result.warnings.some((warning) => warning.includes("at most 4 tags")));
  assert.ok(result.filename.endsWith(".md"));
});

test("exportMarkdown hashnode uses a YAML tag list", () => {
  const result = exportMarkdown(post, { platform: "hashnode" });
  assert.ok(result.markdown.includes('tags:\n  - "react"'));
  assert.throws(() => exportMarkdown(post, { platform: "medium" }), /platform/);
});

test("formatAll renders every platform from one post", () => {
  const all = formatAll(post);
  for (const key of ["linkedin", "x", "instagram", "devto", "hashnode"]) {
    assert.ok(all[key], `missing ${key}`);
  }
  assert.equal(all.post.title, post.title);
});
