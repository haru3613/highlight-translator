import { READER_ACTIONS, type ReaderAction } from "./messages";

export const MAX_SELECTED_TEXT_LENGTH = 5_000;
export const LONG_SELECTION_THRESHOLD = 500;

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

export function getSelectionPresentation(text: string): "card" | "panel" {
  return text.length <= LONG_SELECTION_THRESHOLD ? "card" : "panel";
}

const CSS = `
:host {
  position: fixed;
  z-index: 2147483647;
  color-scheme: light dark;
  --background: #fff;
  --border: #d9dde5;
  --foreground: #172033;
  --muted: #667085;
  --hover: #f2f4f7;
  --accent: #2563eb;
  --accent-soft: #eff6ff;
  --error: #b42318;
  --error-background: #fff7f6;
  color: var(--foreground);
  font: 14px/1.55 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans TC", sans-serif;
}
* { box-sizing: border-box; }
button, input { font: inherit; }
button { cursor: pointer; }
button:focus-visible, input:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
.toolbar, .card {
  border: 1px solid var(--border);
  background: var(--background);
  box-shadow: 0 8px 28px rgba(16, 24, 40, .18);
}
.toolbar {
  position: relative;
  display: flex;
  gap: 2px;
  padding: 5px;
  border-radius: 11px;
  white-space: nowrap;
}
.toolbar button, .tabs button, .footer button, .menu button {
  min-height: 34px;
  padding: 6px 9px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: inherit;
}
.toolbar button:hover, .tabs button:hover, .footer button:hover, .menu button:hover {
  background: var(--hover);
}
.more {
  width: 34px;
  padding: 0 !important;
  font-size: 20px !important;
}
.menu {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  z-index: 1;
  min-width: 120px;
  padding: 4px;
  border: 1px solid var(--border);
  border-radius: 9px;
  background: var(--background);
  box-shadow: 0 8px 24px rgba(16, 24, 40, .16);
}
.menu button { width: 100%; text-align: left; }
.card {
  width: min(420px, calc(100vw - 24px));
  max-height: calc(100vh - 24px);
  overflow: hidden;
  border-radius: 12px;
}
.card.error {
  border-color: color-mix(in srgb, var(--error) 35%, var(--border));
  background: var(--error-background);
  color: var(--error);
}
.header {
  position: relative;
  padding: 12px 44px 0 14px;
  border-bottom: 1px solid var(--border);
}
.title { font-weight: 700; }
.tabs {
  display: flex;
  gap: 2px;
  margin: 7px 0 -1px;
}
.tabs button {
  min-height: 32px;
  padding: 4px 7px;
  border-radius: 6px 6px 0 0;
  color: var(--muted);
}
.tabs button.active {
  border-bottom: 2px solid var(--accent);
  color: var(--accent);
  font-weight: 650;
}
.body { padding: 14px; }
.result, .source {
  max-height: min(48vh, calc(100vh - 190px));
  overflow-y: auto;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.source {
  margin: 0 0 12px;
  padding: 10px 12px;
  border-left: 3px solid var(--accent);
  border-radius: 0 7px 7px 0;
  background: var(--accent-soft);
  color: var(--muted);
}
.close {
  position: absolute;
  top: 6px;
  right: 7px;
  width: 36px;
  height: 36px;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--muted);
  font: 20px/1 system-ui, sans-serif;
}
.close:hover { background: var(--hover); }
.question {
  display: flex;
  gap: 8px;
}
.question input {
  min-width: 0;
  flex: 1;
  min-height: 38px;
  padding: 7px 10px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--background);
  color: inherit;
}
.primary, .error-action {
  min-height: 38px;
  padding: 7px 12px;
  border: 0;
  border-radius: 8px;
  background: var(--accent);
  color: #fff;
  font-weight: 650;
}
.footer {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 2px;
  padding: 7px 9px;
  border-top: 1px solid var(--border);
}
.footer button { color: var(--muted); }
.footer button:hover { color: var(--foreground); }
.error-action { margin-top: 10px; }
[hidden] { display: none !important; }
@media (prefers-color-scheme: dark) {
  :host {
    --background: #181c25;
    --border: #343b4a;
    --foreground: #f2f4f7;
    --muted: #a8b0bf;
    --hover: #252b37;
    --accent: #77a6ff;
    --accent-soft: #1d2a40;
    --error: #ffb4ab;
    --error-background: #321d1b;
  }
}
`;

const LABELS: Record<ReaderAction, string> = {
  translate: "翻譯",
  explain: "白話解釋",
  summarize: "摘要",
  ask: "詢問這段",
};
const TITLES: Record<ReaderAction, string> = {
  translate: "忠實翻譯",
  explain: "白話解釋",
  summarize: "重點摘要",
  ask: "這段問答",
};

export interface SelectionAssistantCallbacks {
  onClose(): void;
  onOpenSettings(): void;
  onRetry(): void;
  onAction(action: ReaderAction): void;
  onAsk(question: string): void;
  onSave(
    source: string,
    result: string,
    action: ReaderAction,
  ): void | Promise<void>;
}

export interface SelectionAssistant {
  showToolbar(anchor: DOMRect): void;
  showLoading(anchor: DOMRect, action: ReaderAction): void;
  showResult(
    anchor: DOMRect,
    action: ReaderAction,
    source: string,
    text: string,
  ): void;
  showError(
    anchor: DOMRect,
    text: string,
    action?: "settings" | "retry",
  ): void;
  showQuestion(anchor: DOMRect, source: string): void;
  hide(): void;
}

function button(label: string, className = ""): HTMLButtonElement {
  const node = document.createElement("button");
  node.type = "button";
  node.className = className;
  node.textContent = label;
  return node;
}

export function createSelectionAssistant(
  callbacks: SelectionAssistantCallbacks,
): SelectionAssistant {
  const host = document.createElement("div");
  host.hidden = true;
  const root = host.attachShadow({ mode: "closed" });
  const style = document.createElement("style");
  style.textContent = CSS;

  const toolbar = document.createElement("div");
  toolbar.className = "toolbar";
  for (const action of READER_ACTIONS) {
    const control = button(LABELS[action]);
    control.addEventListener("click", () => callbacks.onAction(action));
    toolbar.append(control);
  }
  const more = button("⋯", "more");
  more.setAttribute("aria-label", "更多操作");
  const menu = document.createElement("div");
  menu.className = "menu";
  menu.hidden = true;
  const settings = button("開啟設定");
  settings.addEventListener("click", callbacks.onOpenSettings);
  menu.append(settings);
  more.addEventListener("click", () => {
    menu.hidden = !menu.hidden;
  });
  toolbar.append(more, menu);

  const card = document.createElement("div");
  card.className = "card";
  card.hidden = true;
  const header = document.createElement("div");
  header.className = "header";
  const title = document.createElement("div");
  title.className = "title";
  const tabs = document.createElement("div");
  tabs.className = "tabs";
  const tabControls = (["translate", "explain", "summarize"] as const).map(
    (readerAction) => {
      const control = button(LABELS[readerAction]);
      control.addEventListener("click", () => callbacks.onAction(readerAction));
      tabs.append(control);
      return { action: readerAction, control };
    },
  );
  const close = button("×", "close");
  close.setAttribute("aria-label", "關閉閱讀助手");
  close.addEventListener("click", callbacks.onClose);
  header.append(title, tabs, close);

  const body = document.createElement("div");
  body.className = "body";
  const source = document.createElement("blockquote");
  source.className = "source";
  source.hidden = true;
  const result = document.createElement("div");
  result.className = "result";
  result.setAttribute("role", "status");
  result.setAttribute("aria-live", "polite");
  const question = document.createElement("form");
  question.className = "question";
  question.hidden = true;
  const questionInput = document.createElement("input");
  questionInput.placeholder = "你想知道什麼？";
  questionInput.setAttribute("aria-label", "詢問這段文字");
  const submitQuestion = button("送出", "primary");
  submitQuestion.type = "submit";
  question.append(questionInput, submitQuestion);
  question.addEventListener("submit", (event) => {
    event.preventDefault();
    const value = questionInput.value.trim();
    if (value) callbacks.onAsk(value);
  });
  const errorAction = button("", "error-action");
  errorAction.hidden = true;
  let currentErrorAction: "settings" | "retry" | undefined;
  errorAction.addEventListener("click", () => {
    if (currentErrorAction === "settings") callbacks.onOpenSettings();
    else callbacks.onRetry();
  });
  body.append(source, result, question, errorAction);

  const footer = document.createElement("div");
  footer.className = "footer";
  footer.hidden = true;
  const quote = button("引用原文");
  const ask = button("詢問這段");
  const copy = button("複製");
  const save = button("儲存");
  footer.append(quote, ask, copy, save);
  let currentSource = "";
  let currentResult = "";
  let currentAction: ReaderAction = "translate";
  quote.addEventListener("click", () => {
    source.hidden = !source.hidden;
    quote.textContent = source.hidden ? "引用原文" : "隱藏原文";
  });
  ask.addEventListener("click", () => {
    if (currentAnchor) showQuestion(currentAnchor, currentSource);
  });
  copy.addEventListener("click", () => {
    const copied = navigator.clipboard?.writeText(currentResult);
    if (!copied) {
      copy.textContent = "複製失敗";
      return;
    }
    void copied.then(
      () => {
        copy.textContent = "已複製";
        window.setTimeout(() => (copy.textContent = "複製"), 1_500);
      },
      () => (copy.textContent = "複製失敗"),
    );
  });
  save.addEventListener("click", () => {
    void Promise.resolve(
      callbacks.onSave(currentSource, currentResult, currentAction),
    ).then(
      () => {
        save.textContent = "已儲存";
        window.setTimeout(() => (save.textContent = "儲存"), 1_500);
      },
      () => (save.textContent = "儲存失敗"),
    );
  });
  card.append(header, body, footer);
  root.append(style, toolbar, card);
  host.addEventListener("pointerdown", (event) => event.stopPropagation());
  host.addEventListener("pointerup", (event) => event.stopPropagation());
  document.documentElement.append(host);

  let currentAnchor: DOMRect | null = null;
  const position = (anchor: DOMRect) => {
    currentAnchor = anchor;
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
  };
  const selectTab = (action: ReaderAction) => {
    for (const tab of tabControls) {
      tab.control.classList.toggle("active", tab.action === action);
    }
  };
  const showCard = (anchor: DOMRect, action: ReaderAction) => {
    toolbar.hidden = true;
    menu.hidden = true;
    card.hidden = false;
    card.classList.toggle("error", false);
    title.textContent = TITLES[action];
    selectTab(action);
    position(anchor);
  };
  const showQuestion = (anchor: DOMRect, selectedText: string) => {
    currentSource = selectedText;
    currentAction = "ask";
    showCard(anchor, "ask");
    result.hidden = true;
    source.hidden = true;
    question.hidden = false;
    errorAction.hidden = true;
    footer.hidden = true;
    questionInput.value = "";
    questionInput.focus();
  };

  return {
    showToolbar(anchor) {
      card.hidden = true;
      toolbar.hidden = false;
      menu.hidden = true;
      position(anchor);
    },
    showLoading(anchor, action) {
      currentAction = action;
      showCard(anchor, action);
      result.hidden = false;
      result.textContent = `${LABELS[action]}中…`;
      source.hidden = true;
      question.hidden = true;
      errorAction.hidden = true;
      footer.hidden = true;
    },
    showResult(anchor, action, selectedText, text) {
      currentSource = selectedText;
      currentResult = text;
      currentAction = action;
      showCard(anchor, action);
      result.hidden = false;
      result.textContent = text;
      source.textContent = selectedText;
      source.hidden = true;
      quote.textContent = "引用原文";
      question.hidden = true;
      errorAction.hidden = true;
      footer.hidden = false;
    },
    showError(anchor, text, nextAction) {
      showCard(anchor, currentAction);
      card.classList.toggle("error", true);
      result.hidden = false;
      result.textContent = text;
      source.hidden = true;
      question.hidden = true;
      currentErrorAction = nextAction;
      errorAction.hidden = !nextAction;
      errorAction.textContent =
        nextAction === "settings" ? "開啟設定" : "重試";
      footer.hidden = true;
    },
    showQuestion,
    hide() {
      host.hidden = true;
    },
  };
}
