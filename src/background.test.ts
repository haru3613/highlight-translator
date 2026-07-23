import { beforeEach, describe, expect, it, vi } from "vitest";
import { ACTIVE_CONTEXT_KEY, OPEN_PANEL, RUN_ACTION } from "./messages";

const settings = vi.hoisted(() => ({
  value: { apiKey: "", model: "gpt-5.4-mini" },
}));
const runReaderAction = vi.hoisted(() => vi.fn());
const openPanel = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
const setSession = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));

vi.mock("./settings", () => ({
  loadSettings: () => Promise.resolve({ ...settings.value }),
}));
vi.mock("./openai", () => ({ runReaderAction }));

async function messageListener(): Promise<
  (message: unknown, sender?: unknown) => unknown
> {
  let listener:
    | ((message: unknown, sender?: unknown) => unknown)
    | undefined;
  vi.stubGlobal("defineBackground", (main: () => void) => main());
  vi.stubGlobal("browser", {
    runtime: {
      onMessage: {
        addListener: (
          next: (message: unknown, sender?: unknown) => unknown,
        ) => {
          listener = next;
        },
      },
    },
    sidePanel: { open: openPanel },
    storage: {
      session: { set: setSession },
      local: { get: vi.fn(), set: vi.fn() },
    },
  });

  await import("../entrypoints/background");
  if (!listener) throw new Error("Message listener was not registered");
  return listener;
}

describe("background translation errors", () => {
  beforeEach(() => {
    vi.resetModules();
    runReaderAction.mockReset();
    openPanel.mockClear();
    setSession.mockClear();
    settings.value = { apiKey: "", model: "gpt-5.4-mini" };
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

    await expect(
      listener(
        {
          type: OPEN_PANEL,
          text: "A".repeat(501),
          action: "summarize",
        },
        { tab: { id: 42 } },
      ),
    ).resolves.toEqual({ ok: true });

    expect(setSession).toHaveBeenCalledWith({
      [ACTIVE_CONTEXT_KEY]: {
        text: "A".repeat(501),
        action: "summarize",
      },
    });
    expect(openPanel).toHaveBeenCalledWith({ tabId: 42 });
  });
});
