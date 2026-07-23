import type { Settings } from "./settings";
import type { ReaderAction } from "./messages";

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

const INSTRUCTIONS: Record<ReaderAction, string> = {
  translate:
    "Faithfully translate the selected webpage text into natural Traditional Chinese used in Taiwan. Preserve names, numbers, formatting, nuance, and line breaks. Do not add explanations.",
  explain:
    "Explain in plain Traditional Chinese used in Taiwan what the selected webpage text actually means. Clarify jargon and implied meaning. Prefer practical understanding over sentence-by-sentence translation.",
  summarize:
    "Summarize the selected webpage text in Traditional Chinese used in Taiwan. Extract only the facts, decisions, caveats, and actions the reader needs to know.",
  ask:
    "Answer the user's question in Traditional Chinese used in Taiwan using only the selected webpage text as context. If the context is insufficient, say what cannot be determined.",
};

export async function runReaderAction(
  settings: Settings,
  text: string,
  action: ReaderAction,
  question = "",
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
      instructions: `${INSTRUCTIONS[action]} Return only the requested result.`,
      input:
        action === "ask"
          ? `Selected text:\n${text}\n\nQuestion:\n${question}`
          : text,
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
