# Changelog

All notable changes to this project are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [0.1.0] - 2026-12-30

### Added

- Content model with validation, tag/snippet normalization and
  Arabic/English language + direction detection.
- LinkedIn formatter: hook line, short paragraphs, inline code,
  hashtag suggestions, grapheme-aware character counting.
- X/Twitter thread splitter: numbered posts, URL weighting (23),
  code blocks and URLs never split, oversized-code warnings.
- Instagram caption formatter with dotted hashtag block and
  code-to-link-pointer replacement.
- dev.to and Hashnode Markdown export with YAML front matter.
- Arabic readability analysis: sentence length, weak phrases,
  passive markers, digit-system consistency, scored issues.
- Transparent seven-rule hook/headline scorer.
- Content calendar planner with topic/platform rotation, day and
  slot streaks, and adherence reporting.
- Self-contained RTL Arabic demo, runnable example, bilingual README,
  architecture docs and GitHub Actions CI (Node 20/22).
