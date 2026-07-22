import { DEFAULT_SETTINGS, loadSettings, saveSettings } from "./settings";

function element<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing #${id}`);
  return node as T;
}

function status(text: string, error = false): void {
  const node = element<HTMLElement>("status");
  node.textContent = text;
  node.classList.toggle("error", error);
}

async function main(): Promise<void> {
  const apiKey = element<HTMLInputElement>("apiKey");
  const model = element<HTMLInputElement>("model");
  let settings = await loadSettings();
  model.value = settings.model;
  apiKey.placeholder = settings.apiKey ? "已儲存；留空會保留原金鑰" : "sk-…";

  element<HTMLButtonElement>("save").addEventListener("click", () => {
    void (async () => {
      const nextKey = apiKey.value.trim() || settings.apiKey;
      if (!nextKey) {
        status("請貼上 OpenAI API key。", true);
        return;
      }
      settings = {
        apiKey: nextKey,
        model: model.value.trim() || DEFAULT_SETTINGS.model,
      };
      await saveSettings(settings);
      apiKey.value = "";
      apiKey.placeholder = "已儲存；留空會保留原金鑰";
      status("已儲存。現在反白網頁英文即可翻譯。");
    })().catch((error) => status(String(error), true));
  });

  element<HTMLButtonElement>("clear").addEventListener("click", () => {
    void (async () => {
      settings = { ...settings, apiKey: "" };
      await saveSettings(settings);
      apiKey.value = "";
      apiKey.placeholder = "sk-…";
      status("API key 已清除。");
    })().catch((error) => status(String(error), true));
  });
}

void main();
