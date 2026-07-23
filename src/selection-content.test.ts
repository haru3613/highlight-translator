import { beforeEach, describe, expect, it, vi } from "vitest";

const bubble = vi.hoisted(() => ({ hide: vi.fn(), show: vi.fn() }));
const validation = vi.hoisted(() => ({
  value: { ok: false, reason: "empty" } as
    | { ok: true; text: string }
    | { ok: false; reason: "empty" },
}));

vi.mock("./selection", () => ({
  createTranslationBubble: () => bubble,
  MAX_SELECTED_TEXT_LENGTH: 5_000,
  validateSelectedText: () => validation.value,
}));

describe("selection content script", () => {
  beforeEach(() => {
    vi.resetModules();
    bubble.hide.mockClear();
    bubble.show.mockClear();
    validation.value = { ok: false, reason: "empty" };
  });

  it("keeps the translation visible while scrolling or clicking elsewhere", async () => {
    let main: (() => void) | undefined;
    const documentHandlers = new Map<string, () => void>();
    const windowHandlers = new Map<string, () => void>();

    vi.stubGlobal("defineContentScript", (config: { main: () => void }) => {
      main = config.main;
      return config;
    });
    vi.stubGlobal("document", {
      addEventListener: (type: string, handler: () => void) =>
        documentHandlers.set(type, handler),
    });
    vi.stubGlobal("window", {
      addEventListener: (type: string, handler: () => void) =>
        windowHandlers.set(type, handler),
      getSelection: () => ({ rangeCount: 0, toString: () => "" }),
      setTimeout: (callback: () => void) => callback(),
    });

    await import("../entrypoints/selection.content");
    main?.();
    windowHandlers.get("scroll")?.();
    documentHandlers.get("pointerup")?.();

    expect(bubble.hide).not.toHaveBeenCalled();
  });

  it("shows a translation error returned by the background worker", async () => {
    const anchor = { bottom: 40, left: 20, top: 20 };
    let main: (() => void) | undefined;
    let pointerup: (() => void) | undefined;
    validation.value = { ok: true, text: "Hello" };

    vi.stubGlobal("defineContentScript", (config: { main: () => void }) => {
      main = config.main;
      return config;
    });
    vi.stubGlobal("document", {
      addEventListener: (type: string, handler: () => void) => {
        if (type === "pointerup") pointerup = handler;
      },
    });
    vi.stubGlobal("window", {
      addEventListener: vi.fn(),
      getSelection: () => ({
        rangeCount: 1,
        toString: () => "Hello",
        getRangeAt: () => ({ getBoundingClientRect: () => anchor }),
      }),
      setTimeout: (callback: () => void) => callback(),
    });
    vi.stubGlobal("browser", {
      runtime: {
        sendMessage: vi.fn().mockResolvedValue({
          ok: false,
          error: "請先設定 API key。",
          action: "settings",
        }),
      },
    });

    await import("../entrypoints/selection.content");
    main?.();
    pointerup?.();
    await Promise.resolve();
    await Promise.resolve();

    expect(bubble.show).toHaveBeenLastCalledWith(
      anchor,
      "請先設定 API key。",
      "error",
      "settings",
    );
  });
});
