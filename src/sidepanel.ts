import {
  CANCEL,
  GET_PANEL_CONTEXT,
  isPanelContextReadyMessage,
  isReaderContext,
  RUN_ACTION,
  SAVE_RESULT,
  type ReaderAction,
  type ReaderContext,
  type RunActionResponse,
} from "./messages";

const LABELS: Record<ReaderAction, string> = {
  translate: "忠實翻譯",
  explain: "白話解釋",
  summarize: "重點摘要",
  ask: "這段問答",
};

function element<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing #${id}`);
  return node as T;
}

const empty = element<HTMLElement>("empty");
const content = element<HTMLElement>("content");
const result = element<HTMLElement>("result");
const source = element<HTMLElement>("source");
const eyebrow = element<HTMLElement>("eyebrow");
const question = element<HTMLFormElement>("question");
const questionInput = element<HTMLInputElement>("questionInput");
const errorAction = element<HTMLButtonElement>("errorAction");
const footer = element<HTMLElement>("footer");
const copy = element<HTMLButtonElement>("copy");
const save = element<HTMLButtonElement>("save");
const tabs = Array.from(
  document.querySelectorAll<HTMLButtonElement>("[data-action]"),
);
let context: ReaderContext | null = null;
let activeId: string | null = null;
let currentAction: ReaderAction = "translate";
let currentResult = "";
let retryQuestion = "";
let nextErrorAction: "settings" | "retry" | undefined;
let panelTabId: number | null = null;
let panelWindowId: number | null = null;
let loadedContextId = "";
let requestedContextId = "";

function selectTab(action: ReaderAction): void {
  currentAction = action;
  for (const tab of tabs) {
    tab.classList.toggle("active", tab.dataset.action === action);
  }
  eyebrow.textContent = LABELS[action];
}

function cancel(): void {
  if (!activeId) return;
  void browser.runtime.sendMessage({ type: CANCEL, id: activeId });
  activeId = null;
}

function showQuestion(): void {
  cancel();
  selectTab("ask");
  result.textContent = "";
  question.hidden = false;
  footer.hidden = true;
  errorAction.hidden = true;
  questionInput.focus();
}

async function run(action: ReaderAction, askedQuestion = ""): Promise<void> {
  if (!context) return;
  if (action === "ask" && !askedQuestion) {
    showQuestion();
    return;
  }
  cancel();
  selectTab(action);
  retryQuestion = askedQuestion;
  question.hidden = true;
  errorAction.hidden = true;
  footer.hidden = true;
  result.textContent = `${LABELS[action]}中…`;
  const id = crypto.randomUUID();
  activeId = id;
  try {
    const response = (await browser.runtime.sendMessage({
      type: RUN_ACTION,
      id,
      text: context.text,
      action,
      question: askedQuestion,
    })) as RunActionResponse;
    if (activeId !== id) return;
    activeId = null;
    if (!response?.ok) {
      result.textContent = response?.error || "處理失敗";
      nextErrorAction = response?.action;
      errorAction.hidden = !nextErrorAction;
      errorAction.textContent =
        nextErrorAction === "settings" ? "開啟設定" : "重試";
      return;
    }
    currentResult = response.text;
    result.textContent = response.text;
    footer.hidden = false;
  } catch (error) {
    if (activeId !== id) return;
    activeId = null;
    result.textContent =
      error instanceof Error ? error.message : String(error);
    nextErrorAction = "retry";
    errorAction.hidden = false;
    errorAction.textContent = "重試";
  }
}

function loadContext(next: unknown): void {
  if (!isReaderContext(next) || next.id === loadedContextId) return;
  loadedContextId = next.id;
  context = next;
  empty.hidden = true;
  content.hidden = false;
  source.textContent = context.text;
  void run(context.action);
}

function clearContext(): void {
  cancel();
  context = null;
  loadedContextId = "";
  requestedContextId = "";
  currentResult = "";
  empty.hidden = false;
  content.hidden = true;
  footer.hidden = true;
}

async function requestContext(contextId?: string): Promise<void> {
  if (panelTabId === null) return;
  const tabId = panelTabId;
  if (contextId) requestedContextId = contextId;
  const response = (await browser.runtime.sendMessage({
    type: GET_PANEL_CONTEXT,
    tabId,
    contextId,
  })) as
    | { ok: true; context: ReaderContext }
    | { ok: false; error: string };
  if (
    tabId === panelTabId &&
    response?.ok &&
    (!contextId || response.context.id === contextId) &&
    (!requestedContextId || response.context.id === requestedContextId)
  ) {
    loadContext(response.context);
  }
}

function activateTab(tabId: number): void {
  if (panelTabId === tabId) return;
  clearContext();
  panelTabId = tabId;
  void requestContext();
}

for (const tab of tabs) {
  tab.addEventListener("click", () => {
    void run(tab.dataset.action as ReaderAction);
  });
}
question.addEventListener("submit", (event) => {
  event.preventDefault();
  const value = questionInput.value.trim();
  if (value) void run("ask", value);
});
errorAction.addEventListener("click", () => {
  if (nextErrorAction === "settings") void browser.runtime.openOptionsPage();
  else void run(currentAction, retryQuestion);
});
copy.addEventListener("click", () => {
  void navigator.clipboard.writeText(currentResult).then(
    () => {
      copy.textContent = "已複製";
      window.setTimeout(() => (copy.textContent = "複製"), 1_500);
    },
    () => (copy.textContent = "複製失敗"),
  );
});
save.addEventListener("click", () => {
  if (!context || !currentResult) return;
  void browser.runtime
    .sendMessage({
      type: SAVE_RESULT,
      source: context.text,
      result: currentResult,
      action: currentAction,
    })
    .then(
      () => {
        save.textContent = "已儲存";
        window.setTimeout(() => (save.textContent = "儲存"), 1_500);
      },
      () => (save.textContent = "儲存失敗"),
    );
});
browser.runtime.onMessage.addListener((message) => {
  if (
    isPanelContextReadyMessage(message) &&
    message.tabId === panelTabId
  ) {
    void requestContext(message.contextId);
  }
});
browser.tabs.onActivated.addListener(({ tabId, windowId }) => {
  if (windowId === panelWindowId) activateTab(tabId);
});
void browser.tabs
  .query({ active: true, currentWindow: true })
  .then(([tab]) => {
    if (tab?.id === undefined) return;
    panelWindowId = tab.windowId;
    activateTab(tab.id);
  });
window.addEventListener("unload", cancel);
