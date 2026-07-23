import { expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "./settings";

it("uses gpt-4o-mini for new installations", () => {
  expect(DEFAULT_SETTINGS.model).toBe("gpt-4o-mini");
});
