import { describe, expect, it } from "vitest";
import {
  demoInitialState,
  reconcile,
  activeUserId,
  cancelOrder,
  selectOffer,
  updateOrder,
  publicProduct,
} from "@/features/marketplace/operations";
import { switchDemoRole, registerAccount } from "@/features/marketplace/enhancements";
import { moderateListing, saveListing } from "@/features/marketplace/listings";
const fresh = () => structuredClone(demoInitialState);
describe("DEPANEH completion rules", () => {
  it("preserves each user's cart and saved parts across account switching and reload", () => {
    const customer = reconcile(fresh(), { ...fresh(), cart: { turbo: 2 }, saved: ["turbo"] });
    const mechanic = reconcile(customer, switchDemoRole(customer, "Mechanic"));
    expect(mechanic.cart).toEqual({});
    expect(mechanic.saved).toEqual([]);
    const edited = reconcile(mechanic, { ...mechanic, cart: { brakes: 1 }, saved: ["brakes"] });
    const back = reconcile(edited, switchDemoRole(edited, "Customer"));
    expect(back.cart).toEqual({ turbo: 2 });
    expect(back.saved).toEqual(["turbo"]);
    expect(JSON.parse(JSON.stringify(back)).shoppingByUser["mechanic-1"].cart).toEqual({
      brakes: 1,
    });
  });
  it("preserves foreign vehicles when a user replaces their own collection", () => {
    const s = fresh();
    s.vehicles = [
      {
        id: "foreign",
        ownerId: "mechanic-1",
        make: "Honda",
        model: "Civic",
        year: 2020,
        engine: "2L",
      },
    ];
    expect(reconcile(s, { ...s, vehicles: [] }).vehicles).toEqual(s.vehicles);
  });
  it("allows vehicle owners to select only their own dealer offers", () => {
    const s = fresh();
    s.requests[0]!.ownerId = "customer-1";
    expect(selectOffer(s, "RQ-1042", "OF-2").orders[0]?.customerId).toBe("customer-1");
    s.requests[0]!.ownerId = "customer-2";
    expect(selectOffer(s, "RQ-1042", "OF-2")).toBe(s);
  });
  it("keeps another customer's order unchanged and restricts cancellation to pending orders", () => {
    const s = fresh();
    const changed = reconcile(s, {
      ...s,
      orders: s.orders.map((o) => ({ ...o, status: "Completed" })),
    });
    expect(changed.orders[0]?.status).toBe("Confirmed");
    expect(cancelOrder(s, "DP-2048")).toBe(s);
    s.orders[0]!.status = "Pending";
    s.orders[0]!.customerId = "customer-2";
    expect(cancelOrder(s, "DP-2048")).toBe(s);
  });
  it("allows individual sellers to progress their own orders but not another seller's", () => {
    const s = fresh();
    s.orders[0]!.dealerId = "customer-1";
    expect(updateOrder(s, "DP-2048", "Processing").orders[0]?.status).toBe("Processing");
    s.orders[0]!.dealerId = "customer-2";
    expect(updateOrder(s, "DP-2048", "Processing")).toBe(s);
  });
  it("normalizes stored account numbers and prevents equivalent duplicate registrations", () => {
    const account = {
      id: "account-test",
      name: "Test Owner",
      phone: "765 4321",
      role: "Customer" as const,
      salt: "test",
      passwordHash: "hash",
    };
    const s = registerAccount(fresh(), account);
    expect(s.accounts[0]?.phone).toBe("+2207654321");
    expect(registerAccount(s, { ...account, id: "duplicate", phone: "+2207654321" })).toBe(s);
  });
  it("links dealer verification to the exact registered business without duplicate stores", () => {
    const account = {
      id: "account-dealer",
      dealerId: "registered-store",
      name: "Test Dealer",
      phone: "+2207654321",
      role: "Dealer" as const,
      salt: "test",
      passwordHash: "hash",
    };
    const s = registerAccount(fresh(), account, {
      name: "Test Store",
      location: "Brikama",
      description: "Parts",
    });
    const admin = { ...s, role: "Admin" };
    const next = reconcile(admin, {
      ...admin,
      applications: admin.applications.map((a) =>
        a.id === account.id ? { ...a, status: "Approved" } : a,
      ),
    });
    expect(next.dealers).toHaveLength(s.dealers.length);
    expect(next.dealers.find((d) => d.id === account.dealerId)?.verified).toBe(true);
  });
  it("retains registered profiles when entering and leaving demo accounts", () => {
    const account = {
      id: "account-test",
      name: "Test Owner",
      phone: "+2207654321",
      role: "Customer" as const,
      salt: "test",
      passwordHash: "hash",
    };
    const s = reconcile(fresh(), registerAccount(fresh(), account));
    expect(activeUserId(s)).toBe(account.id);
    expect(s.profile.name).toBe("Test Owner");
    const mechanic = reconcile(s, switchDemoRole(s, "Mechanic"));
    expect(mechanic.profile.name).toBe("Omar Ceesay");
    expect(reconcile(mechanic, switchDemoRole(mechanic, "Customer")).profile.name).toBe(
      "Test Owner",
    );
  });
  it("prevents administration from republishing sold parts or incomplete drafts", () => {
    const s = fresh();
    const p = {
      ...s.products[0]!,
      id: "draft",
      name: "Draft part",
      images: [],
      moderation: "Draft",
    };
    const draft = saveListing(s, p, true);
    const admin = { ...draft, role: "Admin" };
    expect(moderateListing(admin, p.id, "Approved")).toBe(admin);
    const sold = { ...admin.products[0]!, moderation: "Sold", stock: 0, published: false };
    admin.products[0] = sold;
    expect(moderateListing(admin, p.id, "Approved")).toBe(admin);
    expect(publicProduct(admin, sold)).toBe(false);
  });
});
