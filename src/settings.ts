export interface Settings {
  apiKey: string;
  model: string;
}

export const DEFAULT_SETTINGS: Settings = {
  apiKey: "",
  model: "gpt-5.4-mini",
};

const STORAGE_KEY = "highlight-translator.settings";

export async function loadSettings(): Promise<Settings> {
  const stored = await browser.storage.local.get(STORAGE_KEY);
  const value = stored[STORAGE_KEY] as Partial<Settings> | undefined;
  return {
    apiKey: typeof value?.apiKey === "string" ? value.apiKey.trim() : "",
    model:
      typeof value?.model === "string" && value.model.trim()
        ? value.model.trim()
        : DEFAULT_SETTINGS.model,
  };
}

export async function saveSettings(settings: Settings): Promise<void> {
  await browser.storage.local.set({
    [STORAGE_KEY]: {
      apiKey: settings.apiKey.trim(),
      model: settings.model.trim() || DEFAULT_SETTINGS.model,
    },
  });
}
