# Manbar Studio — منبر

[![CI](https://github.com/qaisamro/manbar-studio/actions/workflows/ci.yml/badge.svg)](https://github.com/qaisamro/manbar-studio/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-teal.svg)](LICENSE)
![Zero dependencies](https://img.shields.io/badge/dependencies-0-blue.svg)

![Manbar Studio](docs/demo.svg)

**Write one Arabic/English technical post. Publish it everywhere.**

Manbar Studio turns a single canonical post — title, hook, body, code
snippets, tags — into platform-ready versions for **LinkedIn**, **X
(Twitter) threads**, **Instagram captions** and **dev.to / Hashnode
Markdown**, then tells you how readable the Arabic is and how strong
your hook is, with every scoring rule shown. A small content-calendar
planner keeps the streak going.

[العربية](README.ar.md) · [Live demo](https://qaisamro.github.io/manbar-studio/demo/) · Zero dependencies · Node ≥ 18 · ESM + TypeScript declarations

## Why

Technical writers in Arabic reformat the same post four times by hand:
shorten paragraphs for LinkedIn, split a thread without breaking code
blocks, rebuild a hashtag block for Instagram, rewrite front matter for
dev.to. Manbar does that formatting deterministically — and because
Arabic character counting is grapheme-based, diacritics and ZWJ emoji
are counted the way readers (and platforms) see them.

## Features

- **Content model** — validated post object (`title`, `hook`, `body`,
  `codeSnippets`, `tags`, `url`, `series`…), language/direction detection.
- **LinkedIn formatter** — hook line, airy short paragraphs, first code
  snippet inline, hashtag suggestions from tags, 3,000-character check.
- **X thread splitter** — numbered posts `(2/5)` within 280 characters,
  URLs weighed as 23, **code blocks and URLs never split**; an oversized
  code block gets its own post plus a warning instead of silent damage.
- **Instagram captions** — readable line breaks, dotted spacer, hashtag
  block (≤ 30), code replaced by a "link in bio" pointer, emoji-light.
- **Markdown export** — dev.to front matter (tags capped at 4, series,
  canonical URL, cover image) and Hashnode YAML tag lists, Arabic-safe
  filenames via `slugify`.
- **Arabic readability checks** — sentence length, long-sentence flags,
  weak/filler phrase list, passive-voice markers (يتم/تمّ/يُستخدم),
  Latin vs Arabic-Indic digit consistency, 0–100 score with issues.
- **Transparent hook scorer** — seven named rules (length, number,
  curiosity, reader addressed, concrete topic, strong opening, no
  clickbait noise), each reported with points and a suggestion.
- **Content calendar** — weekly slots (e.g. Mon/Wed/Fri 19:00), topic and
  platform rotation, day streaks, slot streaks and adherence percent.
- **Grapheme-aware counting** — `Intl.Segmenter` based, so بَسْم counts
  as 3 characters, not 5 code units.

## Quick start

```js
import { formatAll, scoreHook, analyzeReadability } from "manbar-studio";

const post = {
  title: "3 أخطاء تبطئ تطبيق React عندك",
  hook: "تطبيقك بطيء؟ غالباً السبب واحد من 3 أخطاء بسيطة.",
  body: "أول خطأ هو إعادة التصيير بدون داعٍ…\n\nالحل أن تقيس قبل أن تحسّن…",
  codeSnippets: [{ language: "jsx", code: "const Row = memo(RowView);" }],
  tags: ["react", "web dev", "برمجة", "أداء"],
  url: "https://example.com/react-performance",
};

const all = formatAll(post);
console.log(all.linkedin.text);          // ready to paste
console.log(all.x.posts.map(p => p.text)); // numbered thread
console.log(all.instagram.hashtags);     // ["#React", "#WebDev", "#برمجة", "#أداء"]
console.log(all.devto.markdown);         // front matter + body
console.log(scoreHook(post.hook).score); // e.g. 100
console.log(analyzeReadability(post).issues);
```

Every formatter returns `{ text, characterCount, limit, withinLimit,
hashtags, warnings }` — content is **never silently truncated**; if
something exceeds a platform limit you get a warning explaining what
to shorten.

## Calendar & streaks

```js
import { planCalendar, adherence, slotStreak } from "manbar-studio";

const slots = planCalendar({
  startDate: "2027-01-04", weeks: 4, days: [1, 3, 5], // Mon/Wed/Fri
  topics: ["أداء", "أمان", "تجربة مستخدم"],
  platforms: ["linkedin", "x", "instagram"],
  time: "19:00",
});
adherence(slots, [{ date: "2027-01-04" }], "2027-01-08");
// { due: 3, published: 1, missed: 2, percent: 33, nextSlot: {…} }
```

## Demo & example

- `demo/index.html` — polished RTL Arabic demo, fully self-contained;
  open it in a browser or run `npm run demo`.
- `npm run example` — renders [`examples/post.json`](examples/post.json)
  for every platform and prints hook/readability/calendar reports.

## API

| Function | Purpose |
|---|---|
| `createPost(input)` | Validate + normalize a post |
| `formatLinkedIn(post, options?)` | LinkedIn-ready text |
| `splitThread(post, options?)` | Numbered X thread |
| `formatInstagram(post, options?)` | Instagram caption |
| `exportMarkdown(post, { platform })` | dev.to / Hashnode Markdown |
| `formatAll(post, options?)` | All of the above at once |
| `analyzeReadability(text \| post)` | Arabic readability score + issues |
| `scoreHook(hook)` | Transparent 0–100 hook score |
| `planCalendar(options)` | Weekly publishing slots |
| `currentStreak` / `longestStreak` / `slotStreak` / `adherence` | Streak tracking |
| `countGraphemes`, `countXCharacters`, `toHashtag`, `slugify`, `analyzeDigits`… | Text primitives |

See [`docs/architecture.md`](docs/architecture.md) for design notes and
the exact scoring rules.

## Development

```bash
npm test        # node:test suite, zero dependencies to install
npm run check   # syntax-check all sources
npm run example # end-to-end example
```

## License

MIT © Qais Ahmad Amro
