# Architecture — Manbar Studio

## Idea

One canonical post object is the single source of truth. Every platform
version is a pure function of that object: same input, same output, no
network, no state, no dependencies. Formatters measure and warn; they
never silently truncate or mangle content.

```
            ┌────────────────────┐
  input ───▶│  createPost()      │  validate · normalize · detect language
            └─────────┬──────────┘
                      │ Post
      ┌───────────────┼───────────────────┬──────────────────┐
      ▼               ▼                   ▼                  ▼
 formatLinkedIn  splitThread     formatInstagram    exportMarkdown
      │               │                   │           (devto/hashnode)
      └───────────────┴───────────────────┴──────────────────┘
                      │
        analyzeReadability() · scoreHook() · planCalendar()
```

## Modules

| File | Responsibility |
|---|---|
| `src/text.js` | Grapheme counting (`Intl.Segmenter`), X weighted counting (URL = 23), paragraph/sentence splitting that protects URLs, hashtag/slug conversion, digit-system analysis. |
| `src/model.js` | `createPost()` validation and normalization; input is never mutated. |
| `src/formatters.js` | LinkedIn, X thread, Instagram and Markdown renderers plus `formatAll()`. |
| `src/readability.js` | Arabic readability checks and the transparent hook scorer. |
| `src/calendar.js` | UTC-day calendar planning, topic/platform rotation, streaks, adherence. |
| `src/index.js` / `src/index.d.ts` | Public API surface and TypeScript declarations. |

## Key decisions

### Grapheme counting, not code units

Arabic text with tashkeel (بَسْم = 3 graphemes, 5 UTF-16 code units),
tatweel and ZWJ emoji break naive `.length` counting. All limits are
checked in graphemes via `Intl.Segmenter`, with a code-point fallback.

### Thread splitting invariants

1. Code blocks and URLs are atomic units — never split, even when a
   code block alone exceeds the limit (it gets its own post + warning).
2. Sentences are split before words; words are split only when a single
   sentence cannot fit, and URL tokens stay whole inside that process.
3. Numbering `(i/n)` is part of the budget. Because `n` affects suffix
   width (9 → 10 posts), packing iterates to a fixed point.
4. X weighting: every URL counts as 23 characters.

### Warnings over truncation

Every formatter returns `warnings: string[]`. Over-limit text, dropped
extra code snippets, dev.to's 4-tag cap and Instagram's missing code
rendering are all reported, so the writer decides what to cut.

### Transparent scoring

`scoreHook` is seven named rules totalling 100 points; the result
includes each rule's pass/fail, points and a concrete suggestion.
`analyzeReadability` starts at 100 and subtracts named deductions
(long average sentence −15, long sentences −5 each up to −20, weak
phrases −3 each up to −15, heavy passive voice −10, mixed digit
systems −10, long paragraphs −5 each up to −10). No hidden weights.

### Calendar in UTC days

Slots are `YYYY-MM-DD` UTC days with a wall-clock `time` label kept
as-is, so a plan generated anywhere renders identically everywhere.
Streaks count consecutive published days (today may still be pending)
or consecutive due slots; adherence compares due slots to records.

## Demo

`demo/index.html` is a self-contained RTL Arabic page with simplified
in-page copies of the formatting logic so it works from `file://`
with no build step. The npm package is the tested implementation.

## Testing

`node --test` runs the suite in `test/` (formatters, text/readability,
calendar). CI runs syntax checks, tests and the example on Node 20/22.
There is no install step: the package has zero dependencies.
