import { describe, expect, it } from "vitest";
import {
  getSelectionPresentation,
  LONG_SELECTION_THRESHOLD,
  validateSelectedText,
} from "./selection";

describe("validateSelectedText", () => {
  it("accepts trimmed English text", () => {
    expect(validateSelectedText("  Hello world.  ")).toEqual({
      ok: true,
      text: "Hello world.",
    });
  });

  it("ignores empty and non-English selections", () => {
    expect(validateSelectedText(" ")).toEqual({ ok: false, reason: "empty" });
    expect(validateSelectedText("純中文")).toEqual({
      ok: false,
      reason: "non-english",
    });
  });

  it("rejects text over the 5,000-character cost guard", () => {
    expect(validateSelectedText(`A${"x".repeat(4_999)}`).ok).toBe(true);
    expect(validateSelectedText(`A${"x".repeat(5_000)}`)).toEqual({
      ok: false,
      reason: "too-long",
    });
  });
});

describe("getSelectionPresentation", () => {
  it("keeps short selections inline and sends longer text to the panel", () => {
    expect(getSelectionPresentation("x".repeat(LONG_SELECTION_THRESHOLD))).toBe(
      "card",
    );
    expect(
      getSelectionPresentation("x".repeat(LONG_SELECTION_THRESHOLD + 1)),
    ).toBe("panel");
  });
});
