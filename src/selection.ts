export const MAX_SELECTED_TEXT_LENGTH = 5_000;

export type SelectedTextValidation =
  | { ok: true; text: string }
  | { ok: false; reason: "empty" | "non-english" | "too-long" };

export function validateSelectedText(raw: string): SelectedTextValidation {
  const text = raw.trim();
  if (!text) return { ok: false, reason: "empty" };
  if (!/[A-Za-z]/.test(text)) return { ok: false, reason: "non-english" };
  if (text.length > MAX_SELECTED_TEXT_LENGTH) {
    return { ok: false, reason: "too-long" };
  }
  return { ok: true, text };
}

const CSS = `
:host {
  position: fixed;
  z-index: 2147483647;
  width: min(420px, calc(100vw - 24px));
  color-scheme: light dark;
  --bubble-background: #fff;
  --bubble-border: #dadce0;
  --bubble-foreground: #202124;
  --bubble-muted: #5f6368;
  --bubble-hover: #f1f3f4;
  --bubble-error: #b3261e;
  --bubble-error-background: #fff8f7;
  color: var(--bubble-foreground);
  font: 14px/1.55 system-ui, -apple-system, "Segoe UI", "Noto Sans TC", sans-serif;
}
.card {
  position: relative;
  max-height: calc(100vh - 24px);
  padding: 12px 48px 12px 14px;
  overflow: hidden;
  border: 1px solid var(--bubble-border);
  border-radius: 10px;
  background: var(--bubble-background);
  box-shadow: 0 4px 18px rgba(60, 64, 67, .28);
}
.card.error {
  border-color: color-mix(in srgb, var(--bubble-error) 35%, var(--bubble-border));
  background: var(--bubble-error-background);
  color: var(--bubble-error);
}
.result {
  max-height: min(60vh, calc(100vh - 96px));
  overflow-y: auto;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
button { font: inherit; cursor: pointer; }
.close {
  position: absolute;
  top: 3px;
  right: 4px;
  width: 36px;
  height: 36px;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--bubble-muted);
  font: 20px/1 system-ui, sans-serif;
}
.close:hover { background: var(--bubble-hover); }
.action {
  min-height: 36px;
  margin-top: 10px;
  padding: 6px 12px;
  border: 0;
  border-radius: 8px;
  background: #1a73e8;
  color: #fff;
  font-weight: 650;
}
button:focus-visible { outline: 2px solid #1a73e8; outline-offset: 2px; }
@media (prefers-color-scheme: dark) {
  :host {
    --bubble-background: #202124;
    --bubble-border: #5f6368;
    --bubble-foreground: #f1f3f4;
    --bubble-muted: #bdc1c6;
    --bubble-hover: #303134;
    --bubble-error: #ffb4ab;
    --bubble-error-background: #321d1b;
  }
}
`;

export type TranslationBubbleState = "loading" | "success" | "error";
export type TranslationBubbleAction = "copy" | "settings" | "retry";

export interface TranslationBubbleCallbacks {
  onClose(): void;
  onOpenSettings(): void;
  onRetry(): void;
}

export interface TranslationBubble {
  show(
    anchor: DOMRect,
    text: string,
    state?: TranslationBubbleState,
    action?: TranslationBubbleAction,
  ): void;
  hide(): void;
}

export function createTranslationBubble(
  callbacks: TranslationBubbleCallbacks,
): TranslationBubble {
  const host = document.createElement("div");
  host.hidden = true;
  const root = host.attachShadow({ mode: "closed" });
  const style = document.createElement("style");
  style.textContent = CSS;
  const card = document.createElement("div");
  card.className = "card";
  const result = document.createElement("div");
  result.className = "result";
  result.setAttribute("role", "status");
  result.setAttribute("aria-live", "polite");
  const action = document.createElement("button");
  action.type = "button";
  action.className = "action";
  action.hidden = true;
  const close = document.createElement("button");
  close.type = "button";
  close.className = "close";
  close.setAttribute("aria-label", "關閉翻譯");
  close.textContent = "×";
  close.addEventListener("click", callbacks.onClose);
  let currentAction: TranslationBubbleAction | undefined;
  action.addEventListener("click", () => {
    if (currentAction === "settings") callbacks.onOpenSettings();
    else if (currentAction === "retry") callbacks.onRetry();
    else if (currentAction === "copy") {
      const copied = navigator.clipboard?.writeText(result.textContent || "");
      if (!copied) {
        action.textContent = "複製失敗";
        return;
      }
      void copied.then(
        () => {
          action.textContent = "已複製";
          window.setTimeout(() => {
            if (currentAction === "copy") action.textContent = "複製";
          }, 1_500);
        },
        () => {
          action.textContent = "複製失敗";
        },
      );
    }
  });
  card.append(result, action, close);
  root.append(style, card);
  host.addEventListener("pointerup", (event) => event.stopPropagation());
  document.documentElement.append(host);

  return {
    show(anchor, text, state = "success", nextAction) {
      result.textContent = text;
      card.classList.toggle("error", state === "error");
      currentAction = nextAction;
      action.hidden = !nextAction;
      if (nextAction) {
        action.textContent = {
          copy: "複製",
          retry: "重試",
          settings: "開啟設定",
        }[nextAction];
      }
      host.hidden = false;
      const box = host.getBoundingClientRect();
      const left = Math.min(
        Math.max(12, anchor.left),
        Math.max(12, window.innerWidth - box.width - 12),
      );
      const below = anchor.bottom + 8;
      const top =
        below + box.height <= window.innerHeight - 12
          ? below
          : Math.max(12, anchor.top - box.height - 8);
      host.style.left = `${left}px`;
      host.style.top = `${top}px`;
    },
    hide() {
      host.hidden = true;
    },
  };
}
