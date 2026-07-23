import {
  ACTIVE_CONTEXT_KEY,
  isCancelMessage,
  isOpenPanelMessage,
  isRunActionMessage,
  isSaveResultMessage,
  SAVED_RESULTS_KEY,
  type RunActionResponse,
} from "../src/messages";
import { runReaderAction } from "../src/openai";
import { validateSelectedText } from "../src/selection";
import { loadSettings } from "../src/settings";

export default defineBackground(() => {
  const active = new Map<string, AbortController>();

  browser.runtime.onMessage.addListener((message, sender) => {
    if (isCancelMessage(message)) {
      active.get(message.id)?.abort();
      return;
    }
    if (isOpenPanelMessage(message)) {
      const validation = validateSelectedText(message.text);
      const tabId = sender.tab?.id;
      if (!validation.ok || tabId === undefined) {
        return Promise.resolve({ ok: false, error: "無法開啟閱讀助手。" });
      }
      // ponytail: one active selection; key by window if concurrent-window usage matters.
      const save = browser.storage.session.set({
        [ACTIVE_CONTEXT_KEY]: {
          text: validation.text,
          action: message.action,
        },
      });
      const open = browser.sidePanel.open({ tabId });
      return Promise.all([save, open]).then(
        () => ({ ok: true }),
        () => ({ ok: false, error: "無法開啟閱讀助手。" }),
      );
    }
    if (isSaveResultMessage(message)) {
      return (async () => {
        const stored = await browser.storage.local.get(SAVED_RESULTS_KEY);
        const previous = Array.isArray(stored[SAVED_RESULTS_KEY])
          ? stored[SAVED_RESULTS_KEY]
          : [];
        await browser.storage.local.set({
          [SAVED_RESULTS_KEY]: [
            {
              source: message.source,
              result: message.result,
              action: message.action,
              savedAt: new Date().toISOString(),
            },
            ...previous,
          ].slice(0, 100),
        });
        return { ok: true };
      })();
    }
    if (!isRunActionMessage(message)) return;

    return (async (): Promise<RunActionResponse> => {
      const validation = validateSelectedText(message.text);
      if (!validation.ok) {
        return { ok: false, error: "Selected text is not valid English text." };
      }
      if (message.action === "ask" && !message.question?.trim()) {
        return { ok: false, error: "請先輸入問題。" };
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
        const text = await runReaderAction(
          settings,
          validation.text,
          message.action,
          message.question?.trim(),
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
            : "處理失敗，請稍後重試。",
          action: invalidKey ? "settings" : "retry",
        };
      } finally {
        if (active.get(message.id) === controller) active.delete(message.id);
      }
    })();
  });
});
