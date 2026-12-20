import { describe, expect, it } from "vitest";
import manifest from "./manifest";

describe("manifest", () => {
  it("opens the installed app directly on the dashboard", () => {
    const result = manifest();

    expect(result.start_url).toBe("/dashboard");
    expect(result.scope).toBe("/");
  });
});
