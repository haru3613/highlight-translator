# Highlight Translator

Chrome extension that translates selected English webpage text into Traditional Chinese using the user's own OpenAI API key.

## Development

```bash
npm install
npm test
npm run typecheck
npm run build
```

Load `.output/chrome-mv3` from `chrome://extensions` with Developer mode enabled.
Open the extension popup, paste an OpenAI API key, save, then select English text on any HTTP or HTTPS webpage.

## Privacy and permissions

- The API key is stored in `chrome.storage.local`; the content script never reads it, and API requests run in the background service worker.
- Selected text is sent directly from the background service worker to `https://api.openai.com/v1/responses` with `store: false`.
- The extension requests access to HTTP and HTTPS pages so it can detect selected text and render the translation bubble.
- No analytics, external server, or bundled API key.
