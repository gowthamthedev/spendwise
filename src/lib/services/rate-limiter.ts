interface RateLimitRecord {
  attempts: number;
  firstAttemptAt: number;
  lockedUntil: number | null;
}

const loginAttempts = new Map<string, RateLimitRecord>();

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes lockout

export const rateLimiter = {
  check(key: string): { isLimited: boolean; retryAfterSeconds: number } {
    const now = Date.now();
    const record = loginAttempts.get(key);

    if (!record) {
      return { isLimited: false, retryAfterSeconds: 0 };
    }

    if (record.lockedUntil && record.lockedUntil > now) {
      const retryAfterSeconds = Math.ceil((record.lockedUntil - now) / 1000);
      return { isLimited: true, retryAfterSeconds };
    }

    // Reset window if expired
    if (now - record.firstAttemptAt > WINDOW_MS) {
      loginAttempts.delete(key);
      return { isLimited: false, retryAfterSeconds: 0 };
    }

    return { isLimited: false, retryAfterSeconds: 0 };
  },

  recordFailure(key: string): { isLimited: boolean; retryAfterSeconds: number } {
    const now = Date.now();
    const record = loginAttempts.get(key);

    if (!record || now - record.firstAttemptAt > WINDOW_MS) {
      loginAttempts.set(key, {
        attempts: 1,
        firstAttemptAt: now,
        lockedUntil: null,
      });
      return { isLimited: false, retryAfterSeconds: 0 };
    }

    record.attempts += 1;

    if (record.attempts >= MAX_ATTEMPTS) {
      record.lockedUntil = now + LOCKOUT_MS;
      const retryAfterSeconds = Math.ceil(LOCKOUT_MS / 1000);
      return { isLimited: true, retryAfterSeconds };
    }

    return { isLimited: false, retryAfterSeconds: 0 };
  },

  recordSuccess(key: string): void {
    loginAttempts.delete(key);
  },

  // Helper for testing
  clear(): void {
    loginAttempts.clear();
  },
};
