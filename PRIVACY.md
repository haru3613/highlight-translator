# Privacy Policy for Highlight Translator

Effective date: July 23, 2026

Highlight Translator translates, explains, summarizes, or answers questions
about text that a user intentionally selects on a webpage by using the user's
own OpenAI API key. This policy explains what data the extension handles and
how that data is used.

## Data the extension handles

### OpenAI API key and model setting

The extension stores the OpenAI API key and selected model in
`chrome.storage.local` on the user's device. The API key is sent only to
OpenAI over HTTPS to authenticate reading-assistant requests. The developer
does not receive or store the API key.

### Selected webpage text

The extension reads text only after the user intentionally selects it. The text
is sent directly to the OpenAI Responses API only after the user chooses
Translate, Explain, Summarize, or submits a question. Requests use the user's
API key over HTTPS and set `store: false`. Results appear on the webpage or in
Chrome's Side Panel.

When the user explicitly chooses Save, the selected text, result, action type,
and save time are stored in `chrome.storage.local` on the user's device.

Selected text may contain personal or sensitive information. Users should
avoid selecting content they do not want to send to OpenAI.

## How data is used

The API key and selected text are used only to provide the reading feature
requested by the user. Highlight Translator does not use this data for
advertising, analytics, profiling, creditworthiness, or any unrelated purpose.

## Data sharing

Selected text and the API key are shared only with OpenAI as necessary to
perform the requested reading action. OpenAI processes this data under its
applicable terms, privacy commitments, and API data controls:

- https://developers.openai.com/api/docs/guides/your-data

The developer does not sell user data or share it with advertisers, data
brokers, or other third parties.

## Data retention and deletion

The developer operates no server for this extension and retains no API keys,
selected text, results, browsing history, or usage analytics.

The locally stored API key, model setting, and explicitly saved results remain
on the user's device until the user clears the extension's local storage or
uninstalls the extension. The API key can also be removed in extension
settings. OpenAI may retain data according to its applicable policies and the
user's OpenAI account settings.

## Permissions

Highlight Translator uses:

- `storage` to save settings, transient Side Panel context, and results the user
  explicitly saves.
- `sidePanel` to display long-text results beside the original webpage.
- Access to `https://api.openai.com/*` to send requested reading actions to
  OpenAI.
- Content scripts on HTTP and HTTPS webpages to detect text the user selects
  and display the action toolbar and short-text results.

The extension does not load or execute remote code.

## Security

Data sent to OpenAI is transmitted over HTTPS. The extension contains no
bundled API key and does not expose the stored key to webpage content scripts.

## User choices

Users can:

- Avoid sending text by not choosing an action after selecting it.
- Remove the saved API key from the extension settings.
- Clear extension storage or uninstall the extension to remove saved results.
- Revoke the API key from their OpenAI account.

## Chrome Web Store Limited Use

Highlight Translator's use and transfer of user data complies with the Chrome
Web Store User Data Policy, including the Limited Use requirements. User data
is used only to provide the extension's user-facing reading-assistant purpose.

## Changes to this policy

If the extension's data practices change, this policy and the Chrome Web Store
privacy disclosures will be updated before the changed practices are released.

## Contact

Questions or privacy requests can be sent to the developer through the
following public GitHub profile:

https://github.com/haru3613
