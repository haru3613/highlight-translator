import { expect, it, vi } from "vitest";
import {
  GET_PANEL_CONTEXT,
  PANEL_CONTEXT_READY,
  RUN_ACTION,
  type ReaderContext,
} from "./messages";

class FakeClassList {
  readonly values = new Set<string>();

  toggle(name: string, force?: boolean): void {
    if (force ?? !this.values.has(name)) this.values.add(name);
    else this.values.delete(name);
  }
}

class FakeElement {
  classList = new FakeClassList();
  dataset: Record<string, string> = {};
  hidden = false;
  textContent = "";
  value = "";
  private listeners = new Map<string, (event: Event) => void>();

  addEventListener(type: string, listener: (event: Event) => void): void {
    this.listeners.set(type, listener);
  }

  click(): void {
    this.listeners.get("click")?.({} as Event);
  }

  focus(): void {}
}

it("loads only the active tab's latest side-panel context once", async () => {
  const elements = new Map(
    [
      "empty",
      "content",
      "result",
      "source",
      "eyebrow",
      "question",
      "questionInput",
      "errorAction",
      "footer",
      "copy",
      "save",
    ].map((id) => [id, new FakeElement()]),
  );
  const tabs = ["translate", "explain", "summarize", "ask"].map((action) => {
    const tab = new FakeElement();
    tab.dataset.action = action;
    return tab;
  });
  const firstContext: ReaderContext = {
    id: "context-1",
    text: "Long selected text",
    action: "summarize",
  };
  let context: ReaderContext = firstContext;
  let onMessage: ((message: unknown) => void) | undefined;
  let onActivated:
    | ((activeInfo: { tabId: number; windowId: number }) => void)
    | undefined;
  let requestId = 0;
  let contextAvailable = false;
  let resolveFirstContext:
    | ((response: { ok: true; context: ReaderContext }) => void)
    | undefined;
  const firstContextResponse = new Promise<{ ok: true; context: ReaderContext }>(
    (resolve) => {
      resolveFirstContext = resolve;
    },
  );
  let resolveActiveContext:
    | ((response: { ok: true; context: ReaderContext }) => void)
    | undefined;
  const activeContextResponse = new Promise<{ ok: true; context: ReaderContext }>(
    (resolve) => {
      resolveActiveContext = resolve;
    },
  );
  const sendMessage = vi.fn(async (message: Record<string, unknown>) => {
    if (message.type === GET_PANEL_CONTEXT) {
      if (message.tabId === 42) return firstContextResponse;
      if (message.contextId === undefined) return activeContextResponse;
      return contextAvailable
        ? { ok: true, context }
        : { ok: false, error: "找不到這個分頁的選取內容。" };
    }
    if (message.type === RUN_ACTION) {
      return {
        ok: false,
        error: "請先設定 OpenAI API key。",
        action: "settings",
      };
    }
  });

  vi.stubGlobal("document", {
    getElementById: (id: string) => elements.get(id) ?? null,
    querySelectorAll: () => tabs,
  });
  vi.stubGlobal("browser", {
    runtime: {
      onMessage: {
        addListener: (listener: (message: unknown) => void) => {
          onMessage = listener;
        },
      },
      openOptionsPage: vi.fn(),
      sendMessage,
    },
    tabs: {
      onActivated: {
        addListener: (
          listener: (activeInfo: { tabId: number; windowId: number }) => void,
        ) => {
          onActivated = listener;
        },
      },
      query: vi.fn().mockResolvedValue([{ id: 42, windowId: 1 }]),
    },
  });
  vi.stubGlobal("crypto", {
    randomUUID: () => `request-${++requestId}`,
  });
  vi.stubGlobal("navigator", {
    clipboard: { writeText: vi.fn().mockResolvedValue(undefined) },
  });
  vi.stubGlobal("window", {
    addEventListener: vi.fn(),
    setTimeout: vi.fn(),
  });

  await import("./sidepanel");
  await Promise.resolve();
  await Promise.resolve();

  expect(sendMessage).toHaveBeenCalledWith({
    type: GET_PANEL_CONTEXT,
    tabId: 42,
    contextId: undefined,
  });
  onMessage?.({
    type: PANEL_CONTEXT_READY,
    tabId: 7,
    contextId: "other-tab",
  });
  await Promise.resolve();
  expect(
    sendMessage.mock.calls.filter(([message]) => message.type === RUN_ACTION),
  ).toHaveLength(0);

  onActivated?.({ tabId: 7, windowId: 1 });
  resolveFirstContext?.({ ok: true, context: firstContext });
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
  expect(
    sendMessage.mock.calls.filter(([message]) => message.type === RUN_ACTION),
  ).toHaveLength(0);
  expect(elements.get("source")?.textContent).not.toBe(firstContext.text);

  expect(elements.get("content")?.hidden).toBe(true);
  expect(elements.get("empty")?.hidden).toBe(false);
  expect(sendMessage).toHaveBeenCalledWith({
    type: GET_PANEL_CONTEXT,
    tabId: 7,
    contextId: undefined,
  });

  context = {
    id: "context-2",
    text: "New text in the active tab",
    action: "explain",
  };
  contextAvailable = true;
  onMessage?.({
    type: PANEL_CONTEXT_READY,
    tabId: 7,
    contextId: "context-2",
  });
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();

  expect(
    sendMessage.mock.calls.filter(([message]) => message.type === RUN_ACTION),
  ).toHaveLength(1);
  expect(sendMessage).toHaveBeenLastCalledWith({
    type: RUN_ACTION,
    id: "request-1",
    text: "New text in the active tab",
    action: "explain",
    question: "",
  });

  resolveActiveContext?.({ ok: true, context });
  onMessage?.({
    type: PANEL_CONTEXT_READY,
    tabId: 7,
    contextId: "context-2",
  });
  await Promise.resolve();
  await Promise.resolve();
  expect(
    sendMessage.mock.calls.filter(([message]) => message.type === RUN_ACTION),
  ).toHaveLength(1);

  onActivated?.({ tabId: 99, windowId: 2 });
  expect(sendMessage).not.toHaveBeenCalledWith({
    type: GET_PANEL_CONTEXT,
    tabId: 99,
    contextId: undefined,
  });
});
