import { describe, it, expect } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/passwords";

describe("Password Hashing & Verification", () => {
  it("generates a bcrypt hash different from the plain text", async () => {
    const rawPassword = "TestPassword@123";
    const hash = await hashPassword(rawPassword);

    expect(hash).toBeDefined();
    expect(hash).not.toBe(rawPassword);
    expect(hash.startsWith("$2a$") || hash.startsWith("$2b$")).toBe(true);
  });

  it("successfully verifies correct password against hash", async () => {
    const rawPassword = "SecretPassword!456";
    const hash = await hashPassword(rawPassword);

    const isMatch = await verifyPassword(rawPassword, hash);
    expect(isMatch).toBe(true);
  });

  it("rejects incorrect password against hash", async () => {
    const rawPassword = "SecretPassword!456";
    const hash = await hashPassword(rawPassword);

    const isMatch = await verifyPassword("WrongPassword123", hash);
    expect(isMatch).toBe(false);
  });
});
