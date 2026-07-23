export const RUN_ACTION = "highlight-translator.run-action" as const;
export const CANCEL = "highlight-translator.cancel" as const;
export const OPEN_PANEL = "highlight-translator.open-panel" as const;
export const SAVE_RESULT = "highlight-translator.save-result" as const;
export const ACTIVE_CONTEXT_KEY = "highlight-translator.active-context";
export const SAVED_RESULTS_KEY = "highlight-translator.saved-results";

export const READER_ACTIONS = [
  "translate",
  "explain",
  "summarize",
  "ask",
] as const;
export type ReaderAction = (typeof READER_ACTIONS)[number];

export interface RunActionMessage {
  type: typeof RUN_ACTION;
  id: string;
  text: string;
  action: ReaderAction;
  question?: string;
}

export interface CancelMessage {
  type: typeof CANCEL;
  id: string;
}

export interface OpenPanelMessage {
  type: typeof OPEN_PANEL;
  text: string;
  action: ReaderAction;
}

export interface SaveResultMessage {
  type: typeof SAVE_RESULT;
  source: string;
  result: string;
  action: ReaderAction;
}

export interface ReaderContext {
  text: string;
  action: ReaderAction;
}

export type RunActionResponse =
  | { ok: true; text: string }
  | { ok: false; error: string; action?: "settings" | "retry" };

function isReaderAction(value: unknown): value is ReaderAction {
  return READER_ACTIONS.includes(value as ReaderAction);
}

export function isRunActionMessage(value: unknown): value is RunActionMessage {
  if (!value || typeof value !== "object") return false;
  const message = value as Record<string, unknown>;
  return (
    message.type === RUN_ACTION &&
    typeof message.id === "string" &&
    message.id !== "" &&
    typeof message.text === "string" &&
    isReaderAction(message.action) &&
    (message.question === undefined || typeof message.question === "string")
  );
}

export function isCancelMessage(value: unknown): value is CancelMessage {
  if (!value || typeof value !== "object") return false;
  const message = value as Record<string, unknown>;
  return (
    message.type === CANCEL &&
    typeof message.id === "string" &&
    message.id !== ""
  );
}

export function isOpenPanelMessage(value: unknown): value is OpenPanelMessage {
  if (!value || typeof value !== "object") return false;
  const message = value as Record<string, unknown>;
  return (
    message.type === OPEN_PANEL &&
    typeof message.text === "string" &&
    isReaderAction(message.action)
  );
}

export function isSaveResultMessage(value: unknown): value is SaveResultMessage {
  if (!value || typeof value !== "object") return false;
  const message = value as Record<string, unknown>;
  return (
    message.type === SAVE_RESULT &&
    typeof message.source === "string" &&
    typeof message.result === "string" &&
    isReaderAction(message.action)
  );
}
