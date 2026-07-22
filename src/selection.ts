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
  color: #202124;
  font: 14px/1.55 system-ui, -apple-system, "Segoe UI", "Noto Sans TC", sans-serif;
}
.card {
  position: relative;
  padding: 12px 40px 12px 14px;
  border: 1px solid #dadce0;
  border-radius: 10px;
  background: #fff;
  box-shadow: 0 4px 18px rgba(60, 64, 67, .28);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.error { color: #b3261e; }
button {
  position: absolute;
  top: 5px;
  right: 6px;
  width: 28px;
  height: 28px;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: #5f6368;
  font: 20px/1 system-ui, sans-serif;
  cursor: pointer;
}
button:hover { background: #f1f3f4; }
button:focus-visible { outline: 2px solid #1a73e8; outline-offset: 1px; }
`;

export interface TranslationBubble {
  show(anchor: DOMRect, text: string, error?: boolean): void;
  hide(): void;
}

export function createTranslationBubble(onClose: () => void): TranslationBubble {
  const host = document.createElement("div");
  host.hidden = true;
  const root = host.attachShadow({ mode: "closed" });
  const style = document.createElement("style");
  style.textContent = CSS;
  const card = document.createElement("div");
  card.className = "card";
  card.setAttribute("role", "status");
  card.setAttribute("aria-live", "polite");
  const result = document.createElement("div");
  const close = document.createElement("button");
  close.type = "button";
  close.setAttribute("aria-label", "關閉翻譯");
  close.textContent = "×";
  close.addEventListener("click", onClose);
  card.append(result, close);
  root.append(style, card);
  host.addEventListener("pointerup", (event) => event.stopPropagation());
  document.documentElement.append(host);

  return {
    show(anchor, text, error = false) {
      result.textContent = text;
      card.classList.toggle("error", error);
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
