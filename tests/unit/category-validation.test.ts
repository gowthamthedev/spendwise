import { describe, it, expect } from "vitest";
import { categorySchema } from "@/lib/validations/category.schema";
import { CategoryType } from "@prisma/client";

describe("Category Validation Schema", () => {
  it("accepts valid category input", () => {
    const valid = {
      name: "Streaming & OTT",
      type: CategoryType.EXPENSE,
      color: "#8B5CF6",
    };
    const res = categorySchema.safeParse(valid);
    expect(res.success).toBe(true);
  });

  it("rejects empty category name", () => {
    const invalid = {
      name: "",
      type: CategoryType.EXPENSE,
      color: "#8B5CF6",
    };
    const res = categorySchema.safeParse(invalid);
    expect(res.success).toBe(false);
  });

  it("rejects invalid hex color format", () => {
    const invalid = {
      name: "Books",
      type: CategoryType.EXPENSE,
      color: "blue", // Not a 6-character hex code
    };
    const res = categorySchema.safeParse(invalid);
    expect(res.success).toBe(false);
  });

  it("trims excess whitespace around category name", () => {
    const input = {
      name: "   Gym & Fitness   ",
      type: CategoryType.EXPENSE,
      color: "#14B8A6",
    };
    const res = categorySchema.safeParse(input);
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.name).toBe("Gym & Fitness");
    }
  });
});
