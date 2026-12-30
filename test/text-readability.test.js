import assert from "node:assert/strict";
import test from "node:test";

import {
  analyzeDigits,
  analyzeReadability,
  countGraphemes,
  countXCharacters,
  scoreHook,
  slugify,
  splitSentences,
  suggestHashtags,
  toHashtag,
  toLatinDigits,
} from "../src/index.js";

test("countGraphemes counts Arabic diacritics as one character", () => {
  // ب + fatha, س + sukun, م = 3 graphemes, 5 code units
  assert.equal(countGraphemes("بَسْم"), 3);
  assert.equal(countGraphemes("مرحبا"), 5);
  assert.equal(countGraphemes("👨‍💻"), 1); // ZWJ sequence
  assert.equal(countGraphemes(""), 0);
});

test("countXCharacters weighs URLs as 23", () => {
  assert.equal(countXCharacters("شوف https://example.com/a/very/long/path/here الآن"), 3 + 1 + 23 + 1 + 4);
});

test("splitSentences handles Arabic punctuation and protects URLs", () => {
  const sentences = splitSentences("هل جرّبت هذا؟ نعم! التفاصيل هنا https://example.com/a.b وكانت النتيجة ممتازة.");
  assert.equal(sentences.length, 3);
  assert.ok(sentences[2].includes("https://example.com/a.b"));
});

test("toHashtag converts Latin and Arabic tags", () => {
  assert.equal(toHashtag("web dev"), "#WebDev");
  assert.equal(toHashtag("node.js"), "#NodeJs");
  assert.equal(toHashtag("#react"), "#React");
  assert.equal(toHashtag("برمجة ويب"), "#برمجة_ويب");
  assert.equal(toHashtag("!!!"), "");
});

test("suggestHashtags dedupes and limits", () => {
  assert.deepEqual(suggestHashtags(["react", "React", "css", "html"], 2), ["#React", "#Css"]);
});

test("slugify keeps Arabic and strips punctuation", () => {
  assert.equal(slugify("3 أخطاء في React!"), "3-أخطاء-في-react");
});

test("analyzeDigits detects mixed digit systems", () => {
  assert.equal(analyzeDigits("عندي 3 مشاريع و٥ أفكار").mixed, true);
  assert.equal(analyzeDigits("عندي 3 مشاريع").dominant, "latin");
  assert.equal(toLatinDigits("العدد ٤٢"), "العدد 42");
});

test("analyzeReadability rewards short clear Arabic", () => {
  const result = analyzeReadability(
    "قس قبل أن تحسّن. افتح أدوات المتصفح وسجّل جلسة قصيرة. انظر أين يضيع الوقت. أصلح السبب الأكبر أولاً. ثم قس مرة ثانية وقارن النتيجة.",
  );
  assert.ok(result.score >= 85, `score was ${result.score}`);
  assert.equal(result.metrics.sentences, 5);
});

test("analyzeReadability flags long sentences, weak phrases and mixed digits", () => {
  const longSentence = `في الحقيقة ${"كلمة ".repeat(30).trim()} 3 و٥.`;
  const result = analyzeReadability(longSentence);
  const codes = result.issues.map((issue) => issue.code);
  assert.ok(codes.includes("long-sentences"));
  assert.ok(codes.includes("weak-phrases"));
  assert.ok(codes.includes("mixed-digits"));
  assert.ok(result.score < 80);
});

test("scoreHook rewards a specific numbered question hook", () => {
  const result = scoreHook("لماذا يبطئ تطبيقك؟ 3 أخطاء تفعلها أنت كل يوم");
  assert.ok(result.score >= 85, `score was ${result.score}`);
  assert.ok(result.breakdown.every((entry) => entry.max > 0));
});

test("scoreHook penalizes weak announcement openings", () => {
  const result = scoreHook("اليوم سأتحدث عن موضوع مهم");
  assert.ok(result.score < 55, `score was ${result.score}`);
  assert.ok(result.suggestions.length >= 2);
  const opening = result.breakdown.find((entry) => entry.rule === "strong-opening");
  assert.equal(opening.passed, false);
});
