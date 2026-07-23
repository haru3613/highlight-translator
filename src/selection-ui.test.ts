import { expect, it, vi } from "vitest";
import { createTranslationBubble } from "./selection";

class FakeClassList {
  values = new Set<string>();

  toggle(name: string, force?: boolean): void {
    if (force ?? !this.values.has(name)) this.values.add(name);
    else this.values.delete(name);
  }
}

class FakeElement {
  children: FakeElement[] = [];
  classList = new FakeClassList();
  className = "";
  hidden = false;
  style: Record<string, string> = {};
  textContent = "";
  type = "";
  private listeners = new Map<string, () => void>();

  addEventListener(type: string, listener: () => void): void {
    this.listeners.set(type, listener);
  }

  append(...children: FakeElement[]): void {
    this.children.push(...children);
  }

  attachShadow(): FakeElement {
    const root = new FakeElement();
    this.children.push(root);
    return root;
  }

  click(): void {
    this.listeners.get("click")?.();
  }

  getBoundingClientRect(): { height: number; width: number } {
    return { height: 100, width: 320 };
  }

  setAttribute(): void {}
}

it("offers copy and settings actions without placing buttons in the live region", async () => {
  const elements: FakeElement[] = [];
  const timers: Array<() => void> = [];
  const writeText = vi.fn().mockResolvedValue(undefined);
  const onOpenSettings = vi.fn();
  vi.stubGlobal("document", {
    createElement: () => {
      const element = new FakeElement();
      elements.push(element);
      return element;
    },
    documentElement: { append: vi.fn() },
  });
  vi.stubGlobal("navigator", { clipboard: { writeText } });
  vi.stubGlobal("window", {
    innerHeight: 800,
    innerWidth: 1200,
    setTimeout: (callback: () => void) => {
      timers.push(callback);
      return 1;
    },
  });

  const bubble = createTranslationBubble({
    onClose: vi.fn(),
    onOpenSettings,
    onRetry: vi.fn(),
  });
  const anchor = { bottom: 40, left: 20, top: 20 } as DOMRect;
  const action = elements.find((element) => element.className === "action");
  const result = elements.find((element) => element.className === "result");

  bubble.show(anchor, "翻譯結果", "success", "copy");
  action?.click();
  await Promise.resolve();

  expect(writeText).toHaveBeenCalledWith("翻譯結果");
  expect(action?.textContent).toBe("已複製");
  expect(result?.children).toEqual([]);
  timers[0]?.();
  expect(action?.textContent).toBe("複製");

  bubble.show(anchor, "請先設定 API key。", "error", "settings");
  action?.click();
  expect(onOpenSettings).toHaveBeenCalledOnce();

  vi.stubGlobal("navigator", {});
  bubble.show(anchor, "翻譯結果", "success", "copy");
  expect(() => action?.click()).not.toThrow();
  expect(action?.textContent).toBe("複製失敗");
});
