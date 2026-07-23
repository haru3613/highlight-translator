import { beforeEach, describe, expect, it, vi } from "vitest";
import { CLOSE_PANEL, OPEN_PANEL, RUN_ACTION } from "./messages";

const assistant = vi.hoisted(() => ({
  hide: vi.fn(),
  showError: vi.fn(),
  showLoading: vi.fn(),
  showQuestion: vi.fn(),
  showResult: vi.fn(),
  showToolbar: vi.fn(),
}));
const state = vi.hoisted(() => ({
  callbacks: null as null | {
    onAction(action: "translate" | "explain" | "summarize" | "ask"): void;
  },
  presentation: "card" as "card" | "panel",
  validation: { ok: false, reason: "empty" } as
    | { ok: true; text: string }
    | { ok: false; reason: "empty" },
}));

vi.mock("./selection", () => ({
  createSelectionAssistant: (callbacks: typeof state.callbacks) => {
    state.callbacks = callbacks;
    return assistant;
  },
  getSelectionPresentation: () => state.presentation,
  MAX_SELECTED_TEXT_LENGTH: 5_000,
  validateSelectedText: () => state.validation,
}));

describe("selection content script", () => {
  beforeEach(() => {
    vi.resetModules();
    for (const method of Object.values(assistant)) method.mockClear();
    state.callbacks = null;
    state.presentation = "card";
    state.validation = { ok: false, reason: "empty" };
  });

  it("closes on an outside click without blocking a new drag selection", async () => {
    let main: (() => void) | undefined;
    const documentHandlers = new Map<
      string,
      (event?: { clientX: number; clientY: number }) => void
    >();
    const anchor = { bottom: 40, left: 20, top: 20 };
    state.validation = { ok: true, text: "Hello" };

    vi.stubGlobal("defineContentScript", (config: { main: () => void }) => {
      main = config.main;
      return config;
    });
    vi.stubGlobal("document", {
      addEventListener: (
        type: string,
        handler: (event?: { clientX: number; clientY: number }) => void,
      ) =>
        documentHandlers.set(type, handler),
    });
    vi.stubGlobal("window", {
      getSelection: () => ({
        rangeCount: 1,
        toString: () => "Hello",
        getRangeAt: () => ({ getBoundingClientRect: () => anchor }),
      }),
      setTimeout: (callback: () => void) => callback(),
    });
    const sendMessage = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("browser", {
      runtime: { sendMessage },
    });

    await import("../entrypoints/selection.content");
    main?.();
    documentHandlers.get("pointerup")?.();

    expect(assistant.showToolbar).toHaveBeenCalledWith(anchor);
    assistant.showToolbar.mockClear();
    documentHandlers.get("pointerdown")?.({ clientX: 10, clientY: 10 });
    documentHandlers.get("pointerup")?.({ clientX: 10, clientY: 10 });
    expect(assistant.hide).toHaveBeenCalledOnce();
    expect(assistant.showToolbar).not.toHaveBeenCalled();
    expect(sendMessage).toHaveBeenCalledWith({ type: CLOSE_PANEL });

    documentHandlers.get("pointerdown")?.({ clientX: 10, clientY: 10 });
    documentHandlers.get("pointerup")?.({ clientX: 30, clientY: 10 });
    expect(assistant.showToolbar).toHaveBeenCalledWith(anchor);
  });

  it("shows the toolbar first, then runs the chosen short-text action", async () => {
    const anchor = { bottom: 40, left: 20, top: 20 };
    let main: (() => void) | undefined;
    let pointerup: (() => void) | undefined;
    state.validation = { ok: true, text: "Hello" };
    const sendMessage = vi.fn().mockResolvedValue({
      ok: true,
      text: "實際意思",
    });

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
      getSelection: () => ({
        rangeCount: 1,
        toString: () => "Hello",
        getRangeAt: () => ({ getBoundingClientRect: () => anchor }),
      }),
      setTimeout: (callback: () => void) => callback(),
    });
    vi.stubGlobal("crypto", { randomUUID: () => "request-1" });
    vi.stubGlobal("browser", {
      runtime: { sendMessage, openOptionsPage: vi.fn() },
    });

    await import("../entrypoints/selection.content");
    main?.();
    pointerup?.();

    expect(assistant.showToolbar).toHaveBeenCalledWith(anchor);
    expect(sendMessage).not.toHaveBeenCalled();

    state.callbacks?.onAction("explain");
    await Promise.resolve();
    await Promise.resolve();

    expect(sendMessage).toHaveBeenCalledWith({
      type: RUN_ACTION,
      id: "request-1",
      text: "Hello",
      action: "explain",
      question: "",
    });
    expect(assistant.showResult).toHaveBeenCalledWith(
      anchor,
      "explain",
      "Hello",
      "實際意思",
    );
  });

  it("routes long selections to the native side panel", async () => {
    const anchor = { bottom: 40, left: 20, top: 20 };
    let main: (() => void) | undefined;
    const documentHandlers = new Map<
      string,
      (event?: { clientX: number; clientY: number }) => void
    >();
    state.validation = { ok: true, text: "A".repeat(501) };
    state.presentation = "panel";
    const sendMessage = vi.fn().mockResolvedValue({ ok: true });

    vi.stubGlobal("defineContentScript", (config: { main: () => void }) => {
      main = config.main;
      return config;
    });
    vi.stubGlobal("document", {
      addEventListener: (
        type: string,
        handler: (event?: { clientX: number; clientY: number }) => void,
      ) => {
        documentHandlers.set(type, handler);
      },
    });
    vi.stubGlobal("window", {
      getSelection: () => ({
        rangeCount: 1,
        toString: () => "A".repeat(501),
        getRangeAt: () => ({ getBoundingClientRect: () => anchor }),
      }),
      setTimeout: (callback: () => void) => callback(),
    });
    vi.stubGlobal("browser", {
      runtime: { sendMessage, openOptionsPage: vi.fn() },
    });

    await import("../entrypoints/selection.content");
    main?.();
    documentHandlers.get("pointerup")?.();
    state.callbacks?.onAction("summarize");
    await Promise.resolve();
    await Promise.resolve();

    expect(sendMessage).toHaveBeenCalledWith({
      type: OPEN_PANEL,
      text: "A".repeat(501),
      action: "summarize",
    });
    documentHandlers.get("pointerdown")?.({ clientX: 10, clientY: 10 });
    expect(sendMessage).toHaveBeenCalledWith({ type: CLOSE_PANEL });
    expect(assistant.showLoading).not.toHaveBeenCalled();
  });
});
