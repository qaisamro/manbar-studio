/**
 * Render one post for every platform:  node examples/generate.mjs
 */
import { readFileSync } from "node:fs";

import {
  adherence,
  analyzeReadability,
  formatAll,
  planCalendar,
  scoreHook,
} from "../src/index.js";

const post = JSON.parse(readFileSync(new URL("./post.json", import.meta.url), "utf8"));
const all = formatAll(post);

const line = (title) => console.log(`\n${"=".repeat(12)} ${title} ${"=".repeat(12)}`);

line(`LinkedIn (${all.linkedin.characterCount}/${all.linkedin.limit})`);
console.log(all.linkedin.text);

line(`X thread (${all.x.posts.length} posts)`);
for (const entry of all.x.posts) console.log(`\n${entry.text}`);

line(`Instagram (${all.instagram.characterCount}/${all.instagram.limit})`);
console.log(all.instagram.text);

line(`dev.to Markdown -> ${all.devto.filename}`);
console.log(all.devto.markdown);

const hook = scoreHook(post.hook);
line(`Hook score: ${hook.score}/100 (${hook.grade})`);
for (const entry of hook.breakdown) {
  console.log(`${entry.passed ? "✓" : "✗"} ${entry.rule}: ${entry.points}/${entry.max} — ${entry.detail}`);
}

const readability = analyzeReadability(post);
line(`Readability: ${readability.score}/100 (${readability.grade})`);
console.log(readability.metrics);
for (const issue of readability.issues) console.log(`- [${issue.severity}] ${issue.message}`);

const slots = planCalendar({
  startDate: "2027-01-04",
  weeks: 2,
  days: [1, 3, 5],
  topics: ["أداء", "أمان", "تجربة مستخدم"],
  platforms: ["linkedin", "x", "instagram"],
});
line("Two-week calendar (Mon/Wed/Fri 19:00)");
for (const slot of slots) console.log(`${slot.date} ${slot.time}  ${slot.platform.padEnd(10)} ${slot.topic}`);
console.log(adherence(slots, [{ date: "2027-01-04" }, { date: "2027-01-06" }], "2027-01-08"));
