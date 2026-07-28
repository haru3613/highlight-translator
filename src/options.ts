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
  const onboarding =
    new URLSearchParams(globalThis.location?.search ?? "").get("onboarding") ===
    "1";
  document.body?.classList.toggle("onboarding", onboarding);
  document
    .querySelectorAll<HTMLElement>(".onboarding-only")
    .forEach((node) => (node.hidden = !onboarding));
  const apiKey = element<HTMLInputElement>("apiKey");
  const model = element<HTMLInputElement>("model");
  const keyState = element<HTMLElement>("keyState");
  const save = element<HTMLButtonElement>("save");
  const clear = element<HTMLButtonElement>("clear");
  let settings = await loadSettings();
  model.value = settings.model;

  const renderSettingsState = () => {
    const hasKey = Boolean(settings.apiKey);
    apiKey.placeholder = hasKey ? "輸入新金鑰以更換" : "sk-…";
    keyState.textContent = hasKey ? "API key 已設定" : "尚未設定";
    keyState.classList.toggle("ready", hasKey);
    save.textContent = hasKey ? "儲存變更" : "儲存並開始使用";
    clear.hidden = !hasKey;
  };
  renderSettingsState();

  save.addEventListener("click", () => {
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
      renderSettingsState();
      status("設定完成，現在反白網頁英文即可選擇閱讀方式。");
    })().catch((error) => status(String(error), true));
  });

  clear.addEventListener("click", () => {
    void (async () => {
      settings = { ...settings, apiKey: "" };
      await saveSettings(settings);
      apiKey.value = "";
      renderSettingsState();
      status("API key 已移除。");
    })().catch((error) => status(String(error), true));
  });
}

void main();
