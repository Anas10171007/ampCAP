import { describe, expect, it } from "vitest";
import {
  parsePushSubscription,
  parsePushSubscriptionDelete,
} from "./validation";

const valid = {
  endpoint: "https://fcm.googleapis.com/fcm/send/abc123",
  keys: {
    p256dh: "BOrH3bG1v0m4qQ2f5xYq2f5xYq2f5xYq2f5xYq2f5xYq2f5xYq",
    auth: "k9Xh2Yq0m4qQ2f5xYq2f5w",
  },
};

describe("parsePushSubscription", () => {
  it("accepts a valid HTTPS subscription with keys", () => {
    expect(parsePushSubscription(valid)).toEqual({ ok: true, value: valid });
  });

  it("rejects missing or malformed endpoints", () => {
    expect(parsePushSubscription({ ...valid, endpoint: undefined }).ok).toBe(false);
    expect(parsePushSubscription({ ...valid, endpoint: "not a url" }).ok).toBe(false);
    expect(parsePushSubscription({ ...valid, endpoint: "http://example.com/push" }).ok).toBe(false);
  });

  it("rejects missing, empty, or whitespace keys", () => {
    expect(parsePushSubscription({ ...valid, keys: undefined }).ok).toBe(false);
    expect(
      parsePushSubscription({ ...valid, keys: { ...valid.keys, p256dh: "" } }).ok,
    ).toBe(false);
    expect(
      parsePushSubscription({ ...valid, keys: { ...valid.keys, auth: "has space" } }).ok,
    ).toBe(false);
  });
});

describe("parsePushSubscriptionDelete", () => {
  it("accepts a valid endpoint and rejects non-HTTPS values", () => {
    expect(parsePushSubscriptionDelete({ endpoint: valid.endpoint })).toEqual({
      ok: true,
      value: { endpoint: valid.endpoint },
    });
    expect(parsePushSubscriptionDelete({ endpoint: "http://example.com" }).ok).toBe(false);
  });
});
