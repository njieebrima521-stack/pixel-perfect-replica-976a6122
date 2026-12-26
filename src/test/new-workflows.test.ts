import { describe, expect, it } from "vitest";
import {
  demoInitialState,
  publicProduct,
  checkout,
  migrateState,
  activeUserId,
} from "@/features/marketplace/operations";
import {
  saveListing,
  manageListing,
  moderateListing,
  listingError,
} from "@/features/marketplace/listings";
import {
  normalizePhone,
  registerAccount,
  signInAccount,
  submitBooking,
  acceptBooking,
  advanceBooking,
  cancelBooking,
  declineBooking,
  bookingError,
  serviceCategories,
  type BookingInput,
} from "@/features/marketplace/enhancements";
import { compatible, type Product } from "@/features/marketplace/data";
const fresh = () => structuredClone(demoInitialState);
function part(): Product {
  return {
    ...fresh().products[0]!,
    id: "test-listing",
    sellerId: "customer-1",
    sellerType: "Individual Vehicle Owner",
    name: "Working alternator",
    images: ["data:image/jpeg;base64,test"],
    image: "data:image/jpeg;base64,test",
    region: "West Coast",
    area: "Brikama",
    location: "Brikama",
    description: "Tested and functional spare part.",
    published: false,
    moderation: "Pending Approval",
  };
}
function booking(): BookingInput {
  return {
    id: "BK-TEST",
    service: serviceCategories[0]!,
    vehicle: { make: "Toyota", model: "Corolla", year: 2020, engine: "1.8L" },
    registration: "",
    description: "Engine will not start after stopping.",
    urgency: "Urgent",
    instructions: "",
    location: "West Coast",
    area: "Brikama",
    landmark: "Market",
    phone: "+2207654321",
    directions: "",
    timing: "Immediate assistance",
    date: "",
    time: "",
  };
}
describe("individual seller marketplace", () => {
  it("assigns the correct owner and waits for admin approval", () => {
    const s = saveListing(fresh(), part());
    const p = s.products[0]!;
    expect(p.sellerId).toBe("customer-1");
    expect(p.sellerType).toBe("Individual Vehicle Owner");
    expect(publicProduct(s, p)).toBe(false);
    const approved = moderateListing({ ...s, role: "Admin" }, p.id, "Approved");
    expect(publicProduct(approved, approved.products[0]!)).toBe(true);
  });
  it("requires photographs, compatibility, price and location", () => {
    for (const invalid of [
      { images: [] },
      { make: "" },
      { price: 0 },
      { stock: 1.5 },
      { area: "" },
    ])
      expect(listingError({ ...part(), ...invalid })).not.toBe("");
    expect(listingError(part())).toBe("");
  });
  it("cannot edit or delete another seller’s listing", () => {
    const s = saveListing(fresh(), part());
    const other = { ...s, role: "Mechanic" };
    expect(saveListing(other, { ...s.products[0]!, price: 1 })).toBe(other);
    expect(manageListing(other, "test-listing", "delete")).toBe(other);
  });
  it("requires rejection reasons and allows only administrators to moderate", () => {
    const s = saveListing(fresh(), part());
    expect(moderateListing(s, "test-listing", "Approved")).toBe(s);
    const admin = { ...s, role: "Admin" };
    expect(moderateListing(admin, "test-listing", "Rejected")).toBe(admin);
    const rejected = moderateListing(admin, "test-listing", "Rejected", "Unclear photos");
    expect(rejected.products[0]?.rejectionReason).toBe("Unclear photos");
    expect(publicProduct(rejected, rejected.products[0]!)).toBe(false);
  });
  it("connects individual orders to the seller and preserves local photographs after reload", () => {
    const s = moderateListing(
      { ...saveListing(fresh(), part()), role: "Admin" },
      "test-listing",
      "Approved",
    );
    const bought = checkout(
      { ...s, role: "Customer", cart: { "test-listing": 1 } },
      { name: "Buyer", phone: "+2207654321", address: "Brikama", fulfilment: "Pickup" },
    );
    expect(bought.orders[0]?.dealerId).toBe("customer-1");
    expect(bought.orders[0]?.items[0]?.product.sellerId).toBe("customer-1");
    const reload = migrateState(JSON.parse(JSON.stringify(bought)));
    expect(reload.products[0]?.image).toContain("data:image");
    expect(reload.orders[0]?.dealerId).toBe("customer-1");
  });
  it("keeps sold and unpublished parts out of discovery", () => {
    let s = moderateListing(
      { ...saveListing(fresh(), part()), role: "Admin" },
      "test-listing",
      "Approved",
    );
    s = manageListing({ ...s, role: "Customer" }, "test-listing", "Sold");
    expect(s.products[0]?.stock).toBe(0);
    expect(publicProduct(s, s.products[0]!)).toBe(false);
  });
  it("recognises additional compatible vehicles", () => {
    expect(
      compatible(
        { ...part(), compatibility: [{ make: "Honda", model: "Civic", year: 2019, engine: "" }] },
        { make: "Honda", model: "Civic", year: 2019, engine: "2.0L" },
      ),
    ).toBe(true);
  });
});
describe("phone prototype accounts", () => {
  it("normalizes Gambian numbers and rejects invalid numbers", () => {
    expect(normalizePhone("765 4321")).toBe("+2207654321");
    expect(normalizePhone("+220 765 4321")).toBe("+2207654321");
    expect(normalizePhone("+1 555")).toBe(null);
  });
  it("registers without email, retains hashed credentials, and rejects duplicates", () => {
    const account = {
      id: "test-account",
      name: "Test Owner",
      phone: "+2207654321",
      role: "Customer" as const,
      salt: "salt",
      passwordHash: "hash",
    };
    const s = registerAccount(fresh(), account);
    expect(s.accounts[0]).toEqual(account);
    expect(s.profile.email).toBe("");
    expect(activeUserId(s)).toBe(account.id);
    expect(registerAccount(s, account)).toBe(s);
    expect(signInAccount({ ...s, role: "Mechanic" }, account).role).toBe("Customer");
  });
});
describe("mechanic booking relationships", () => {
  it("shares a booking with its customer and assigned mechanic through completion", () => {
    let s = submitBooking(fresh(), booking());
    expect(s.bookings[0]?.customerId).toBe("customer-1");
    s = acceptBooking({ ...s, role: "Mechanic" }, "BK-TEST");
    expect(s.bookings[0]?.mechanicId).toBe("mechanic-1");
    for (let i = 0; i < 6; i++) s = advanceBooking(s, "BK-TEST");
    expect(s.bookings[0]?.status).toBe("Completed");
    expect(
      s.notifications.some((n) => n.userId === "customer-1" && n.text.includes("Completed")),
    ).toBe(true);
    expect(advanceBooking(s, "BK-TEST")).toBe(s);
  });
  it("does not allow self assignment, unavailable mechanics or another customer’s cancellation", () => {
    const s = submitBooking({ ...fresh(), role: "Mechanic" }, booking());
    expect(acceptBooking(s, "BK-TEST")).toBe(s);
    const next = submitBooking(fresh(), booking());
    expect(
      acceptBooking(
        { ...next, role: "Mechanic", mechanicAvailability: { "mechanic-1": false } },
        "BK-TEST",
      ).bookings[0]?.mechanicId,
    ).toBeUndefined();
    expect(cancelBooking({ ...next, role: "Mechanic" }, "BK-TEST").bookings[0]?.status).toBe(
      "Awaiting mechanic",
    );
  });
  it("allows eligible cancellation and hides declined requests from that mechanic", () => {
    const s = submitBooking(fresh(), booking());
    expect(cancelBooking(s, "BK-TEST").bookings[0]?.status).toBe("Cancelled");
    const declined = declineBooking({ ...s, role: "Mechanic" }, "BK-TEST");
    expect(declined.bookings[0]?.declinedBy).toContain("mechanic-1");
    expect(acceptBooking(declined, "BK-TEST")).toBe(declined);
  });
  it("requires a future time for scheduled bookings", () => {
    expect(
      bookingError({
        ...booking(),
        timing: "Scheduled assistance",
        date: "2020-01-01",
        time: "12:00",
      }),
    ).toContain("future");
    expect(bookingError(booking())).toBe("");
  });
});
