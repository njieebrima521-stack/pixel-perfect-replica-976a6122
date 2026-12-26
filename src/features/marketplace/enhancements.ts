import type { DemoState, MechanicBooking, PrototypeAccount } from "./data";
import { activeUserId, canOperate, notify } from "./operations";

export function normalizePhone(phone: string): string | null {
  const digits = phone.replace(/[\s()-]/g, "");
  const local = digits.startsWith("+220") ? digits.slice(4) : digits;
  return /^[2-9]\d{6}$/.test(local) ? `+220${local}` : null;
}
// Browser-only event calls: salted PBKDF2 is a prototype verifier, not production authentication.
export async function passwordVerifier(password: string, salt: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: new TextEncoder().encode(salt), iterations: 210000, hash: "SHA-256" },
    key,
    256,
  );
  return Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, "0")).join("");
}
export function registerAccount(
  s: DemoState,
  account: PrototypeAccount,
  business?: { name: string; location: string; description: string },
): DemoState {
  const phone = normalizePhone(account.phone);
  if (
    !phone ||
    s.accounts.some((a) => normalizePhone(a.phone) === phone) ||
    !account.name.trim() ||
    !account.passwordHash ||
    !account.salt
  )
    return s;
  account = { ...account, phone };
  if (account.role === "Dealer" && (!business?.name.trim() || !business.location.trim())) return s;
  let next: DemoState = {
    ...s,
    accounts: [...s.accounts, account],
    accountIds: { ...s.accountIds, [account.role]: account.id },
    role: account.role,
    cart: {},
    vehicle: null,
    profile: { name: account.name, phone: account.phone, email: "" },
    users: [
      ...s.users,
      {
        id: account.id,
        name: account.name,
        role: account.role,
        status: "Active",
        ...(account.dealerId ? { dealerId: account.dealerId } : {}),
      },
    ],
  };
  if (account.role === "Dealer" && business && account.dealerId) {
    next = {
      ...next,
      activeDealerId: account.dealerId,
      applications: [
        ...next.applications,
        { id: account.id, name: business.name, location: business.location, status: "Pending" },
      ],
      dealers: [
        ...next.dealers,
        {
          id: account.dealerId,
          name: business.name,
          location: business.location,
          description: business.description,
          contact: account.phone,
          initials: business.name.slice(0, 2).toUpperCase(),
          status: "Pending",
          verified: false,
          rating: "New",
          listings: 0,
        },
      ],
    };
    next = notify(
      next,
      `application:${account.id}`,
      `${business.name} submitted a dealer application.`,
      ["admin-1", account.id],
      "/workspace/admin/dealers",
    );
  }
  return next;
}
export function signInAccount(s: DemoState, account: PrototypeAccount): DemoState {
  if (s.users.find((u) => u.id === account.id)?.status === "Suspended") return s;
  return {
    ...s,
    role: account.role,
    accountIds: { ...s.accountIds, [account.role]: account.id },
    ...(account.dealerId ? { activeDealerId: account.dealerId } : {}),
    cart: {},
    vehicle: null,
    profile: { name: account.name, phone: account.phone, email: "" },
  };
}
export function switchDemoRole(s: DemoState, role: string): DemoState {
  const next = { ...s, role };
  const id = activeUserId(next);
  const account = next.accounts.find((a) => a.id === id);
  const user = next.users.find((u) => u.id === id);
  return {
    ...next,
    vehicle: null,
    cart: {},
    profile: {
      name: account?.name ?? user?.name ?? s.profile.name,
      phone: account?.phone ?? "+220 000 0000 (sample)",
      email: "",
    },
  };
}
export const serviceCategories = [
  "Emergency vehicle breakdown",
  "Engine problems",
  "Battery problems",
  "Flat tyre",
  "Brake problems",
  "Electrical problems",
  "Overheating",
  "General vehicle inspection",
  "Routine maintenance",
  "Other mechanical problems",
];
export const bookingStages = [
  "Submitted",
  "Awaiting mechanic",
  "Accepted",
  "Mechanic assigned",
  "On the way",
  "Arrived",
  "In progress",
  "Completed",
];
export type BookingInput = Omit<
  MechanicBooking,
  "customerId" | "customerName" | "status" | "mechanicId" | "declinedBy" | "history"
>;
export function bookingError(b: BookingInput): string {
  if (!serviceCategories.includes(b.service)) return "Choose a service.";
  if (
    !b.vehicle.make.trim() ||
    !b.vehicle.model.trim() ||
    !Number.isInteger(b.vehicle.year) ||
    b.vehicle.year < 1980 ||
    b.vehicle.year > new Date().getFullYear() + 1
  )
    return "Enter a valid vehicle make, model and year.";
  if (b.description.trim().length < 10) return "Describe the problem in at least 10 characters.";
  if (!["Emergency", "Urgent", "Normal"].includes(b.urgency)) return "Choose an urgency level.";
  if (!b.location.trim() || !b.area.trim()) return "Enter the service location and area.";
  if (!normalizePhone(b.phone)) return "Enter a valid seven-digit Gambian phone number (+220).";
  if (!["Immediate assistance", "Scheduled assistance"].includes(b.timing))
    return "Choose when you need assistance.";
  if (
    b.timing === "Scheduled assistance" &&
    (!b.date ||
      !b.time ||
      !Number.isFinite(Date.parse(`${b.date}T${b.time}`)) ||
      new Date(`${b.date}T${b.time}`).getTime() <= Date.now())
  )
    return "Choose a future date and time.";
  return "";
}
export function submitBooking(s: DemoState, b: BookingInput): DemoState {
  if (
    !["Customer", "Mechanic"].includes(s.role) ||
    !canOperate(s) ||
    bookingError(b) ||
    s.bookings.some((x) => x.id === b.id)
  )
    return s;
  const customerId = activeUserId(s);
  const now = new Date().toISOString();
  const booking: MechanicBooking = {
    ...b,
    phone: normalizePhone(b.phone)!,
    customerId,
    customerName: s.profile.name,
    status: "Awaiting mechanic",
    declinedBy: [],
    history: [
      { status: "Submitted", date: now },
      { status: "Awaiting mechanic", date: now },
    ],
  };
  const next = { ...s, bookings: [booking, ...s.bookings] };
  return notify(
    next,
    `booking:${b.id}:Submitted`,
    `Booking ${b.id} submitted: ${b.service}. Awaiting a mechanic; no arrival time is guaranteed.`,
    [
      customerId,
      ...s.users.filter((u) => u.role === "Mechanic" && u.status !== "Suspended").map((u) => u.id!),
    ],
    "/account",
  );
}
export function canAcceptBooking(s: DemoState, b: MechanicBooking): boolean {
  const id = activeUserId(s);
  return (
    canOperate(s) &&
    s.role === "Mechanic" &&
    s.mechanicAvailability[id] !== false &&
    b.customerId !== id &&
    !b.mechanicId &&
    b.status === "Awaiting mechanic" &&
    !b.declinedBy.includes(id)
  );
}
export function acceptBooking(s: DemoState, id: string): DemoState {
  const b = s.bookings.find((x) => x.id === id);
  if (!b || !canAcceptBooking(s, b)) return s;
  const mechanicId = activeUserId(s),
    date = new Date().toISOString();
  let next = {
    ...s,
    bookings: s.bookings.map((x) =>
      x.id === id
        ? {
            ...x,
            mechanicId,
            status: "Accepted",
            history: [...x.history, { status: "Accepted", date }],
          }
        : x,
    ),
  };
  next = notify(
    next,
    `booking:${id}:Accepted`,
    `Booking ${id} accepted by ${s.users.find((u) => u.id === mechanicId)?.name ?? "your mechanic"}.`,
    [b.customerId, mechanicId],
    "/account",
  );
  return next;
}
export function declineBooking(s: DemoState, id: string): DemoState {
  const b = s.bookings.find((x) => x.id === id);
  if (
    !b ||
    s.role !== "Mechanic" ||
    !canOperate(s) ||
    b.mechanicId ||
    b.status !== "Awaiting mechanic" ||
    b.customerId === activeUserId(s)
  )
    return s;
  return {
    ...s,
    bookings: s.bookings.map((x) =>
      x.id === id ? { ...x, declinedBy: [...new Set([...x.declinedBy, activeUserId(s)])] } : x,
    ),
  };
}
export function advanceBooking(s: DemoState, id: string): DemoState {
  const b = s.bookings.find((x) => x.id === id);
  if (
    !b ||
    !canOperate(s) ||
    s.role !== "Mechanic" ||
    b.mechanicId !== activeUserId(s) ||
    ["Completed", "Cancelled", "Submitted", "Awaiting mechanic"].includes(b.status)
  )
    return s;
  const status = bookingStages[bookingStages.indexOf(b.status) + 1];
  if (!status) return s;
  const date = new Date().toISOString();
  const next = {
    ...s,
    bookings: s.bookings.map((x) =>
      x.id === id ? { ...x, status, history: [...x.history, { status, date }] } : x,
    ),
  };
  return notify(
    next,
    `booking:${id}:${status}`,
    `Booking ${id}: ${status}.`,
    [b.customerId, b.mechanicId],
    "/account",
  );
}
export function canCancelBooking(s: DemoState, b: MechanicBooking): boolean {
  return (
    canOperate(s) &&
    b.customerId === activeUserId(s) &&
    ["Submitted", "Awaiting mechanic", "Accepted", "Mechanic assigned"].includes(b.status)
  );
}
export function cancelBooking(s: DemoState, id: string): DemoState {
  const b = s.bookings.find((x) => x.id === id);
  if (!b || !canCancelBooking(s, b)) return s;
  const next = {
    ...s,
    bookings: s.bookings.map((x) =>
      x.id === id
        ? {
            ...x,
            status: "Cancelled",
            history: [...x.history, { status: "Cancelled", date: new Date().toISOString() }],
          }
        : x,
    ),
  };
  return notify(
    next,
    `booking:${id}:Cancelled`,
    `Booking ${id} cancelled.`,
    [b.customerId, ...(b.mechanicId ? [b.mechanicId] : [])],
    "/account",
  );
}
