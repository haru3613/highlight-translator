import {
  isGetPanelContextMessage,
  isCancelMessage,
  isClosePanelMessage,
  isOpenPanelMessage,
  isReaderContext,
  isRunActionMessage,
  isSaveResultMessage,
  PANEL_CONTEXT_READY,
  panelContextKey,
  SAVED_RESULTS_KEY,
  type ReaderContext,
  type RunActionResponse,
} from "../src/messages";
import { runReaderAction } from "../src/openai";
import { validateSelectedText } from "../src/selection";
import { loadSettings } from "../src/settings";

export default defineBackground(() => {
  const active = new Map<string, AbortController>();
  const pendingPanelContexts = new Map<
    number,
    { id: string; saved: Promise<ReaderContext> }
  >();
  const latestPanelContextIds = new Map<number, string>();

  browser.runtime.onInstalled.addListener(({ reason }) => {
    if (reason !== "install") return;
    void browser.tabs
      .create({ url: browser.runtime.getURL("/options.html?onboarding=1") })
      .catch(() => undefined);
  });

  browser.runtime.onMessage.addListener((message, sender) => {
    if (isCancelMessage(message)) {
      active.get(message.id)?.abort();
      return;
    }
    if (isClosePanelMessage(message)) {
      const windowId = sender.tab?.windowId;
      if (windowId === undefined || !browser.sidePanel.close) return;
      return browser.sidePanel.close({ windowId }).catch(() => undefined);
    }
    if (isOpenPanelMessage(message)) {
      const validation = validateSelectedText(message.text);
      const tabId = sender.tab?.id;
      if (!validation.ok || tabId === undefined) {
        return Promise.resolve({ ok: false, error: "無法開啟閱讀助手。" });
      }
      const context: ReaderContext = {
        id: crypto.randomUUID(),
        text: validation.text,
        action: message.action,
      };
      const key = panelContextKey(tabId);
      const save = browser.storage.session
        .set({
          [key]: {
            id: context.id,
            text: validation.text,
            action: message.action,
          },
        })
        .then(async () => {
          await browser.runtime
            .sendMessage({
              type: PANEL_CONTEXT_READY,
              tabId,
              contextId: context.id,
            })
            .catch(() => undefined);
          return context;
        });
      pendingPanelContexts.set(tabId, { id: context.id, saved: save });
      latestPanelContextIds.set(tabId, context.id);
      // Keep this synchronous with the action message to preserve user activation.
      const open = browser.sidePanel.open({ tabId });
      return Promise.all([save, open]).then(
        () => ({ ok: true }),
        async () => {
          if (
            pendingPanelContexts.get(tabId)?.saved === save &&
            latestPanelContextIds.get(tabId) === context.id
          ) {
            const removal = browser.storage.session.remove(key);
            pendingPanelContexts.delete(tabId);
            latestPanelContextIds.delete(tabId);
            await removal.catch(() => undefined);
          }
          return { ok: false, error: "無法開啟閱讀助手。" };
        },
      );
    }
    if (isGetPanelContextMessage(message)) {
      return (async () => {
        const key = panelContextKey(message.tabId);
        const pending = pendingPanelContexts.get(message.tabId);
        if (
          message.contextId &&
          latestPanelContextIds.get(message.tabId) !== message.contextId
        ) {
          return { ok: false, error: "這個選取內容已被較新的操作取代。" };
        }
        const stored = pending
          ? await pending.saved
          : (await browser.storage.session.get(key))[key];
        if (!isReaderContext(stored)) {
          return { ok: false, error: "找不到這個分頁的選取內容。" };
        }
        const latestId = latestPanelContextIds.get(message.tabId);
        if (
          (latestId !== undefined && latestId !== stored.id) ||
          (pending !== undefined &&
            pendingPanelContexts.get(message.tabId) !== pending)
        ) {
          return { ok: false, error: "這個選取內容已被較新的操作取代。" };
        }
        const removal = browser.storage.session.remove(key);
        if (pendingPanelContexts.get(message.tabId) === pending) {
          pendingPanelContexts.delete(message.tabId);
        }
        if (latestId === stored.id) latestPanelContextIds.delete(message.tabId);
        await removal;
        return { ok: true, context: stored };
      })();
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
