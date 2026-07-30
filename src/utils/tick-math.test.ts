import { describe, test, expect } from "@jest/globals";
import {
  priceToTick,
  tickToPrice,
  roundTickToSpacing,
  validateTickRange,
  TICK_SPACING,
  MIN_TICK,
  MAX_TICK,
} from "./tick-math.js";

describe("Tick Math Utils", () => {
  describe("priceToTick", () => {
    test("converts price 1.0 to tick 0", () => {
      expect(priceToTick(1.0)).toBe(0);
    });

    test("converts price 1.0001 to tick ~1", () => {
      const tick = priceToTick(1.0001);
      expect(tick).toBeGreaterThanOrEqual(0);
      expect(tick).toBeLessThanOrEqual(2);
    });

    test("converts price 2.0 to tick ~6931", () => {
      const tick = priceToTick(2.0);
      expect(tick).toBeGreaterThan(6920);
      expect(tick).toBeLessThan(6940);
    });

    test("handles large prices", () => {
      const tick = priceToTick(1000000);
      expect(tick).toBeGreaterThan(0);
      expect(tick).toBeLessThan(MAX_TICK);
    });

    test("handles small prices", () => {
      const tick = priceToTick(0.00001);
      expect(tick).toBeLessThan(0);
      expect(tick).toBeGreaterThan(MIN_TICK);
    });
  });

  describe("tickToPrice", () => {
    test("converts tick 0 to price 1.0", () => {
      expect(tickToPrice(0)).toBeCloseTo(1.0, 5);
    });

    test("converts tick 6931 to price ~2.0", () => {
      expect(tickToPrice(6931)).toBeCloseTo(2.0, 2);
    });

    test("round trip conversion maintains precision", () => {
      const originalPrice = 1500.0;
      const tick = priceToTick(originalPrice);
      const convertedPrice = tickToPrice(tick);
      expect(convertedPrice).toBeCloseTo(originalPrice, 0);
    });
  });

  describe("roundTickToSpacing", () => {
    test("rounds tick to 10 spacing for 0.05% fee tier", () => {
      expect(roundTickToSpacing(12345, 500)).toBe(12340);
      expect(roundTickToSpacing(12344, 500)).toBe(12340);
      expect(roundTickToSpacing(12346, 500)).toBe(12340);
    });

    test("rounds tick to 60 spacing for 0.3% fee tier", () => {
      expect(roundTickToSpacing(12345, 3000)).toBe(12300);
      expect(roundTickToSpacing(12360, 3000)).toBe(12360);
      expect(roundTickToSpacing(12359, 3000)).toBe(12300);
    });

    test("rounds tick to 200 spacing for 1% fee tier", () => {
      expect(roundTickToSpacing(12345, 10000)).toBe(12200);
      expect(roundTickToSpacing(12400, 10000)).toBe(12400);
      expect(roundTickToSpacing(12399, 10000)).toBe(12200);
    });

    test("throws error for invalid fee tier", () => {
      expect(() => roundTickToSpacing(100, 999)).toThrow("Invalid fee tier");
    });

    test("handles negative ticks", () => {
      expect(roundTickToSpacing(-12345, 3000)).toBe(-12360);
      expect(roundTickToSpacing(-12301, 3000)).toBe(-12360);
    });
  });

  describe("validateTickRange", () => {
    test("accepts valid tick range for 0.3% fee tier", () => {
      expect(() => validateTickRange(-6000, 6000, 3000)).not.toThrow();
      expect(() => validateTickRange(0, 60, 3000)).not.toThrow();
    });

    test("throws error when tickLower >= tickUpper", () => {
      // Use valid ticks that are multiples of 60 for fee tier 3000
      expect(() => validateTickRange(120, 120, 3000)).toThrow(
        "must be less than"
      );
      expect(() => validateTickRange(180, 120, 3000)).toThrow(
        "must be less than"
      );
    });

    test("throws error when ticks are out of bounds", () => {
      // Use valid spacing but out of bounds
      expect(() => validateTickRange(-900000, 120, 3000)).toThrow(
        "out of bounds"
      );
      expect(() => validateTickRange(-120, 900000, 3000)).toThrow(
        "out of bounds"
      );
    });

    test("throws error when ticks do not match spacing", () => {
      expect(() => validateTickRange(61, 120, 3000)).toThrow(
        "not a multiple of spacing"
      );
      expect(() => validateTickRange(0, 61, 3000)).toThrow(
        "not a multiple of spacing"
      );
    });
  });

  describe("TICK_SPACING constants", () => {
    test("has correct spacing for each fee tier", () => {
      expect(TICK_SPACING[500]).toBe(10);
      expect(TICK_SPACING[3000]).toBe(60);
      expect(TICK_SPACING[10000]).toBe(200);
    });
  });

  describe("MIN_TICK and MAX_TICK constants", () => {
    test("are set to Uniswap V3 limits", () => {
      expect(MIN_TICK).toBe(-887272);
      expect(MAX_TICK).toBe(887272);
    });
  });
});
