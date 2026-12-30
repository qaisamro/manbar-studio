# Contributing to Manbar Studio

Thanks for your interest! This project is intentionally small and
dependency-free; contributions that keep it that way are very welcome.

## Ground rules

- **Zero runtime dependencies.** Use Node ≥ 18 standard library only
  (`Intl.Segmenter` is the fanciest thing we rely on).
- **Warnings over truncation.** Formatters must never silently cut or
  mangle content; report problems in the `warnings` array instead.
- **Transparent scoring.** Any new readability/hook rule needs a name,
  a point value and a suggestion a writer can act on.
- **Arabic first, English friendly.** New text rules should be tested
  with Arabic examples (diacritics, Arabic-Indic digits, ؟ punctuation).

## Development

```bash
npm test        # run the node:test suite
npm run check   # syntax-check sources
npm run example # render the example post for every platform
npm run demo    # serve the RTL demo locally
```

## Pull requests

1. Add or update tests in `test/` for every behavior change.
2. Keep the public API in `src/index.js` and `src/index.d.ts` in sync.
3. Update `README.md` / `README.ar.md` when features change.
4. Make sure `npm test` and `npm run check` pass on Node 20+.

Issues and ideas are welcome in English or Arabic.
