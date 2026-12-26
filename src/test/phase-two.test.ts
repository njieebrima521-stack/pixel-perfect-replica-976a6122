import { describe, it, expect } from "vitest";
import {
  demoInitialState,
  migrateState,
  checkout,
  submitOffer,
  selectOffer,
  visibleOrders,
  advanceDelivery,
  reconcile,
  publicProduct,
  updateOrder,
  activeDealer,
  changeRequestStatus,
} from "@/features/marketplace/operations";
import { initialState, type DemoState } from "@/features/marketplace/data";
const fresh = (): DemoState => structuredClone(demoInitialState);

describe("DEPANEH connected prototype rules", () => {
  it("preserves legacy saved records and adds ownership without replacing IDs", () => {
    const legacy = structuredClone(initialState);
    const migrated = migrateState(legacy);
    expect(migrated.orders[0]?.id).toBe("DP-2048");
    expect(migrated.orders[0]?.dealerId).toBe("dealer-2");
    expect(migrated.products.find((p) => p.id === "turbo")?.dealerId).toBe("dealer-1");
    expect(migrated.requests[0]?.offers[1]?.requestId).toBe("RQ-1042");
  });
  it("only lets the active dealer manage its inventory and keeps editing ownership", () => {
    const s = { ...fresh(), role: "Dealer", activeDealerId: "dealer-2" };
    const added = {
      ...s.products[0]!,
      id: "new-part",
      seller: activeDealer(s).name,
      dealerId: s.activeDealerId,
      moderation: "Pending",
      published: false,
    };
    const saved = reconcile(s, { ...s, products: [added, ...s.products] });
    expect(saved.products.find((p) => p.id === "new-part")?.dealerId).toBe("dealer-2");
    const tampered = reconcile(s, {
      ...s,
      products: s.products.map((p) => (p.id === "turbo" ? { ...p, price: 1 } : p)),
    });
    expect(tampered.products.find((p) => p.id === "turbo")?.price).toBe(18500);
  });
  it("submits an independent dealer offer, updates request and notifies its mechanic once", () => {
    const s = { ...fresh(), role: "Dealer", activeDealerId: "dealer-3" };
    const next = submitOffer(s, "RQ-1042", {
      price: 3800,
      quantity: 4,
      condition: "New",
      notes: "Pickup in Brikama",
    });
    const offer = next.requests[0]?.offers.at(-1);
    expect(offer?.dealerId).toBe("dealer-3");
    expect(offer?.dealer).toBe("Sowe Motors");
    expect(next.requests[0]?.status).toBe("Offers received");
    expect(
      next.notifications.filter((n) => n.userId === "mechanic-1" && n.text.includes("Sowe Motors")),
    ).toHaveLength(1);
    expect(
      submitOffer(next, "RQ-1042", { price: 3800, quantity: 4, condition: "New", notes: "Repeat" }),
    ).toBe(next);
  });
  it("creates exactly one selected-offer order linked to the correct mechanic and dealer", () => {
    const s = { ...fresh(), role: "Mechanic" };
    const next = selectOffer(s, "RQ-1042", "OF-2");
    expect(next.orders).toHaveLength(s.orders.length + 1);
    expect(next.orders[0]).toMatchObject({
      customerId: "mechanic-1",
      dealerId: "dealer-2",
      requestId: "RQ-1042",
      offerId: "OF-2",
      total: 7900,
    });
    expect(next.requests[0]).toMatchObject({
      status: "Order created",
      selectedOfferId: "OF-2",
      orderId: next.orders[0]?.id,
    });
    expect(selectOffer(next, "RQ-1042", "OF-1")).toBe(next);
    expect(visibleOrders(next, "mechanic")).toHaveLength(1);
    expect(visibleOrders({ ...next, activeDealerId: "dealer-2" }, "dealer")).toHaveLength(2);
  });
  it("groups direct purchases into seller-specific orders with one total delivery charge", () => {
    const s = { ...fresh(), cart: { turbo: 1, brakes: 2 } };
    const next = checkout(s, {
      name: "Demo buyer",
      phone: "sample",
      address: "Bakau",
      fulfilment: "Delivery",
    });
    const orders = next.orders.slice(0, 2);
    expect(orders.map((o) => o.dealerId)).toEqual(["dealer-1", "dealer-2"]);
    expect(orders.reduce((n, o) => n + o.total, 0)).toBe(27250);
    expect(next.deliveries).toHaveLength(3);
    expect(next.cart).toEqual({});
    expect(next.products.find((p) => p.id === "brakes")?.stock).toBe(22);
  });
  it("rejects checkout for unapproved, unpublished or insufficient-stock parts", () => {
    const details = {
      name: "Demo buyer",
      phone: "sample",
      address: "Bakau",
      fulfilment: "Delivery",
    };
    for (const cart of [{ "pending-filter": 1 }, { "rejected-alternator": 1 }, { turbo: 9 }]) {
      const s = { ...fresh(), cart };
      expect(checkout(s, details)).toBe(s);
    }
    const s = { ...fresh(), cart: { turbo: 1 } };
    s.products[0]!.published = false;
    expect(checkout(s, details)).toBe(s);
  });
  it("keeps each delivery independent and completes its own linked customer order", () => {
    let s = checkout(
      { ...fresh(), cart: { turbo: 1 } },
      { name: "Demo buyer", phone: "sample", address: "Bakau", fulfilment: "Delivery" },
    );
    s.role = "Delivery";
    const first = s.deliveries[0]!,
      original = s.deliveries[1]!.status;
    for (let i = 0; i < 6; i++) s = advanceDelivery(s, first.id);
    expect(s.deliveries.find((d) => d.id === first.id)?.status).toBe("Delivery completed");
    expect(s.deliveries[1]?.status).toBe(original);
    expect(s.orders.find((o) => o.id === first.orderId)?.status).toBe("Completed");
    expect(advanceDelivery(s, first.id)).toBe(s);
    expect(
      s.notifications.filter(
        (n) => n.userId === "customer-1" && n.text.includes("Delivery completed"),
      ),
    ).toHaveLength(1);
  });
  it("blocks operational actions for suspended accounts", () => {
    const s = { ...fresh(), role: "Dealer", activeDealerId: "dealer-3" };
    s.users = s.users.map((u) => (u.dealerId === "dealer-3" ? { ...u, status: "Suspended" } : u));
    expect(
      submitOffer(s, "RQ-1042", { price: 1, quantity: 2, condition: "New", notes: "blocked" }),
    ).toBe(s);
    expect(reconcile(s, { ...s, products: [] })).toBe(s);
    const c = { ...fresh(), cart: { turbo: 1 } };
    c.users = c.users.map((u) => (u.id === "customer-1" ? { ...u, status: "Suspended" } : u));
    expect(
      checkout(c, { name: "demo", phone: "sample", address: "Bakau", fulfilment: "Delivery" }),
    ).toBe(c);
  });
  it("only approved published listings are purchasable and dealer approval creates a real demo identity", () => {
    const s = { ...fresh(), role: "Admin" };
    expect(
      publicProduct(
        s,
        s.products.find((p) => p.id === "pending-filter")!,
      ),
    ).toBe(false);
    const approved = reconcile(s, {
      ...s,
      products: s.products.map((p) =>
        p.id === "pending-filter" ? { ...p, moderation: "Approved", published: true } : p,
      ),
      applications: s.applications.map((a, i) => (i === 0 ? { ...a, status: "Approved" } : a)),
    });
    expect(
      publicProduct(
        approved,
        approved.products.find((p) => p.id === "pending-filter")!,
      ),
    ).toBe(true);
    expect(approved.dealers).toHaveLength(s.dealers.length + 1);
    expect(approved.users.some((u) => u.dealerId === approved.dealers.at(-1)?.id)).toBe(true);
  });
  it("prevents skipped order stages and cross-dealer status writes", () => {
    const s = { ...fresh(), role: "Dealer", activeDealerId: "dealer-2" };
    expect(updateOrder(s, "DP-2048", "Completed")).toBe(s);
    const next = updateOrder(s, "DP-2048", "Processing");
    expect(next.orders[0]?.status).toBe("Processing");
    const other = { ...s, activeDealerId: "dealer-1" };
    expect(updateOrder(other, "DP-2048", "Processing")).toBe(other);
  });
  it("preserves connected records and read notifications through a JSON reload", () => {
    const s = selectOffer({ ...fresh(), role: "Mechanic" }, "RQ-1042", "OF-2");
    s.notifications = s.notifications.map((n) => ({ ...n, read: true }));
    const reloaded = migrateState(JSON.parse(JSON.stringify(s)));
    expect(reloaded.requests[0]?.orderId).toBe(reloaded.orders[0]?.id);
    expect(reloaded.orders[0]?.dealerId).toBe("dealer-2");
    expect(reloaded.notifications.every((n) => n.read)).toBe(true);
    expect(reloaded.orders).toHaveLength(2);
  });
  it("keeps request drafts private until submission and stops offers after cancellation", () => {
    const s = { ...fresh(), role: "Mechanic" };
    s.requests = [
      { ...s.requests[0]!, id: "draft-request", offers: [], status: "Draft" },
      ...s.requests,
    ];
    const submitted = changeRequestStatus(s, "draft-request", "Submitted");
    expect(submitted.requests[0]?.status).toBe("Awaiting offers");
    const cancelled = changeRequestStatus(submitted, "draft-request", "Cancelled");
    expect(cancelled.requests[0]?.status).toBe("Cancelled");
    const dealer = { ...cancelled, role: "Dealer", activeDealerId: "dealer-3" };
    expect(
      submitOffer(dealer, "draft-request", {
        price: 2300,
        quantity: 4,
        condition: "New",
        notes: "blocked",
      }),
    ).toBe(dealer);
  });
});
