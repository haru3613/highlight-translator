import { beforeEach, describe, expect, it, vi } from "vitest";
import { TRANSLATE } from "./messages";

const settings = vi.hoisted(() => ({
  value: { apiKey: "", model: "gpt-5.4-mini" },
}));
const translateWithOpenAI = vi.hoisted(() => vi.fn());

vi.mock("./settings", () => ({
  loadSettings: () => Promise.resolve({ ...settings.value }),
}));
vi.mock("./openai", () => ({ translateWithOpenAI }));

async function messageListener(): Promise<(message: unknown) => unknown> {
  let listener: ((message: unknown) => unknown) | undefined;
  vi.stubGlobal("defineBackground", (main: () => void) => main());
  vi.stubGlobal("browser", {
    runtime: {
      onMessage: {
        addListener: (next: (message: unknown) => unknown) => {
          listener = next;
        },
      },
    },
  });

  await import("../entrypoints/background");
  if (!listener) throw new Error("Message listener was not registered");
  return listener;
}

describe("background translation errors", () => {
  beforeEach(() => {
    vi.resetModules();
    translateWithOpenAI.mockReset();
    settings.value = { apiKey: "", model: "gpt-5.4-mini" };
  });

  it("directs a missing-key error to extension settings", async () => {
    const listener = await messageListener();
    await expect(
      listener({ type: TRANSLATE, id: "request-1", text: "Hello" }),
    ).resolves.toEqual({
      ok: false,
      error: "請先設定 OpenAI API key。",
      action: "settings",
    });
  });

  it("turns an invalid key into a friendly settings action", async () => {
    settings.value.apiKey = "sk-test";
    translateWithOpenAI.mockRejectedValue(
      new Error("OpenAI API: Incorrect API key provided"),
    );
    const listener = await messageListener();

    await expect(
      listener({ type: TRANSLATE, id: "request-2", text: "Hello" }),
    ).resolves.toEqual({
      ok: false,
      error: "OpenAI API key 無效，請更新設定。",
      action: "settings",
    });
  });

  it("turns other failures into a short retry message", async () => {
    settings.value.apiKey = "sk-test";
    translateWithOpenAI.mockRejectedValue(new TypeError("fetch failed"));
    const listener = await messageListener();

    await expect(
      listener({ type: TRANSLATE, id: "request-3", text: "Hello" }),
    ).resolves.toEqual({
      ok: false,
      error: "翻譯失敗，請稍後重試。",
      action: "retry",
    });
  });
});
