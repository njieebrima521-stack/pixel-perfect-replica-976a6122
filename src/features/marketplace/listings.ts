import type { DemoState, Product } from "./data";
import { activeUserId, canOperate, notify } from "./operations";
import { categories } from "./data";
export const sellerTypes = ["Individual Mechanic", "Individual Vehicle Owner"];
export const listingStatuses = [
  "Draft",
  "Pending Approval",
  "Approved",
  "Rejected",
  "Sold",
  "Unpublished",
];
export function listingError(p: Product): string {
  if (!p.name.trim() || !categories.includes(p.category) || p.description.trim().length < 10)
    return "Enter a name, category and a description of at least 10 characters.";
  if (!["New", "Used", "Refurbished"].includes(p.condition)) return "Choose the part condition.";
  if (!p.images?.length || p.images.length > 6)
    return "Add between one and six product photographs.";
  if (
    !p.make.trim() ||
    !p.model.trim() ||
    !Number.isInteger(p.from) ||
    p.from < 1980 ||
    p.from > new Date().getFullYear() + 1
  )
    return "Add valid vehicle compatibility.";
  if (!Number.isFinite(p.price) || p.price <= 0 || !Number.isInteger(p.stock) || p.stock < 1)
    return "Enter a positive price and whole-number quantity.";
  if (!p.region?.trim() || !p.area?.trim() || !p.location?.trim())
    return "Enter a region, area and neighbourhood.";
  return "";
}
export function saveListing(s: DemoState, p: Product, draft = false): DemoState {
  const owner = activeUserId(s),
    old = s.products.find((x) => x.id === p.id);
  if (
    !["Customer", "Mechanic"].includes(s.role) ||
    !canOperate(s) ||
    (old && old.sellerId !== owner) ||
    (!draft && listingError(p)) ||
    !p.name.trim()
  )
    return s;
  const listing: Product = {
    ...p,
    sellerId: owner,
    seller: s.profile.name,
    sellerType: s.role === "Mechanic" ? "Individual Mechanic" : "Individual Vehicle Owner",
    dealerId: owner,
    published: false,
    moderation: draft ? "Draft" : "Pending Approval",
    rejectionReason: "",
    image: p.images?.[0] ?? p.image,
  };
  const next = { ...s, products: [listing, ...s.products.filter((x) => x.id !== p.id)] };
  return notify(
    next,
    `individual:${p.id}:${listing.moderation}`,
    `${listing.name}: ${listing.moderation}.`,
    [owner, "admin-1"],
    "/my-listings",
  );
}
export function manageListing(
  s: DemoState,
  id: string,
  action: "delete" | "Sold" | "Unpublished",
): DemoState {
  const p = s.products.find((x) => x.id === id);
  if (!p || !p.sellerId || p.sellerId !== activeUserId(s) || !canOperate(s)) return s;
  if (action === "delete" && s.orders.some((o) => o.items.some((i) => i.product.id === id)))
    return s;
  return {
    ...s,
    products:
      action === "delete"
        ? s.products.filter((x) => x.id !== id)
        : s.products.map((x) =>
            x.id === id
              ? {
                  ...x,
                  moderation: action,
                  published: false,
                  ...(action === "Sold" ? { stock: 0 } : {}),
                }
              : x,
          ),
  };
}
export function moderateListing(s: DemoState, id: string, status: string, reason = ""): DemoState {
  const p = s.products.find((x) => x.id === id);
  if (
    s.role !== "Admin" ||
    !canOperate(s) ||
    !p?.sellerId ||
    (status === "Approved" && (["Draft", "Sold"].includes(p.moderation) || listingError(p))) ||
    !["Approved", "Rejected", "Unpublished"].includes(status) ||
    (status === "Rejected" && !reason.trim())
  )
    return s;
  const next = {
    ...s,
    products: s.products.map((x) =>
      x.id === id
        ? { ...x, moderation: status, published: status === "Approved", rejectionReason: reason }
        : x,
    ),
  };
  return notify(
    next,
    `moderation:${id}:${status}`,
    `${p.name}: ${status}${reason ? ` — ${reason}` : ""}.`,
    [p.sellerId, "admin-1"],
    "/my-listings",
  );
}
