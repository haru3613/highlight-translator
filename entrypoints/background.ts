import {
  isCancelMessage,
  isTranslateMessage,
  type TranslateResponse,
} from "../src/messages";
import { translateWithOpenAI } from "../src/openai";
import { validateSelectedText } from "../src/selection";
import { loadSettings } from "../src/settings";

export default defineBackground(() => {
  const active = new Map<string, AbortController>();

  browser.runtime.onMessage.addListener((message) => {
    if (isCancelMessage(message)) {
      active.get(message.id)?.abort();
      return;
    }
    if (!isTranslateMessage(message)) return;

    return (async (): Promise<TranslateResponse> => {
      const validation = validateSelectedText(message.text);
      if (!validation.ok) {
        return { ok: false, error: "Selected text is not valid English text." };
      }

      const controller = new AbortController();
      active.set(message.id, controller);
      try {
        const settings = await loadSettings();
        if (!settings.apiKey) {
          return {
            ok: false,
            error: "請先設定 OpenAI API key。",
            action: "settings",
          };
        }
        const text = await translateWithOpenAI(
          settings,
          validation.text,
          fetch,
          controller.signal,
        );
        return { ok: true, text };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        const invalidKey =
          /api key/i.test(message) &&
          /(401|incorrect|invalid|unauthori[sz]ed)/i.test(message);
        return {
          ok: false,
          error: invalidKey
            ? "OpenAI API key 無效，請更新設定。"
            : "翻譯失敗，請稍後重試。",
          action: invalidKey ? "settings" : "retry",
        };
      } finally {
        if (active.get(message.id) === controller) active.delete(message.id);
      }
    })();
  });
});
