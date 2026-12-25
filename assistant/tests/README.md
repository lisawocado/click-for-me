# Tests of the assistant

They need [Node.js](https://nodejs.org) 22 and no graphics card. The model is played by the tests.

```bash
node --test assistant/tests/*.mjs
```

The files that end in `.cjs` open the real page or the extension in a browser. They need Playwright:

```bash
npm install playwright && npx playwright install chromium
node --test assistant/tests/*.cjs
```

These take about 20 minutes.
