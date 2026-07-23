import { CANCEL, TRANSLATE, type TranslateResponse } from "../src/messages";
import {
  createTranslationBubble,
  MAX_SELECTED_TEXT_LENGTH,
  validateSelectedText,
} from "../src/selection";

export default defineContentScript({
  matches: ["http://*/*", "https://*/*"],
  runAt: "document_idle",
  main() {
    let activeId: string | null = null;
    let lastText = "";

    const cancel = () => {
      if (activeId) {
        void browser.runtime.sendMessage({ type: CANCEL, id: activeId });
        activeId = null;
      }
    };
    const close = () => {
      cancel();
      lastText = "";
      bubble.hide();
    };
    const bubble = createTranslationBubble({
      onClose: close,
      onOpenSettings: () => void browser.runtime.openOptionsPage(),
      onRetry: () => {
        lastText = "";
        void translateSelection();
      },
    });

    const translateSelection = async () => {
      const selection = window.getSelection();
      const validation = validateSelectedText(selection?.toString() ?? "");
      if (!validation.ok) {
        if (validation.reason === "too-long" && selection?.rangeCount) {
          cancel();
          lastText = "";
          bubble.show(
            selection.getRangeAt(0).getBoundingClientRect(),
            `一次最多翻譯 ${MAX_SELECTED_TEXT_LENGTH.toLocaleString()} 個字元。`,
            "error",
          );
        }
        return;
      }
      if (!selection?.rangeCount || validation.text === lastText) return;

      cancel();
      lastText = validation.text;
      const anchor = selection.getRangeAt(0).getBoundingClientRect();
      const id = crypto.randomUUID();
      activeId = id;
      bubble.show(anchor, "翻譯中…", "loading");

      try {
        const response = (await browser.runtime.sendMessage({
          type: TRANSLATE,
          id,
          text: validation.text,
        })) as TranslateResponse;
        if (activeId !== id) return;
        if (!response?.ok) {
          activeId = null;
          bubble.show(
            anchor,
            response?.error || "翻譯失敗",
            "error",
            response?.action || "retry",
          );
          return;
        }
        activeId = null;
        bubble.show(anchor, response.text, "success", "copy");
      } catch (error) {
        if (activeId !== id) return;
        activeId = null;
        bubble.show(
          anchor,
          error instanceof Error ? error.message : String(error),
          "error",
          "retry",
        );
      }
    };

    document.addEventListener("pointerup", () => {
      window.setTimeout(() => void translateSelection(), 0);
    });
    document.addEventListener("keyup", (event) => {
      if (event.key === "Escape") close();
      else if (
        event.shiftKey ||
        ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "a")
      ) {
        void translateSelection();
      }
    });
  },
});
