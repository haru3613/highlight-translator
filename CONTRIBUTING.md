# Contributing to Highlight Translator

Thanks for helping improve Highlight Translator.

## Before opening an issue

- Search existing issues first.
- Keep reports focused on one problem or proposal.
- Never include OpenAI API keys, private webpage content, or personal data.
- Report security concerns privately through
  [SECURITY.md](SECURITY.md), not a public issue.

## Local setup

Requirements:

- Node.js 22.13 or newer
- npm
- Google Chrome or another Chromium browser

```bash
git clone https://github.com/haru3613/highlight-translator.git
cd highlight-translator
npm ci
npm test
npm run typecheck
npm run build
```

Load `.output/chrome-mv3` from `chrome://extensions` with Developer mode
enabled for manual testing.

## Pull requests

- Create a focused branch for one change.
- Keep unrelated refactors out of the same pull request.
- Add or update the smallest test that proves changed behavior.
- Run tests, typecheck, and the production build before requesting review.
- Include screenshots for visible UI changes.
- Explain any new permission, host access, or data-handling behavior.

Large feature, permission, or privacy changes should be discussed in an issue
before implementation.
