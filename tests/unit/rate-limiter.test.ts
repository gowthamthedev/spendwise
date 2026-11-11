import { describe, it, expect, beforeEach } from "vitest";
import { rateLimiter } from "@/lib/services/rate-limiter";

describe("Login Rate Limiter", () => {
  const testKey = "test@example.com";

  beforeEach(() => {
    rateLimiter.clear();
  });

  it("permits initial attempts without rate limiting", () => {
    const status = rateLimiter.check(testKey);
    expect(status.isLimited).toBe(false);
    expect(status.retryAfterSeconds).toBe(0);
  });

  it("locks out user after 5 consecutive failed attempts", () => {
    // Record 4 failed attempts
    for (let i = 0; i < 4; i++) {
      const res = rateLimiter.recordFailure(testKey);
      expect(res.isLimited).toBe(false);
    }

    // 5th failed attempt triggers lock
    const fifth = rateLimiter.recordFailure(testKey);
    expect(fifth.isLimited).toBe(true);
    expect(fifth.retryAfterSeconds).toBeGreaterThan(0);

    // Subsequent check reports limited
    const checkStatus = rateLimiter.check(testKey);
    expect(checkStatus.isLimited).toBe(true);
  });

  it("resets failed attempts upon successful login", () => {
    rateLimiter.recordFailure(testKey);
    rateLimiter.recordFailure(testKey);
    rateLimiter.recordSuccess(testKey);

    const checkStatus = rateLimiter.check(testKey);
    expect(checkStatus.isLimited).toBe(false);
  });
});
