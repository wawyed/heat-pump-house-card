# Heat Pump House Card

A Lovelace card that draws a house with its heat pump, hot water store and pipes, from Home Assistant entities. TypeScript and Lit in `src/`, built with Rollup to `dist/heat-pump-house-card.js`, published through the Home Assistant Marketplace. Docs are Sphinx in `docs/`, published to GitHub Pages from `main`.

@docs/contributing.md

## Before you finish a change

- Run `npm test`, `npm run lint`, `npm run typecheck` and `npm run build`, and commit the source together with the rebuilt `dist/` file.
- `tests/docs.test.ts` checks the docs: every config key and area is documented in `docs/configuration.md`, README images use full `https://` addresses (so they show in the Marketplace), and the README leaves install steps out of the Marketplace listing.
- Do not raise `version` in `package.json` unless asked: a push to `main` with a higher version publishes a release. When it is raised, add the matching `## <version>` section to `CHANGELOG.md`.

## Writing

- User-facing text (CHANGELOG, README, docs, editor labels) is for people using the card: plain words, what changes for them, not which files changed.
- Examples and screenshots use invented data, never a real house.
