import type { DemoState, Product, Vehicle } from "./data";
import { publicProduct } from "./operations";
export const vehicleModels: Record<string, string[]> = {
  Toyota: ["Hilux", "Corolla"],
  "Mercedes-Benz": ["C-Class"],
  Nissan: ["Navara"],
  Honda: ["Civic"],
  BMW: ["3 Series"],
  Hyundai: ["Tucson"],
  Ford: ["Ranger"],
  Mitsubishi: ["L200"],
};
// Explicitly fictional local lookup, never a general VIN decoder.
export const demoVehicles: Record<string, Vehicle> = {
  JT123456789012345: { make: "Toyota", model: "Hilux", year: 2018, engine: "2.8L Diesel" },
};
export function normalizeChassis(value: string) {
  return value.trim().toUpperCase();
}
export function chassisError(value: string) {
  const vin = normalizeChassis(value);
  if (!vin) return "";
  if (vin.length < 5 || vin.length > 30)
    return "Enter 5–30 characters. Short chassis/frame numbers are accepted.";
  if (!/^[A-Z0-9]+(?:-[A-Z0-9]+)*$/.test(vin))
    return "Use letters, numbers and separating hyphens only; no spaces or special characters.";
  return "";
}
export type PartFilters = {
  q?: string;
  category?: string;
  vin?: string;
  make?: string;
  year?: string;
  model?: string;
  engine?: string;
  condition?: string;
  location?: string;
  sellerType?: string;
  available?: string;
  saved?: string;
  fits?: string;
  sort?: string;
};
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
export function matchesVehicle(p: Product, f: PartFilters): boolean {
  const matches = (c: { make: string; model: string; engine: string; from: number; to: number }) =>
    (!f.make || !c.make || same(c.make, f.make)) &&
    (!f.model || !c.model || same(c.model, f.model)) &&
    (!f.year || !c.from || !c.to || (Number(f.year) >= c.from && Number(f.year) <= c.to)) &&
    (!f.engine || !c.engine || same(c.engine, f.engine));
  if (p.compatibility?.length)
    return p.compatibility.some((c) => matches({ ...c, from: c.year, to: c.year }));
  return matches(p);
}
export function filterParts(s: DemoState, f: PartFilters): Product[] {
  const known = !chassisError(f.vin ?? "")
    ? demoVehicles[normalizeChassis(f.vin ?? "")]
    : undefined;
  const vehicleFilters = {
    ...f,
    ...(known
      ? { make: known.make, model: known.model, year: String(known.year), engine: known.engine }
      : {}),
  };
  // Conflicting manual filters must never silently overwrite the known local vehicle.
  if (
    known &&
    ((f.make && !same(f.make, known.make)) ||
      (f.model && !same(f.model, known.model)) ||
      (f.year && Number(f.year) !== known.year) ||
      (f.engine && !same(f.engine, known.engine)))
  )
    return [];
  return s.products
    .filter((p) => {
      const location = [
        p.region,
        p.area,
        p.location,
        s.dealers.find((d) => d.id === p.dealerId || d.name === p.seller)?.location,
      ]
        .filter(Boolean)
        .join(" ");
      return (
        publicProduct(s, p) &&
        (!f.q ||
          f.q
            .trim()
            .toLowerCase()
            .split(/\s+/)
            .every((word) => `${p.name} ${p.part} ${p.oem}`.toLowerCase().includes(word))) &&
        (!f.category || f.category === "All" || p.category === f.category) &&
        (!f.condition || p.condition === f.condition) &&
        (!f.sellerType || (p.sellerType ?? "Verified Dealer") === f.sellerType) &&
        (!f.location || location.toLowerCase().includes(f.location.trim().toLowerCase())) &&
        (f.available !== "yes" || p.stock > 0) &&
        (f.saved !== "yes" || !!s.saved?.includes(p.id)) &&
        matchesVehicle(p, vehicleFilters) &&
        (f.fits !== "yes" ||
          !s.vehicle ||
          matchesVehicle(p, {
            make: s.vehicle.make,
            model: s.vehicle.model,
            year: String(s.vehicle.year),
            engine: s.vehicle.engine,
          }))
      );
    })
    .sort((a, b) =>
      f.sort === "Price: low to high"
        ? a.price - b.price
        : f.sort === "Price: high to low"
          ? b.price - a.price
          : 0,
    );
}
export function incompleteCompatibility(p: Product) {
  return p.compatibility?.length
    ? p.compatibility.some((c) => !c.make || !c.model || !c.year || !c.engine)
    : !p.make || !p.model || !p.from || !p.to || !p.engine;
}
