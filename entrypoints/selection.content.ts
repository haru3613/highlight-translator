import {
  CANCEL,
  CLOSE_PANEL,
  OPEN_PANEL,
  RUN_ACTION,
  SAVE_RESULT,
  type ReaderAction,
  type RunActionResponse,
} from "../src/messages";
import {
  createSelectionAssistant,
  getSelectionPresentation,
  MAX_SELECTED_TEXT_LENGTH,
  validateSelectedText,
} from "../src/selection";

export default defineContentScript({
  matches: ["http://*/*", "https://*/*"],
  runAt: "document_idle",
  main() {
    let activeId: string | null = null;
    let selected: { text: string; anchor: DOMRect } | null = null;
    let lastAction: ReaderAction = "translate";
    let lastQuestion = "";
    let pointerDown:
      | { x: number; y: number; selection: string }
      | null = null;

    const cancel = () => {
      if (activeId) {
        void browser.runtime.sendMessage({ type: CANCEL, id: activeId });
        activeId = null;
      }
    };
    const close = () => {
      cancel();
      selected = null;
      assistant.hide();
    };
    const assistant = createSelectionAssistant({
      onClose: close,
      onOpenSettings: () => void browser.runtime.openOptionsPage(),
      onRetry: () => {
        void runAction(lastAction, lastQuestion);
      },
      onAction: (action) => void chooseAction(action),
      onAsk: (question) => void runAction("ask", question),
      onSave: async (source, result, action) => {
        await browser.runtime.sendMessage({
          type: SAVE_RESULT,
          source,
          result,
          action,
        });
      },
    });

    const captureSelection = () => {
      const selection = window.getSelection();
      const validation = validateSelectedText(selection?.toString() ?? "");
      if (!validation.ok) {
        if (validation.reason === "too-long" && selection?.rangeCount) {
          cancel();
          selected = null;
          assistant.showError(
            selection.getRangeAt(0).getBoundingClientRect(),
            `一次最多處理 ${MAX_SELECTED_TEXT_LENGTH.toLocaleString()} 個字元。`,
          );
        }
        return;
      }
      if (!selection?.rangeCount) return;

      cancel();
      selected = {
        text: validation.text,
        anchor: selection.getRangeAt(0).getBoundingClientRect(),
      };
      assistant.showToolbar(selected.anchor);
    };

    const chooseAction = async (action: ReaderAction) => {
      if (!selected) return;
      lastAction = action;
      lastQuestion = "";
      if (getSelectionPresentation(selected.text) === "panel") {
        const response = (await browser.runtime.sendMessage({
          type: OPEN_PANEL,
          text: selected.text,
          action,
        })) as { ok?: boolean; error?: string };
        if (!response?.ok) {
          assistant.showError(
            selected.anchor,
            response?.error || "無法開啟閱讀助手。",
          );
        }
        return;
      }
      if (action === "ask") {
        assistant.showQuestion(selected.anchor, selected.text);
        return;
      }
      await runAction(action);
    };

    const runAction = async (action: ReaderAction, question = "") => {
      if (!selected) return;
      lastAction = action;
      lastQuestion = question;
      cancel();
      const { text, anchor } = selected;
      const id = crypto.randomUUID();
      activeId = id;
      assistant.showLoading(anchor, action);

      try {
        const response = (await browser.runtime.sendMessage({
          type: RUN_ACTION,
          id,
          text,
          action,
          question,
        })) as RunActionResponse;
        if (activeId !== id) return;
        if (!response?.ok) {
          activeId = null;
          assistant.showError(
            anchor,
            response?.error || "處理失敗",
            response?.action || "retry",
          );
          return;
        }
        activeId = null;
        assistant.showResult(anchor, action, text, response.text);
      } catch (error) {
        if (activeId !== id) return;
        activeId = null;
        assistant.showError(
          anchor,
          error instanceof Error ? error.message : String(error),
          "retry",
        );
      }
    };

    document.addEventListener("pointerup", (event) => {
      const started = pointerDown;
      pointerDown = null;
      if (
        started &&
        Math.hypot(event.clientX - started.x, event.clientY - started.y) < 4 &&
        (window.getSelection()?.toString() ?? "") === started.selection
      ) {
        return;
      }
      window.setTimeout(captureSelection, 0);
    });
    document.addEventListener("pointerdown", (event) => {
      pointerDown = {
        x: event.clientX,
        y: event.clientY,
        selection: window.getSelection()?.toString() ?? "",
      };
      close();
      void browser.runtime
        .sendMessage({ type: CLOSE_PANEL })
        .catch(() => undefined);
    });
    document.addEventListener("keyup", (event) => {
      if (event.key === "Escape") close();
      else if (
        event.shiftKey ||
        ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "a")
      ) {
        captureSelection();
      }
    });
  },
});
