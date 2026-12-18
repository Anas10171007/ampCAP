import type { Result } from "./validation";

export const EMAIL_MAX_LENGTH = 254;
export const PASSWORD_MIN_LENGTH = 8;
/** bcrypt only hashes the first 72 bytes of its input. */
export const PASSWORD_MAX_BYTES = 72;
const PASSWORD_INPUT_MAX_LENGTH = 1024;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function ok<T>(value: T): Result<T> {
  return { ok: true, value };
}

function fail(error: string): Result<never> {
  return { ok: false, error };
}

export function passwordByteLength(password: string): number {
  return new TextEncoder().encode(password).length;
}

export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value);
}

function normalizeEmail(value: unknown): Result<string> {
  if (typeof value !== "string") return fail("Email is required.");
  const email = value.trim().toLowerCase();
  if (email.length === 0) return fail("Email is required.");
  if (email.length > EMAIL_MAX_LENGTH) {
    return fail(`Email must be at most ${EMAIL_MAX_LENGTH} characters.`);
  }
  if (!isValidEmail(email)) return fail("Enter a valid email address.");
  return ok(email);
}

function parseNewPassword(value: unknown): Result<string> {
  if (typeof value !== "string") return fail("Password is required.");
  if (value.length === 0) return fail("Password is required.");
  if (value.length < PASSWORD_MIN_LENGTH) {
    return fail(
      `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`,
    );
  }
  if (passwordByteLength(value) > PASSWORD_MAX_BYTES) {
    return fail(`Password must be at most ${PASSWORD_MAX_BYTES} bytes.`);
  }
  return ok(value);
}

function parseLoginPassword(value: unknown): Result<string> {
  if (typeof value !== "string") return fail("Password is required.");
  if (value.length === 0) return fail("Password is required.");
  if (value.length > PASSWORD_INPUT_MAX_LENGTH) {
    return fail("Password is too long.");
  }
  return ok(value);
}

export type Credentials = {
  email: string;
  password: string;
};

export function parseSignupInput(
  body: Record<string, unknown>,
): Result<Credentials> {
  const email = normalizeEmail(body.email);
  if (!email.ok) return email;
  const password = parseNewPassword(body.password);
  if (!password.ok) return password;
  return ok({ email: email.value, password: password.value });
}

export function parseLoginInput(
  body: Record<string, unknown>,
): Result<Credentials> {
  const email = normalizeEmail(body.email);
  if (!email.ok) return email;
  const password = parseLoginPassword(body.password);
  if (!password.ok) return password;
  return ok({ email: email.value, password: password.value });
}
