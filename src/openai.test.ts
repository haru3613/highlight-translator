import { describe, expect, it, vi } from "vitest";
import { extractOutputText, translateWithOpenAI } from "./openai";

describe("extractOutputText", () => {
  it("collects output_text from every message item", () => {
    expect(
      extractOutputText({
        output: [
          { type: "reasoning", content: [] },
          {
            type: "message",
            content: [
              { type: "output_text", text: "繁體" },
              { type: "refusal", refusal: "ignored" },
              { type: "output_text", text: "中文" },
            ],
          },
        ],
      }),
    ).toBe("繁體中文");
  });

  it("rejects malformed responses", () => {
    expect(() => extractOutputText({ output: [] })).toThrow(
      /no translated text/i,
    );
  });
});

describe("translateWithOpenAI", () => {
  it("uses the Responses API without storing selected text", async () => {
    const fetchImpl = vi.fn(
      async (
        _url: string,
        _init: {
          method: string;
          headers: Record<string, string>;
          body: string;
          signal?: AbortSignal;
        },
      ) =>
        new Response(
          JSON.stringify({
            output: [
              {
                type: "message",
                content: [{ type: "output_text", text: "你好" }],
              },
            ],
          }),
          { status: 200 },
        ),
    );

    await expect(
      translateWithOpenAI(
        { apiKey: "secret", model: "gpt-5.4-mini" },
        "Hello",
        fetchImpl,
      ),
    ).resolves.toBe("你好");

    const [url, init] = fetchImpl.mock.calls[0]!;
    expect(url).toBe("https://api.openai.com/v1/responses");
    expect(init.headers.Authorization).toBe("Bearer secret");
    expect(JSON.parse(init.body)).toMatchObject({
      model: "gpt-5.4-mini",
      input: "Hello",
      store: false,
    });
  });
});
