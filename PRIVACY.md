# Privacy Policy for Highlight Translator

Effective date: July 23, 2026

Highlight Translator translates text that a user intentionally selects on a
webpage into Traditional Chinese by using the user's own OpenAI API key. This
policy explains what data the extension handles and how that data is used.

## Data the extension handles

### OpenAI API key and model setting

The extension stores the OpenAI API key and selected model in
`chrome.storage.local` on the user's device. The API key is sent only to
OpenAI over HTTPS to authenticate translation requests. The developer does not
receive or store the API key.

### Selected webpage text

The extension reads text only after the user intentionally selects it for
translation. The selected text is sent directly from the extension to the
OpenAI Responses API over HTTPS, together with the user's API key. The request
sets `store: false`. The returned translation is displayed on the current
webpage and is not saved as translation history by the extension.

Selected text may contain personal or sensitive information. Users should
avoid selecting content they do not want to send to OpenAI.

## How data is used

The API key and selected text are used only to provide the translation feature
requested by the user. Highlight Translator does not use this data for
advertising, analytics, profiling, creditworthiness, or any unrelated purpose.

## Data sharing

Selected text and the API key are shared only with OpenAI as necessary to
perform the requested translation. OpenAI processes this data under its
applicable terms, privacy commitments, and API data controls:

- https://developers.openai.com/api/docs/guides/your-data

The developer does not sell user data or share it with advertisers, data
brokers, or other third parties.

## Data retention and deletion

The developer operates no server for this extension and retains no API keys,
selected text, translation results, browsing history, or usage analytics.

The locally stored API key and model setting remain on the user's device until
the user removes the API key in the extension settings, clears the extension's
local storage, or uninstalls the extension. OpenAI may retain data according to
its applicable policies and the user's OpenAI account settings.

## Permissions

Highlight Translator uses:

- `storage` to save the API key and model setting locally.
- Access to `https://api.openai.com/*` to send translation requests to OpenAI.
- Content scripts on HTTP and HTTPS webpages to detect text the user selects
  and display the translation beside that selection.

The extension does not load or execute remote code.

## Security

Data sent to OpenAI is transmitted over HTTPS. The extension contains no
bundled API key and does not expose the stored key to webpage content scripts.

## User choices

Users can:

- Avoid sending text by not selecting it for translation.
- Remove the saved API key from the extension settings.
- Revoke the API key from their OpenAI account.
- Uninstall the extension to remove its locally stored settings.

## Chrome Web Store Limited Use

Highlight Translator's use and transfer of user data complies with the Chrome
Web Store User Data Policy, including the Limited Use requirements. User data
is used only to provide the extension's single, user-facing translation
purpose.

## Changes to this policy

If the extension's data practices change, this policy and the Chrome Web Store
privacy disclosures will be updated before the changed practices are released.

## Contact

Questions or privacy requests can be sent to the developer through the
following public GitHub profile:

https://github.com/haru3613
