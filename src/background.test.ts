import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  CLOSE_PANEL,
  GET_PANEL_CONTEXT,
  OPEN_PANEL,
  PANEL_CONTEXT_READY,
  panelContextKey,
  RUN_ACTION,
} from "./messages";

const settings = vi.hoisted(() => ({
  value: { apiKey: "", model: "gpt-5.4-mini" },
}));
const runReaderAction = vi.hoisted(() => vi.fn());
const closePanel = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
const openPanel = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
const setSession = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
const getSession = vi.hoisted(() => vi.fn().mockResolvedValue({}));
const removeSession = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
const sendMessage = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
const createTab = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));

vi.mock("./settings", () => ({
  loadSettings: () => Promise.resolve({ ...settings.value }),
}));
vi.mock("./openai", () => ({ runReaderAction }));

async function backgroundListeners(): Promise<{
  message: (message: unknown, sender?: unknown) => unknown;
  installed: (details: { reason: string }) => void;
}> {
  let listener:
    | ((message: unknown, sender?: unknown) => unknown)
    | undefined;
  let installedListener: ((details: { reason: string }) => void) | undefined;
  vi.stubGlobal("defineBackground", (main: () => void) => main());
  vi.stubGlobal("browser", {
    runtime: {
      getURL: (path: string) =>
        `chrome-extension://test/${path.replace(/^\//, "")}`,
      sendMessage,
      onInstalled: {
        addListener: (next: (details: { reason: string }) => void) => {
          installedListener = next;
        },
      },
      onMessage: {
        addListener: (
          next: (message: unknown, sender?: unknown) => unknown,
        ) => {
          listener = next;
        },
      },
    },
    tabs: { create: createTab },
    sidePanel: { close: closePanel, open: openPanel },
    storage: {
      session: {
        get: getSession,
        remove: removeSession,
        set: setSession,
      },
      local: { get: vi.fn(), set: vi.fn() },
    },
  });

  await import("../entrypoints/background");
  if (!listener) throw new Error("Message listener was not registered");
  if (!installedListener) throw new Error("Install listener was not registered");
  return { message: listener, installed: installedListener };
}

async function messageListener(): Promise<
  (message: unknown, sender?: unknown) => unknown
> {
  return (await backgroundListeners()).message;
}

describe("background translation errors", () => {
  beforeEach(() => {
    vi.resetModules();
    runReaderAction.mockReset();
    closePanel.mockClear();
    openPanel.mockClear();
    getSession.mockClear();
    removeSession.mockClear();
    sendMessage.mockClear();
    setSession.mockClear();
    createTab.mockClear();
    vi.stubGlobal("crypto", { randomUUID: () => "context-1" });
    settings.value = { apiKey: "", model: "gpt-5.4-mini" };
  });

  it("opens onboarding only after a fresh install", async () => {
    const { installed } = await backgroundListeners();

    installed({ reason: "update" });
    expect(createTab).not.toHaveBeenCalled();

    installed({ reason: "install" });
    expect(createTab).toHaveBeenCalledWith({
      url: "chrome-extension://test/options.html?onboarding=1",
    });
  });

  it("directs a missing-key error to extension settings", async () => {
    const listener = await messageListener();
    await expect(
      listener({
        type: RUN_ACTION,
        id: "request-1",
        text: "Hello",
        action: "translate",
      }),
    ).resolves.toEqual({
      ok: false,
      error: "請先設定 OpenAI API key。",
      action: "settings",
    });
  });

  it("turns an invalid key into a friendly settings action", async () => {
    settings.value.apiKey = "sk-test";
    runReaderAction.mockRejectedValue(
      new Error("OpenAI API: Incorrect API key provided"),
    );
    const listener = await messageListener();

    await expect(
      listener({
        type: RUN_ACTION,
        id: "request-2",
        text: "Hello",
        action: "explain",
      }),
    ).resolves.toEqual({
      ok: false,
      error: "OpenAI API key 無效，請更新設定。",
      action: "settings",
    });
  });

  it("turns other failures into a short retry message", async () => {
    settings.value.apiKey = "sk-test";
    runReaderAction.mockRejectedValue(new TypeError("fetch failed"));
    const listener = await messageListener();

    await expect(
      listener({
        type: RUN_ACTION,
        id: "request-3",
        text: "Hello",
        action: "summarize",
      }),
    ).resolves.toEqual({
      ok: false,
      error: "處理失敗，請稍後重試。",
      action: "retry",
    });
  });

  it("opens the native side panel with transient selection context", async () => {
    const listener = await messageListener();

    const opened = listener(
      {
        type: OPEN_PANEL,
        text: "A".repeat(501),
        action: "summarize",
      },
      { tab: { id: 42 } },
    );
    expect(openPanel).toHaveBeenCalledWith({ tabId: 42 });
    await expect(opened).resolves.toEqual({ ok: true });

    expect(setSession).toHaveBeenCalledWith({
      [panelContextKey(42)]: {
        id: "context-1",
        text: "A".repeat(501),
        action: "summarize",
      },
    });
    expect(sendMessage).toHaveBeenCalledWith({
      type: PANEL_CONTEXT_READY,
      tabId: 42,
      contextId: "context-1",
    });

    await expect(
      listener({
        type: GET_PANEL_CONTEXT,
        tabId: 42,
        contextId: "context-1",
      }),
    ).resolves.toEqual({
      ok: true,
      context: {
        id: "context-1",
        text: "A".repeat(501),
        action: "summarize",
      },
    });
    expect(removeSession).toHaveBeenCalledWith(panelContextKey(42));

    await expect(
      listener({
        type: GET_PANEL_CONTEXT,
        tabId: 7,
        contextId: "context-1",
      }),
    ).resolves.toEqual({
      ok: false,
      error: "這個選取內容已被較新的操作取代。",
    });
  });

  it("closes the global side panel for the requesting window", async () => {
    const listener = await messageListener();

    await listener(
      { type: CLOSE_PANEL },
      { tab: { id: 42, windowId: 9 } },
    );

    expect(closePanel).toHaveBeenCalledWith({ windowId: 9 });
  });

  it("does not consume an older context after a newer selection arrives", async () => {
    let releaseFirstSave: (() => void) | undefined;
    const firstSave = new Promise<void>((resolve) => {
      releaseFirstSave = resolve;
    });
    setSession
      .mockImplementationOnce(() => firstSave)
      .mockResolvedValueOnce(undefined);
    let nextContext = 0;
    vi.stubGlobal("crypto", {
      randomUUID: () => `context-${++nextContext}`,
    });
    const listener = await messageListener();

    const firstOpen = listener(
      { type: OPEN_PANEL, text: "A".repeat(501), action: "summarize" },
      { tab: { id: 42 } },
    );
    const firstRead = listener({
      type: GET_PANEL_CONTEXT,
      tabId: 42,
      contextId: "context-1",
    });
    await listener(
      { type: OPEN_PANEL, text: "B".repeat(501), action: "explain" },
      { tab: { id: 42 } },
    );
    releaseFirstSave?.();

    await expect(firstOpen).resolves.toEqual({ ok: true });
    await expect(firstRead).resolves.toEqual({
      ok: false,
      error: "這個選取內容已被較新的操作取代。",
    });
    expect(removeSession).not.toHaveBeenCalled();
  });

  it("does not delete a newer context when an older panel open fails", async () => {
    let rejectFirstSave: ((error: Error) => void) | undefined;
    const firstSave = new Promise<void>((_resolve, reject) => {
      rejectFirstSave = reject;
    });
    setSession
      .mockImplementationOnce(() => firstSave)
      .mockResolvedValueOnce(undefined);
    let nextContext = 0;
    vi.stubGlobal("crypto", {
      randomUUID: () => `context-${++nextContext}`,
    });
    const listener = await messageListener();

    const firstOpen = listener(
      { type: OPEN_PANEL, text: "A".repeat(501), action: "summarize" },
      { tab: { id: 42 } },
    );
    await listener(
      { type: OPEN_PANEL, text: "B".repeat(501), action: "explain" },
      { tab: { id: 42 } },
    );
    rejectFirstSave?.(new Error("storage failed"));

    await expect(firstOpen).resolves.toEqual({
      ok: false,
      error: "無法開啟閱讀助手。",
    });
    expect(removeSession).not.toHaveBeenCalled();
  });
});
