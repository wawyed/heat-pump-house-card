# Contributing

Issues and pull requests are welcome at <https://github.com/wawyed/heat-pump-house-card>.

```text
npm ci
npm test
npm run lint
npm run typecheck
npm run build
```

- The source is TypeScript with Lit, in `src/`. Commit the rebuilt `dist/heat-pump-house-card.js` with your change.
- A pull request must raise `version` in `package.json`: merging to `main` then publishes that release.
- To see the card with invented data, serve the repository (`python -m http.server`) and open `/preview/`.
- Documentation: `pip install -r docs/requirements.txt`, then `sphinx-build -W -b html docs docs/_build/html`.
