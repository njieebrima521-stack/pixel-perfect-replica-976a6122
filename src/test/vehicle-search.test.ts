import { describe, it, expect } from "vitest";
import {
  chassisError,
  normalizeChassis,
  filterParts,
  matchesVehicle,
  incompleteCompatibility,
  demoVehicles,
} from "@/features/marketplace/vehicle-search";
import { demoInitialState } from "@/features/marketplace/operations";
import { workspaceNavigation } from "@/features/marketplace/navigation";
import { serializeDemoState } from "@/features/marketplace/store";
const fresh = () => structuredClone(demoInitialState);
describe("VIN and chassis validation", () => {
  it("normalizes lowercase and outer whitespace", () =>
    expect(normalizeChassis("  jt123456789012345  ")).toBe("JT123456789012345"));
  it("accepts a 17-character VIN", () => expect(chassisError("JT1234567890123456")).toBe(""));
  it("accepts a shorter imported frame number", () =>
    expect(chassisError("KDH201-12345")).toBe(""));
  it("accepts no VIN", () => expect(chassisError("")).toBe(""));
  it("rejects invalid characters", () => expect(chassisError("ABC12!345")).toContain("letters"));
  it("rejects too-short inputs", () => expect(chassisError("ABC")).toContain("5–30"));
  it("rejects excessive length", () => expect(chassisError("A".repeat(31))).toContain("5–30"));
  it("does not invent an unknown VIN lookup", () =>
    expect(demoVehicles["UNKNOWN12345"]).toBeUndefined());
});
describe("combined marketplace filtering", () => {
  it("searches part-name words together", () =>
    expect(filterParts(fresh(), { q: "brake pads" }).some((p) => p.id === "brakes")).toBe(true));
  it("searches part numbers", () =>
    expect(filterParts(fresh(), { q: "GT-88021" }).map((p) => p.id)).toContain("turbo"));
  it("matches makes case-insensitively", () =>
    expect(filterParts(fresh(), { make: "toyota" }).some((p) => p.id === "turbo")).toBe(true));
  it("filters manufacture year ranges", () =>
    expect(filterParts(fresh(), { year: "2024" }).map((p) => p.id)).not.toContain("turbo"));
  it("filters model", () =>
    expect(filterParts(fresh(), { model: "Corolla" }).map((p) => p.id)).not.toContain("turbo"));
  it("filters engines when supplied", () =>
    expect(filterParts(fresh(), { engine: "1.8L Petrol" }).map((p) => p.id)).not.toContain(
      "turbo",
    ));
  it("filters condition", () =>
    expect(
      filterParts(fresh(), { condition: "Refurbished" }).every(
        (p) => p.condition === "Refurbished",
      ),
    ).toBe(true));
  it("filters location from dealer records", () =>
    expect(filterParts(fresh(), { location: "Brikama" }).some((p) => p.id === "turbo")).toBe(
      false,
    ));
  it("combines all applicable fields without overriding any", () => {
    const s = fresh();
    const p = {
      ...s.products.find((p) => p.id === "brakes")!,
      condition: "Used",
      location: "Brikama",
      make: "Toyota",
      model: "Hilux",
      from: 2016,
      to: 2020,
      engine: "2.8L Diesel",
    };
    s.products = [
      p,
      { ...p, id: "wrong-condition", condition: "New" },
      { ...p, id: "wrong-location", location: "Banjul" },
    ];
    expect(
      filterParts(s, {
        q: "Brake pads",
        vin: "KDH201-12345",
        make: "Toyota",
        year: "2018",
        condition: "Used",
        location: "Brikama",
        category: "Braking System",
      }).map((p) => p.id),
    ).toEqual(["brakes"]);
  });
  it("uses only a known local demonstration match", () =>
    expect(filterParts(fresh(), { vin: "jt123456789012345" }).some((p) => p.id === "turbo")).toBe(
      true,
    ));
  it("preserves conflicting make filtering alongside known VIN", () =>
    expect(filterParts(fresh(), { vin: "JT123456789012345", make: "Honda" })).toEqual([]));
  it("does not filter by unknown VIN alone", () =>
    expect(filterParts(fresh(), { vin: "UNKNOWN12345" })).toEqual(filterParts(fresh(), {})));
  it("allows manual vehicle filtering without a VIN", () =>
    expect(
      filterParts(fresh(), { make: "Toyota", model: "Hilux", year: "2018" }).some(
        (p) => p.id === "turbo",
      ),
    ).toBe(true));
  it("combines category and text", () =>
    expect(filterParts(fresh(), { q: "turbo", category: "Braking System" })).toEqual([]));
  it("reset returns all public inventory", () =>
    expect(filterParts(fresh(), {}).length).toBeGreaterThan(
      filterParts(fresh(), { q: "nonexistent" }).length,
    ));
  it("excludes unapproved and sold listings", () => {
    const s = fresh();
    s.products = s.products.map((p) => ({ ...p, moderation: "Sold" }));
    expect(filterParts(s, {})).toEqual([]);
  });
  it("matches explicit compatibility rows without crossing vehicles", () => {
    const p = {
      ...fresh().products[0]!,
      compatibility: [
        { make: "Toyota", model: "Hilux", year: 2018, engine: "Diesel" },
        { make: "Honda", model: "Civic", year: 2020, engine: "Petrol" },
      ],
    };
    expect(matchesVehicle(p, { make: "Toyota", model: "Civic" })).toBe(false);
  });
  it("flags incomplete compatibility rather than claiming exact fit", () =>
    expect(incompleteCompatibility({ ...fresh().products[0]!, engine: "" })).toBe(true));
});
describe("preserved workspace destinations and file persistence", () => {
  it("preserves mechanic vehicle management", () =>
    expect(workspaceNavigation["mechanic"]?.map((n) => n.section)).toContain("vehicles"));
  it("keeps all nine delivery destinations accessible without selling", () => {
    expect(workspaceNavigation["delivery"]).toHaveLength(9);
    expect(workspaceNavigation["delivery"]?.map((n) => n.section)).not.toContain("listings");
  });
  it("never persists newly added file bytes or temporary URLs", () => {
    const s = fresh();
    s.products[0]!.image = "data:image/png;base64,PRIVATE";
    s.products[0]!.images = ["blob:temporary"];
    const saved = serializeDemoState(s);
    expect(saved).not.toContain("PRIVATE");
    expect(saved).not.toContain("blob:temporary");
    expect(JSON.parse(saved).products[0].name).toBe(s.products[0]!.name);
  });
});
