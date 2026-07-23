<p align="center">
  <img
    src="docs/assets/logo_evergreen_highlight-translator_20260723_128.png"
    width="112"
    height="112"
    alt="Highlight Translator icon"
  />
</p>

<h1 align="center">Highlight Translator</h1>

<p align="center">
  Select English. Choose how to understand it. Stay on the page.
</p>

<p align="center">
  <a href="https://github.com/haru3613/highlight-translator/actions/workflows/ci.yml">
    <img
      src="https://github.com/haru3613/highlight-translator/actions/workflows/ci.yml/badge.svg"
      alt="CI status"
    />
  </a>
  <a href="LICENSE">
    <img src="https://img.shields.io/badge/license-MIT-f5c542.svg" alt="MIT License" />
  </a>
</p>

Highlight Translator is a focused Chrome reading assistant for selected English
text. A compact toolbar lets you translate, explain, summarize, or ask about
the selection without leaving the current page.

```text
Select:  Technology should make reading easier.
Result:  科技應該讓閱讀更輕鬆。
```

## Why Highlight Translator?

- **Four distinct actions:** faithful translation, plain-language explanation,
  essential summary, or contextual Q&A.
- **Length-aware reading:** short selections stay in a floating card; selections
  over 500 characters open in Chrome's Side Panel beside the original page.
- **Bring your own key:** requests use your OpenAI API key and chosen model.
- **No developer server:** selected text goes directly from the extension to
  the OpenAI API.
- **Focused and quiet:** no ads, analytics, or account system.

## Requirements

- Google Chrome or another Chromium browser that supports Manifest V3
- Node.js 22.13 or newer for local development
- An OpenAI API key for reading-assistant requests

## Install from source

```bash
git clone https://github.com/haru3613/highlight-translator.git
cd highlight-translator
npm ci
npm run build
```

Open `chrome://extensions`, enable **Developer mode**, choose
**Load unpacked**, and select `.output/chrome-mv3`.

## Use

1. Open the extension from the browser toolbar.
2. Enter your OpenAI API key and save.
3. Select English text on an HTTP or HTTPS webpage.
4. Choose **Translate**, **Explain**, **Summarize**, or **Ask** from the toolbar.
5. Copy or save the result; short text stays inline and long text opens in the
   Side Panel.

The default model is `gpt-4o-mini`. It can be changed under advanced settings.

## Privacy and permissions

- `storage` stores settings and results the user explicitly saves.
- `sidePanel` displays long-text results beside the original webpage.
- HTTP and HTTPS page access detects user-selected text and renders the toolbar.
- `https://api.openai.com/*` sends requested reading actions directly to OpenAI.
- Requests use `store: false`.
- The content script never reads the stored API key.

See the full [Privacy Policy](PRIVACY.md).

## Development

```bash
npm ci
npm test
npm run typecheck
npm run build
npm run zip
```

The extension is built with [WXT](https://wxt.dev/) and TypeScript. Tests use
Vitest.

```text
entrypoints/
├── background.ts          OpenAI requests and cancellation
├── options.html           API key and model settings
├── selection.content.ts   Selection detection and inline UI
└── sidepanel.html         Long-selection reading assistant

src/
├── openai.ts              Responses API client
├── selection.ts           Validation, toolbar, and floating card
├── sidepanel.ts           Side Panel interactions
└── settings.ts            Local settings persistence
```

## Limitations

- AI reading actions require an active internet connection and a valid OpenAI API
  key; API usage may incur charges on the user's OpenAI account.
- A selection must contain English letters and may contain at most 5,000
  characters.
- Chrome internal pages and other restricted browser surfaces are not
  supported.
- Output quality and availability depend on the selected OpenAI model and
  API service.

## Contributing and security

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) before
opening a pull request.

Please report security issues privately as described in
[SECURITY.md](SECURITY.md).

## License

Copyright 2026 Harvey Chan. Released under the [MIT License](LICENSE).
