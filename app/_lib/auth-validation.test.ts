import { describe, expect, it } from "vitest";
import {
  parseLoginInput,
  parseSignupInput,
  passwordByteLength,
} from "./auth-validation";

describe("parseSignupInput", () => {
  it("normalizes the email and accepts a valid password", () => {
    const result = parseSignupInput({
      email: "  User@Example.COM ",
      password: "correct horse",
    });

    expect(result).toEqual({
      ok: true,
      value: { email: "user@example.com", password: "correct horse" },
    });
  });

  it("rejects a missing or malformed email", () => {
    expect(parseSignupInput({ email: "", password: "longenough" })).toEqual({
      ok: false,
      error: "Email is required.",
    });
    expect(
      parseSignupInput({ email: "not-an-email", password: "longenough" }),
    ).toEqual({ ok: false, error: "Enter a valid email address." });
    expect(
      parseSignupInput({ email: "a@b", password: "longenough" }),
    ).toEqual({ ok: false, error: "Enter a valid email address." });
  });

  it("rejects passwords shorter than 8 characters", () => {
    expect(
      parseSignupInput({ email: "user@example.com", password: "short" }),
    ).toEqual({
      ok: false,
      error: "Password must be at least 8 characters.",
    });
  });

  it("rejects passwords above the 72-byte bcrypt limit", () => {
    expect(
      parseSignupInput({
        email: "user@example.com",
        password: "a".repeat(72),
      }).ok,
    ).toBe(true);
    expect(
      parseSignupInput({
        email: "user@example.com",
        password: "a".repeat(73),
      }),
    ).toEqual({
      ok: false,
      error: "Password must be at most 72 bytes.",
    });
    // 37 two-byte characters = 74 bytes even though length is 37.
    expect(
      parseSignupInput({
        email: "user@example.com",
        password: "é".repeat(37),
      }),
    ).toEqual({
      ok: false,
      error: "Password must be at most 72 bytes.",
    });
  });
});

describe("parseLoginInput", () => {
  it("accepts a short password so login can return the generic rejection", () => {
    expect(
      parseLoginInput({ email: "user@example.com", password: "short" }),
    ).toEqual({
      ok: true,
      value: { email: "user@example.com", password: "short" },
    });
  });

  it("requires a non-empty password", () => {
    expect(
      parseLoginInput({ email: "user@example.com", password: "" }),
    ).toEqual({ ok: false, error: "Password is required." });
    expect(parseLoginInput({ email: "user@example.com" })).toEqual({
      ok: false,
      error: "Password is required.",
    });
  });

  it("rejects malformed emails", () => {
    expect(
      parseLoginInput({ email: "user@example", password: "longenough" }),
    ).toEqual({ ok: false, error: "Enter a valid email address." });
  });
});

describe("passwordByteLength", () => {
  it("counts UTF-8 bytes rather than characters", () => {
    expect(passwordByteLength("abc")).toBe(3);
    expect(passwordByteLength("é")).toBe(2);
    expect(passwordByteLength("😀")).toBe(4);
  });
});
