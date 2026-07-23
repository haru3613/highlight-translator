export const TRANSLATE = "highlight-translator.translate" as const;
export const CANCEL = "highlight-translator.cancel" as const;

export interface TranslateMessage {
  type: typeof TRANSLATE;
  id: string;
  text: string;
}

export interface CancelMessage {
  type: typeof CANCEL;
  id: string;
}

export type TranslateResponse =
  | { ok: true; text: string }
  | { ok: false; error: string; action?: "settings" | "retry" };

export function isTranslateMessage(value: unknown): value is TranslateMessage {
  if (!value || typeof value !== "object") return false;
  const message = value as Record<string, unknown>;
  return (
    message.type === TRANSLATE &&
    typeof message.id === "string" &&
    message.id !== "" &&
    typeof message.text === "string"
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
