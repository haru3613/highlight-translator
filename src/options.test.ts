import { beforeEach, describe, expect, it, vi } from "vitest";

const settingsState = vi.hoisted(() => ({
  value: { apiKey: "", model: "gpt-5.4-mini" },
}));

vi.mock("./settings", () => ({
  DEFAULT_SETTINGS: { apiKey: "", model: "gpt-5.4-mini" },
  loadSettings: () => Promise.resolve({ ...settingsState.value }),
  saveSettings: vi.fn(),
}));

class FakeClassList {
  readonly values = new Set<string>();

  toggle(name: string, force?: boolean): void {
    if (force ?? !this.values.has(name)) this.values.add(name);
    else this.values.delete(name);
  }
}

class FakeElement {
  classList = new FakeClassList();
  hidden = false;
  placeholder = "";
  textContent = "";
  value = "";
  private listeners = new Map<string, () => void>();

  addEventListener(type: string, listener: () => void): void {
    this.listeners.set(type, listener);
  }
}

describe("options UI", () => {
  beforeEach(() => {
    vi.resetModules();
    settingsState.value = { apiKey: "", model: "gpt-5.4-mini" };
  });

  it("shows the first-run state when no API key is stored", async () => {
    const elements = new Map(
      ["apiKey", "model", "keyState", "save", "clear", "status"].map(
        (id) => [id, new FakeElement()],
      ),
    );
    vi.stubGlobal("document", {
      getElementById: (id: string) => elements.get(id) ?? null,
    });

    await import("./options");
    await Promise.resolve();
    await Promise.resolve();

    expect(elements.get("keyState")?.textContent).toBe("尚未設定");
    expect(elements.get("save")?.textContent).toBe("儲存並開始使用");
    expect(elements.get("clear")?.hidden).toBe(true);
  });

  it("shows the ready state when an API key is stored", async () => {
    settingsState.value = { apiKey: "sk-test", model: "gpt-5.4-mini" };
    const elements = new Map(
      ["apiKey", "model", "keyState", "save", "clear", "status"].map(
        (id) => [id, new FakeElement()],
      ),
    );
    vi.stubGlobal("document", {
      getElementById: (id: string) => elements.get(id) ?? null,
    });

    await import("./options");
    await Promise.resolve();
    await Promise.resolve();

    expect(elements.get("keyState")?.textContent).toBe("API key 已設定");
    expect(elements.get("save")?.textContent).toBe("儲存變更");
    expect(elements.get("clear")?.hidden).toBe(false);
  });
});
