import { describe, it, expect } from "vitest";
import {
  initialProducts,
  cartTotal,
  compatible,
  nextDelivery,
  deliverySteps,
} from "@/features/marketplace/data";
describe("DEPANEH prototype rules", () => {
  it("recalculates cart totals when quantities change and items are removed", () => {
    expect(cartTotal(initialProducts, { turbo: 2, brakes: 1 })).toBe(41250);
    expect(cartTotal(initialProducts, { turbo: 1 })).toBe(18500);
    expect(cartTotal(initialProducts, {})).toBe(0);
  });
  it("only claims compatibility when all vehicle details match the product data", () => {
    const p = initialProducts[0]!;
    expect(
      compatible(p, { make: "Toyota", model: "Hilux", year: 2020, engine: "2.8L Diesel" }),
    ).toBe(true);
    expect(
      compatible(p, { make: "Toyota", model: "Hilux", year: 2024, engine: "2.8L Diesel" }),
    ).toBe(false);
    expect(
      compatible(p, { make: "Toyota", model: "Corolla", year: 2020, engine: "2.8L Diesel" }),
    ).toBe(false);
    expect(
      compatible(p, { make: "Toyota", model: "Hilux", year: 2020, engine: "1.8L Petrol" }),
    ).toBe(false);
  });
  it("progresses deliveries through the exact required stages and stops at completion", () => {
    expect(deliverySteps).toEqual([
      "Assigned",
      "Accepted",
      "Heading to seller",
      "Item collected",
      "In transit",
      "Delivered",
      "Delivery completed",
    ]);
    expect(nextDelivery("Assigned")).toBe("Accepted");
    expect(nextDelivery("Delivered")).toBe("Delivery completed");
    expect(nextDelivery("Delivery completed")).toBe("Delivery completed");
  });
});
