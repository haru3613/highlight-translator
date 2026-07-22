import { beforeEach, describe, expect, it, vi } from "vitest";

const bubble = vi.hoisted(() => ({ hide: vi.fn(), show: vi.fn() }));

vi.mock("./selection", () => ({
  createTranslationBubble: () => bubble,
  MAX_SELECTED_TEXT_LENGTH: 5_000,
  validateSelectedText: () => ({ ok: false, reason: "empty" }),
}));

describe("selection content script", () => {
  beforeEach(() => {
    bubble.hide.mockClear();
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
});
