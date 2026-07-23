import { expect, it, vi } from "vitest";
import { createSelectionAssistant } from "./selection";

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
  placeholder = "";
  style: Record<string, string> = {};
  textContent = "";
  type = "";
  value = "";
  private listeners = new Map<string, (event: { preventDefault(): void }) => void>();

  addEventListener(
    type: string,
    listener: (event: { preventDefault(): void }) => void,
  ): void {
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
    this.listeners.get("click")?.({ preventDefault() {} });
  }

  focus(): void {}

  getBoundingClientRect(): { height: number; width: number } {
    return { height: 100, width: 320 };
  }

  setAttribute(): void {}

  submit(): void {
    this.listeners.get("submit")?.({ preventDefault() {} });
  }

  trigger(type: string, event: { preventDefault(): void }): void {
    this.listeners.get(type)?.(event);
  }
}

it("exposes distinct reader actions and keeps result controls outside the live region", async () => {
  const elements: FakeElement[] = [];
  const timers: Array<() => void> = [];
  const writeText = vi.fn().mockResolvedValue(undefined);
  const onAction = vi.fn();
  const onAsk = vi.fn();
  const onSave = vi.fn();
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

  const assistant = createSelectionAssistant({
    onClose: vi.fn(),
    onOpenSettings: vi.fn(),
    onRetry: vi.fn(),
    onAction,
    onAsk,
    onSave,
  });
  const anchor = { bottom: 40, left: 20, top: 20 } as DOMRect;
  const byText = (text: string) =>
    elements.find((element) => element.textContent === text);
  const result = elements.find((element) => element.className === "result");

  assistant.showToolbar(anchor);
  const stopPropagation = vi.fn();
  elements[0]?.trigger("pointerdown", {
    preventDefault() {},
    stopPropagation,
  } as unknown as { preventDefault(): void });
  expect(stopPropagation).toHaveBeenCalledOnce();
  byText("白話解釋")?.click();
  expect(onAction).toHaveBeenCalledWith("explain");

  assistant.showLoading(anchor, "explain");
  assistant.showError(anchor, "請先設定 API key。", "settings");
  expect(
    elements.find((element) => element.className === "title")?.textContent,
  ).toBe("白話解釋");

  assistant.showResult(anchor, "translate", "Hello", "你好");
  byText("複製")?.click();
  byText("儲存")?.click();
  await Promise.resolve();

  expect(writeText).toHaveBeenCalledWith("你好");
  expect(onSave).toHaveBeenCalledWith("Hello", "你好", "translate");
  expect(result?.children).toEqual([]);
  timers.forEach((timer) => timer());

  assistant.showQuestion(anchor, "Hello");
  const input = elements.find(
    (element) => element.placeholder === "你想知道什麼？",
  );
  const form = elements.find((element) => element.className === "question");
  if (input) input.value = "這句話的前提是什麼？";
  form?.submit();
  expect(onAsk).toHaveBeenCalledWith("這句話的前提是什麼？");
});
