import type { Settings } from "./settings";

const RESPONSES_URL = "https://api.openai.com/v1/responses";

export type FetchImpl = (
  url: string,
  init: {
    method: string;
    headers: Record<string, string>;
    body: string;
    signal?: AbortSignal;
  },
) => Promise<Response>;

export function extractOutputText(payload: unknown): string {
  if (!payload || typeof payload !== "object") {
    throw new Error("OpenAI response has no translated text");
  }
  const output = (payload as { output?: unknown }).output;
  if (!Array.isArray(output)) {
    throw new Error("OpenAI response has no translated text");
  }

  const text = output
    .filter((item) => item && typeof item === "object" && item.type === "message")
    .flatMap((item) => {
      const content = (item as { content?: unknown }).content;
      return Array.isArray(content) ? content : [];
    })
    .filter(
      (part) =>
        part &&
        typeof part === "object" &&
        part.type === "output_text" &&
        typeof part.text === "string",
    )
    .map((part) => (part as { text: string }).text)
    .join("")
    .trim();

  if (!text) throw new Error("OpenAI response has no translated text");
  return text;
}

export async function translateWithOpenAI(
  settings: Settings,
  text: string,
  fetchImpl: FetchImpl = fetch,
  signal?: AbortSignal,
): Promise<string> {
  const response = await fetchImpl(RESPONSES_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${settings.apiKey}`,
    },
    body: JSON.stringify({
      model: settings.model,
      instructions:
        "Translate the selected webpage text into natural Traditional Chinese used in Taiwan. Preserve names, numbers, formatting, and line breaks. Return only the translation.",
      input: text,
      max_output_tokens: 2_000,
      store: false,
    }),
    signal,
  });

  const payload = (await response.json().catch(() => null)) as unknown;
  if (!response.ok) {
    const message = (
      payload as { error?: { message?: unknown } } | null
    )?.error?.message;
    throw new Error(
      typeof message === "string" && message
        ? `OpenAI API: ${message}`
        : `OpenAI API request failed (${response.status})`,
    );
  }
  return extractOutputText(payload);
}
