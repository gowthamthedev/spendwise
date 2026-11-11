import { describe, it, expect } from "vitest";
import { signSessionToken, verifySessionToken } from "@/lib/auth/session";

describe("Session JWT Handling", () => {
  it("signs and verifies a valid user session token", async () => {
    const userId = "user_test_12345";
    const token = await signSessionToken({ userId });

    expect(token).toBeDefined();
    expect(typeof token).toBe("string");

    const payload = await verifySessionToken(token);
    expect(payload).not.toBeNull();
    expect(payload?.userId).toBe(userId);
  });

  it("returns null when token is tampered or invalid", async () => {
    const invalidToken = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.invalid.signature";
    const payload = await verifySessionToken(invalidToken);
    expect(payload).toBeNull();
  });
});
