import {
  initialState,
  initialProducts,
  initialDealers,
  nextDelivery,
  type DemoState,
  type Order,
  type Product,
  type Offer,
} from "./data";

export function activeUserId(s: DemoState): string {
  const accountId = s.accountIds[s.role];
  if (
    accountId &&
    (s.role !== "Dealer" ||
      s.accounts.find((a) => a.id === accountId)?.dealerId === s.activeDealerId)
  )
    return accountId;
  if (s.role === "Dealer")
    return s.users.find((u) => u.dealerId === s.activeDealerId)?.id ?? `user-${s.activeDealerId}`;
  return `${s.role.toLowerCase()}-1`;
}
export function activeDealer(s: DemoState) {
  return s.dealers.find((d) => d.id === s.activeDealerId) ?? s.dealers[0]!;
}
export function canOperate(s: DemoState) {
  return s.users.find((u) => u.id === activeUserId(s))?.status !== "Suspended";
}
export function publicProduct(s: DemoState, p: Product) {
  if (p.sellerId)
    return (
      p.published &&
      p.moderation === "Approved" &&
      s.users.find((u) => u.id === p.sellerId)?.status !== "Suspended"
    );
  const d = s.dealers.find((d) => d.id === p.dealerId || d.name === p.seller);
  return (
    p.published &&
    p.moderation === "Approved" &&
    !!d?.verified &&
    d.status === "Approved" &&
    s.users.find((u) => u.dealerId === d.id)?.status !== "Suspended"
  );
}
export function visibleOrders(s: DemoState, role = s.role.toLowerCase()) {
  return s.orders.filter(
    (o) =>
      role === "admin" ||
      (role === "dealer"
        ? o.dealerId === s.activeDealerId
        : o.customerId === activeUserId(s) || o.dealerId === activeUserId(s)),
  );
}
export function notify(
  s: DemoState,
  key: string,
  text: string,
  userIds: string[],
  target = "",
): DemoState {
  const ids = [...new Set(userIds)];
  const notifications = ids
    .filter((id) => !s.notifications.some((n) => n.id === `${key}:${id}`))
    .map((userId) => ({ id: `${key}:${userId}`, userId, target, text, read: false }));
  return {
    ...s,
    notifications: [...notifications, ...s.notifications],
    activity: s.activity.some((a) => a.id === key)
      ? s.activity
      : [{ id: key, text, date: new Date().toISOString() }, ...s.activity],
  };
}
function dealerUser(s: DemoState, id: string) {
  return s.users.find((u) => u.id === id || u.dealerId === id)?.id ?? `user-${id}`;
}

// Add relationship fields without replacing existing arrays or changing saved IDs.
export function migrateState(raw: Partial<DemoState>): DemoState {
  const base = { ...initialState, ...raw };
  const dealers = Array.isArray(raw.dealers) && raw.dealers.length ? raw.dealers : initialDealers;
  const products = (Array.isArray(raw.products) ? raw.products : initialState.products).map(
    (p) => ({
      ...p,
      dealerId:
        p.sellerId ?? p.dealerId ?? dealers.find((d) => d.name === p.seller)?.id ?? "dealer-1",
      image: p.image?.startsWith("blob:") ? initialProducts[0]!.image : p.image,
    }),
  );
  const users = [
    ...(Array.isArray(raw.users) ? raw.users : initialState.users).map((u, i) => ({
      ...u,
      id: u.id ?? (u.role === "Dealer" ? "user-dealer-1" : `${u.role.toLowerCase()}-1`),
      ...(u.role === "Dealer" ? { dealerId: u.dealerId ?? "dealer-1" } : {}),
    })),
  ];
  for (const u of initialState.users)
    if (!users.some((x) => x.id === u.id)) users.push(u as (typeof users)[number]);
  const orders = (Array.isArray(raw.orders) ? raw.orders : initialState.orders).flatMap((o) => {
    const groups = new Map<string, Order["items"]>();
    for (const item of o.items) {
      const id =
        item.product.sellerId ??
        item.product.dealerId ??
        dealers.find((d) => d.name === item.product.seller)?.id ??
        "dealer-1";
      groups.set(id, [
        ...(groups.get(id) ?? []),
        { ...item, product: { ...item.product, dealerId: id } },
      ]);
    }
    return [...groups.entries()].map(([dealerId, items], i) => {
      const subtotal = items.reduce((n, item) => n + item.qty * item.product.price, 0);
      const fee =
        i === 0
          ? (o.deliveryFee ??
            Math.max(
              0,
              o.total - o.items.reduce((n, item) => n + item.qty * item.product.price, 0),
            ))
          : 0;
      return {
        ...o,
        id: groups.size > 1 ? `${o.id}-${i + 1}` : o.id,
        items,
        dealerId,
        customerId: o.customerId ?? "customer-1",
        subtotal,
        deliveryFee: fee,
        total: subtotal + fee,
        date: o.date ?? "2026-12-24T08:00:00Z",
      };
    });
  });
  const requests = (Array.isArray(raw.requests) ? raw.requests : initialState.requests).map(
    (r) => ({
      ...r,
      ownerId: r.ownerId ?? "mechanic-1",
      status:
        r.status === "Open"
          ? r.offers.length
            ? "Offers received"
            : "Awaiting offers"
          : r.status === "Selected"
            ? "Order created"
            : r.status,
      offers: r.offers.map((o) => ({
        ...o,
        dealerId: o.dealerId ?? dealers.find((d) => d.name === o.dealer)?.id ?? "dealer-1",
        requestId: r.id,
        date: o.date ?? "2026-12-24T08:00:00Z",
        location: o.location ?? dealers.find((d) => d.name === o.dealer)?.location ?? "The Gambia",
        availability: o.availability ?? "In stock",
      })),
    }),
  );
  const deliveries = Array.isArray(raw.deliveries)
    ? raw.deliveries
    : orders
        .filter((o) => o.fulfilment === "Delivery" && o.status !== "Cancelled")
        .map((o) => ({
          id: `DL-${o.id}`,
          orderId: o.id,
          personnelId: "delivery-1",
          status: o.id === "DP-2048" ? (raw.deliveryStatus ?? "Assigned") : "Assigned",
        }));
  return {
    ...base,
    accounts: Array.isArray(raw.accounts) ? raw.accounts : [],
    accountIds: raw.accountIds ?? {},
    bookings: Array.isArray(raw.bookings) ? raw.bookings : [],
    mechanicAvailability: raw.mechanicAvailability ?? initialState.mechanicAvailability,
    onboardingComplete: raw.onboardingComplete === true,
    products,
    dealers,
    users,
    orders,
    requests,
    deliveries,
    activity: Array.isArray(raw.activity) ? raw.activity : [],
    activeDealerId: raw.activeDealerId ?? "dealer-1",
    notifications: (Array.isArray(raw.notifications)
      ? raw.notifications
      : initialState.notifications
    ).map((n) => ({ ...n, userId: n.userId ?? "customer-1" })),
    applications: base.applications.map((a, i) => ({ ...a, id: a.id ?? `application-${i + 1}` })),
    vehicles: base.vehicles.map((v, i) => ({
      ...v,
      id: v.id ?? `vehicle-${i + 1}`,
      ownerId: v.ownerId ?? "mechanic-1",
    })),
  };
}
export const demoInitialState = migrateState(initialState);
export function checkout(
  s: DemoState,
  details: { name: string; phone: string; address: string; fulfilment: string },
): DemoState {
  if (!canOperate(s)) return s;
  const selected = s.products.filter((p) => (s.cart[p.id] ?? 0) > 0);
  if (
    !selected.length ||
    selected.some(
      (p) =>
        !publicProduct(s, p) || !Number.isInteger(s.cart[p.id]) || (s.cart[p.id] ?? 0) > p.stock,
    )
  )
    return s;
  const groups = new Map<string, Order["items"]>();
  for (const p of selected) {
    const id = p.sellerId ?? p.dealerId!;
    groups.set(id, [...(groups.get(id) ?? []), { product: p, qty: s.cart[p.id] ?? 1 }]);
  }
  const batch = crypto.randomUUID().slice(0, 8);
  const orders = [...groups.entries()].map(([dealerId, items], i): Order => {
    const subtotal = items.reduce((n, item) => n + item.qty * item.product.price, 0);
    const deliveryFee = details.fulfilment === "Delivery" && i === 0 ? 250 : 0;
    return {
      id: `DP-${batch}-${i + 1}`,
      customerId: activeUserId(s),
      dealerId,
      items,
      subtotal,
      deliveryFee,
      total: subtotal + deliveryFee,
      status: "Pending",
      ...details,
      date: new Date().toISOString(),
    };
  });
  let next = {
    ...s,
    cart: {},
    orders: [...orders, ...s.orders],
    products: s.products.map((p) => ({ ...p, stock: p.stock - (s.cart[p.id] ?? 0) })),
  };
  for (const o of orders) next = addOrderEffects(next, o);
  return next;
}
function addOrderEffects(s: DemoState, o: Order): DemoState {
  const deliveries =
    o.fulfilment === "Delivery" && !s.deliveries.some((d) => d.orderId === o.id)
      ? [
          { id: `DL-${o.id}`, orderId: o.id, personnelId: "delivery-1", status: "Assigned" },
          ...s.deliveries,
        ]
      : s.deliveries;
  let next = notify(
    { ...s, deliveries },
    `order:${o.id}`,
    `New simulated order ${o.id} has been placed.`,
    [o.customerId!, dealerUser(s, o.dealerId!), "admin-1"],
    `/orders`,
  );
  if (o.fulfilment === "Delivery")
    next = notify(
      next,
      `assignment:${o.id}`,
      `Delivery assigned for order ${o.id}.`,
      ["delivery-1"],
      "/workspace/delivery/assigned",
    );
  return next;
}
export function selectOffer(
  s: DemoState,
  requestId: string,
  offerId: string,
  fulfilment = "Pickup",
  address = "Collect from seller store",
): DemoState {
  const r = s.requests.find((r) => r.id === requestId);
  const o = r?.offers.find((o) => o.id === offerId);
  if (
    !canOperate(s) ||
    !["Mechanic", "Customer"].includes(s.role) ||
    !r ||
    r.ownerId !== activeUserId(s) ||
    !o ||
    r.selectedOfferId ||
    ["Cancelled", "Completed", "Order created"].includes(r.status) ||
    s.orders.some((x) => x.requestId === requestId) ||
    o.quantity < r.quantity ||
    !Number.isFinite(o.price) ||
    o.price <= 0 ||
    !s.dealers.some((d) => d.id === o.dealerId && d.verified && d.status === "Approved") ||
    s.users.find((u) => u.dealerId === o.dealerId)?.status === "Suspended"
  )
    return s;
  const product: Product = {
    ...initialProducts[0]!,
    id: `offer-${o.id}`,
    name: r.part,
    part: "Dealer offer",
    oem: "",
    make: "",
    model: "",
    from: 0,
    to: 0,
    engine: "",
    seller: o.dealer,
    dealerId: o.dealerId!,
    price: o.price,
    condition: o.condition,
    description: r.description,
  };
  const subtotal = o.price * r.quantity,
    deliveryFee = fulfilment === "Delivery" ? 250 : 0;
  const order: Order = {
    id: `DP-${crypto.randomUUID().slice(0, 8)}`,
    requestId,
    offerId,
    customerId: r.ownerId!,
    dealerId: o.dealerId!,
    items: [{ product, qty: r.quantity }],
    subtotal,
    deliveryFee,
    total: subtotal + deliveryFee,
    status: "Pending",
    fulfilment,
    address,
    name: s.users.find((u) => u.id === r.ownerId)?.name ?? s.profile.name,
    phone: s.profile.phone,
    date: new Date().toISOString(),
  };
  let next = {
    ...s,
    requests: s.requests.map((x) =>
      x.id === requestId
        ? { ...x, status: "Order created", selectedOfferId: offerId, orderId: order.id }
        : x,
    ),
    orders: [order, ...s.orders],
  };
  next = notify(
    next,
    `selected:${requestId}`,
    `Offer from ${o.dealer} selected for ${r.part}.`,
    [r.ownerId!, dealerUser(s, o.dealerId!)],
    `/request/${requestId}`,
  );
  return addOrderEffects(next, order);
}
export function submitOffer(
  s: DemoState,
  requestId: string,
  input: Pick<Offer, "price" | "quantity" | "condition" | "notes">,
): DemoState {
  const r = s.requests.find((r) => r.id === requestId);
  const dealer = activeDealer(s);
  if (
    !canOperate(s) ||
    s.role !== "Dealer" ||
    !dealer.verified ||
    !r ||
    !["Submitted", "Awaiting offers", "Offers received"].includes(r.status) ||
    !Number.isFinite(input.price) ||
    input.price <= 0 ||
    !Number.isInteger(input.quantity) ||
    input.quantity < r.quantity ||
    r.offers.some((o) => o.dealerId === dealer.id)
  )
    return s;
  const offer = {
    ...input,
    id: `OF-${crypto.randomUUID().slice(0, 8)}`,
    dealerId: dealer.id,
    dealer: dealer.name,
    requestId,
    date: new Date().toISOString(),
    location: dealer.location,
    availability: "In stock",
  };
  const next = {
    ...s,
    requests: s.requests.map((x) =>
      x.id === requestId ? { ...x, status: "Offers received", offers: [...x.offers, offer] } : x,
    ),
  };
  return notify(
    next,
    `offer:${offer.id}`,
    `${dealer.name} submitted an offer for ${r.part}.`,
    [r.ownerId!],
    `/request/${r.id}`,
  );
}
export function allowedOrderStatuses(o: Order): string[] {
  const stages = [
    "Pending",
    "Confirmed",
    "Processing",
    o.fulfilment === "Pickup" ? "Ready for collection" : "Out for delivery",
    "Completed",
  ];
  if (["Completed", "Cancelled"].includes(o.status)) return [o.status];
  const i = stages.indexOf(o.status);
  return [
    o.status,
    stages[i + 1] ?? o.status,
    ...(["Pending", "Confirmed", "Processing"].includes(o.status) ? ["Cancelled"] : []),
  ];
}
export function updateOrder(s: DemoState, id: string, status: string): DemoState {
  const o = s.orders.find((o) => o.id === id);
  if (
    !canOperate(s) ||
    !o ||
    status === o.status ||
    !allowedOrderStatuses(o).includes(status) ||
    (s.role !== "Admin" &&
      o.dealerId !== (s.role === "Dealer" ? s.activeDealerId : activeUserId(s)))
  )
    return s;
  if (
    o.fulfilment === "Delivery" &&
    status === "Completed" &&
    !s.deliveries.some((d) => d.orderId === id && d.status === "Delivery completed")
  )
    return s;
  const next = {
    ...s,
    orders: s.orders.map((x) => (x.id === id ? { ...x, status } : x)),
    requests: s.requests.map((r) =>
      r.orderId === id && ["Completed", "Cancelled"].includes(status) ? { ...r, status } : r,
    ),
  };
  return notify(
    next,
    `order-status:${id}:${status}`,
    `Order ${id} is now ${status.toLowerCase()}.`,
    [o.customerId!, dealerUser(s, o.dealerId!), "admin-1"],
    "/orders",
  );
}
export function advanceDelivery(s: DemoState, id: string): DemoState {
  const d = s.deliveries.find((d) => d.id === id);
  const o = s.orders.find((o) => o.id === d?.orderId);
  if (
    !canOperate(s) ||
    !d ||
    !o ||
    o.status === "Cancelled" ||
    d.status === "Delivery completed" ||
    (s.role !== "Admin" && (s.role !== "Delivery" || d.personnelId !== activeUserId(s)))
  )
    return s;
  const status = nextDelivery(d.status);
  const orderStatus =
    status === "Delivery completed"
      ? "Completed"
      : ["In transit", "Delivered"].includes(status)
        ? "Out for delivery"
        : o.status;
  const next = {
    ...s,
    deliveries: s.deliveries.map((x) => (x.id === id ? { ...x, status } : x)),
    orders: s.orders.map((x) => (x.id === o.id ? { ...x, status: orderStatus } : x)),
    requests: s.requests.map((r) =>
      r.orderId === o.id && status === "Delivery completed" ? { ...r, status: "Completed" } : r,
    ),
  };
  return notify(
    next,
    `delivery:${id}:${status}`,
    `Delivery ${o.id}: ${status}.`,
    [o.customerId!, d.personnelId, dealerUser(s, o.dealerId!), "admin-1"],
    "/orders",
  );
}

// Centralized reconciliation also covers the original screens' simple state edits.
export function reconcile(previous: DemoState, incoming: DemoState): DemoState {
  if (
    !canOperate(previous) &&
    previous.role === incoming.role &&
    previous.activeDealerId === incoming.activeDealerId
  )
    return previous;
  const oldId = activeUserId(previous),
    newId = activeUserId(incoming);
  const shoppingByUser = {
    ...previous.shoppingByUser,
    [oldId]: { cart: previous.cart, saved: previous.saved ?? [], vehicle: previous.vehicle },
  };
  const profilesByUser = { ...previous.profilesByUser, [oldId]: previous.profile };
  if (oldId !== newId) {
    const shopping = shoppingByUser[newId];
    const user = incoming.users.find((u) => u.id === newId);
    const account = incoming.accounts.find((a) => a.id === newId);
    const profile = profilesByUser[newId] ?? {
      name: account?.name ?? user?.name ?? "Demo user",
      phone: account?.phone ?? "+220 000 0000 (sample)",
      email: "",
    };
    return migrateState({
      ...incoming,
      shoppingByUser,
      profilesByUser,
      profile,
      cart: shopping?.cart ?? {},
      saved: shopping?.saved ?? [],
      vehicle: shopping?.vehicle ?? null,
    });
  }
  const owner = oldId;
  const admin = previous.role === "Admin";
  // Preserve private records even when a screen submits a whole state snapshot.
  incoming = {
    ...incoming,
    vehicles: [
      ...incoming.vehicles.filter((v) => v.ownerId === owner),
      ...previous.vehicles.filter((v) => v.ownerId !== owner),
    ],
    users: admin
      ? incoming.users
      : previous.users.map((u) => (u.id === owner ? { ...u, name: incoming.profile.name } : u)),
    applications: admin ? incoming.applications : previous.applications,
    platform: admin ? incoming.platform : previous.platform,
    dealers: incoming.dealers.map((d) => {
      const old = previous.dealers.find((x) => x.id === d.id);
      if (admin || !old) return d;
      return previous.role === "Dealer" && d.id === previous.activeDealerId
        ? {
            ...old,
            name: d.name,
            location: d.location,
            contact: d.contact,
            description: d.description,
          }
        : old;
    }),
    deliveries: incoming.deliveries.map((d) => {
      const old = previous.deliveries.find((x) => x.id === d.id);
      return admin ||
        !old ||
        (previous.role === "Delivery" &&
          old.personnelId === owner &&
          d.status === nextDelivery(old.status))
        ? d
        : old;
    }),
    bookings: incoming.bookings.map((b) => {
      const old = previous.bookings.find((x) => x.id === b.id);
      if (admin || !old) return b;
      if (
        old.customerId === owner &&
        b.status === "Cancelled" &&
        ["Submitted", "Awaiting mechanic", "Accepted", "Mechanic assigned"].includes(old.status)
      )
        return b;
      if (
        previous.role === "Mechanic" &&
        (old.mechanicId === owner ||
          (!old.mechanicId && old.customerId !== owner && old.status === "Awaiting mechanic"))
      )
        return b;
      return old;
    }),
    notifications: incoming.notifications.map((n) =>
      admin || n.userId === owner || !previous.notifications.some((x) => x.id === n.id)
        ? n
        : previous.notifications.find((x) => x.id === n.id)!,
    ),
    requests: incoming.requests.map((r) => {
      const old = previous.requests.find((x) => x.id === r.id);
      if (!old || admin || old.ownerId === owner) return r;
      return previous.role === "Dealer"
        ? {
            ...old,
            offers: [
              ...old.offers.filter((o) => o.dealerId !== previous.activeDealerId),
              ...r.offers.filter((o) => o.dealerId === previous.activeDealerId),
            ],
            status: r.offers.length > old.offers.length ? "Offers received" : old.status,
          }
        : old;
    }),
    orders: incoming.orders.map((o) => {
      const old = previous.orders.find((x) => x.id === o.id);
      if (!old || admin) return o;
      if (o.status === old.status) return old;
      if (old.customerId === owner && old.status === "Pending" && o.status === "Cancelled")
        return { ...old, status: "Cancelled" };
      if (
        old.dealerId === (previous.role === "Dealer" ? previous.activeDealerId : owner) &&
        allowedOrderStatuses(old).includes(o.status)
      )
        return { ...old, status: o.status };
      if (
        previous.role === "Delivery" &&
        incoming.deliveries.some(
          (d) =>
            d.orderId === o.id &&
            d.personnelId === owner &&
            d.status !== previous.deliveries.find((x) => x.id === d.id)?.status,
        )
      )
        return o;
      return old;
    }),
  };
  let next = migrateState(incoming);
  if (
    next.profile.name !== previous.profile.name ||
    next.profile.phone !== previous.profile.phone
  ) {
    next.accounts = next.accounts.map((a) =>
      a.id === owner ? { ...a, name: next.profile.name, phone: next.profile.phone } : a,
    );
    next.products = next.products.map((p) =>
      p.sellerId === owner ? { ...p, seller: next.profile.name } : p,
    );
  }
  for (const r of next.requests)
    if (!previous.requests.some((x) => x.id === r.id)) {
      r.ownerId = activeUserId(previous);
      r.status = r.status === "Draft" ? "Draft" : "Awaiting offers";
      next = notify(
        next,
        `request:${r.id}`,
        `New part request ${r.id}: ${r.part}.`,
        r.status === "Draft"
          ? [r.ownerId!]
          : next.users.filter((u) => u.role === "Dealer").map((u) => u.id!),
        `/request/${r.id}`,
      );
    }
  for (const old of previous.products) {
    if (!next.products.some((p) => p.id === old.id) && !admin && old.sellerId !== owner)
      next.products.push(old);
  }
  for (const p of next.products) {
    const old = previous.products.find((x) => x.id === p.id);
    if (
      old &&
      !admin &&
      old.sellerId !== owner &&
      !(previous.role === "Dealer" && old.dealerId === previous.activeDealerId)
    ) {
      // Customers may report public products; checkout may decrement stock.
      const stock = Math.max(0, old.stock - (previous.cart[p.id] ?? 0));
      const ordered = next.orders.some(
        (o) =>
          !previous.orders.some((x) => x.id === o.id) &&
          o.customerId === owner &&
          o.items.some((i) => i.product.id === p.id),
      );
      Object.assign(p, old, {
        reported: p.reported ?? old.reported,
        stock: ordered ? stock : old.stock,
      });
    }
    if (
      previous.role === "Dealer" &&
      (old ? old.dealerId !== previous.activeDealerId : p.dealerId !== previous.activeDealerId)
    ) {
      next = {
        ...next,
        products: next.products.filter((x) => x.id !== p.id).concat(old ? [old] : []),
      };
      continue;
    }
    if (previous.role === "Dealer" && p.moderation !== old?.moderation) {
      p.moderation = old?.moderation ?? "Pending";
      p.published = false;
    }
    if (p.moderation !== "Approved") p.published = false;
    if (!old || old.moderation !== p.moderation || old.published !== p.published)
      next = notify(
        next,
        `listing:${p.id}:${p.moderation}:${p.published}`,
        `${p.name}: ${p.moderation}, ${p.published ? "published" : "unpublished"}.`,
        [p.sellerId ?? dealerUser(next, p.dealerId!), "admin-1"],
        "/workspace/dealer/inventory",
      );
  }
  for (const a of next.applications) {
    const old = previous.applications.find((x) => x.id === a.id);
    if (old && old.status !== a.status) {
      const id = next.accounts.find((account) => account.id === a.id)?.dealerId ?? `dealer-${a.id}`;
      const existing = next.dealers.find((d) => d.id === id);
      if (existing)
        next = {
          ...next,
          dealers: next.dealers.map((d) =>
            d.id === id ? { ...d, status: a.status, verified: a.status === "Approved" } : d,
          ),
        };
      if (a.status === "Approved" && !existing) {
        next = {
          ...next,
          dealers: [
            ...next.dealers,
            {
              id,
              name: a.name,
              location: a.location,
              initials: a.name
                .split(" ")
                .map((x) => x[0])
                .join("")
                .slice(0, 2),
              verified: true,
              rating: "New",
              listings: 0,
              contact: "+220 000 0000 (sample)",
              description: "Newly approved demonstration store.",
              status: "Approved",
            },
          ],
          users: [
            ...next.users,
            { id: `user-${id}`, dealerId: id, name: a.name, role: "Dealer", status: "Active" },
          ],
        };
      }
      next = notify(
        next,
        `verification:${a.id}:${a.status}`,
        `${a.name} application ${a.status.toLowerCase()}.`,
        ["admin-1", next.users.find((u) => u.dealerId === id)?.id ?? `user-${id}`],
        "/workspace/admin/dealers",
      );
    }
  }
  for (const u of next.users)
    if (previous.users.find((x) => x.id === u.id)?.status !== u.status)
      next = notify(
        next,
        `user:${u.id}:${u.status}`,
        `${u.name} account ${u.status.toLowerCase()}.`,
        [u.id!, "admin-1"],
        "/account",
      );
  for (const o of next.orders) {
    const old = previous.orders.find((x) => x.id === o.id);
    if (old && old.status !== o.status) {
      if (o.status === "Cancelled") {
        next = {
          ...next,
          products: next.products.map((p) => ({
            ...p,
            stock: p.stock + (o.items.find((i) => i.product.id === p.id)?.qty ?? 0),
          })),
          requests: next.requests.map((r) =>
            r.orderId === o.id ? { ...r, status: "Cancelled" } : r,
          ),
        };
      }
      next = notify(
        next,
        `order-status:${o.id}:${o.status}`,
        `Order ${o.id} is now ${o.status.toLowerCase()}.`,
        [o.customerId!, dealerUser(next, o.dealerId!), "admin-1"],
        "/orders",
      );
    }
  }
  next.shoppingByUser = {
    ...shoppingByUser,
    [owner]: { cart: next.cart, saved: next.saved ?? [], vehicle: next.vehicle },
  };
  next.profilesByUser = { ...profilesByUser, [owner]: next.profile };
  next.notifications = next.notifications.filter(
    (n) => !n.id.startsWith("N-") || previous.notifications.some((x) => x.id === n.id),
  );
  return next;
}

export function cancelOrder(s: DemoState, id: string): DemoState {
  const o = s.orders.find((x) => x.id === id);
  if (!o || !canOperate(s) || o.customerId !== activeUserId(s) || o.status !== "Pending") return s;
  return { ...s, orders: s.orders.map((x) => (x.id === id ? { ...x, status: "Cancelled" } : x)) };
}
export function changeRequestStatus(
  s: DemoState,
  id: string,
  status: "Draft" | "Submitted" | "Cancelled",
): DemoState {
  const r = s.requests.find((r) => r.id === id);
  if (
    !canOperate(s) ||
    !r ||
    r.ownerId !== activeUserId(s) ||
    r.selectedOfferId ||
    ["Completed", "Cancelled", "Order created"].includes(r.status) ||
    (status === "Submitted" && r.status !== "Draft")
  )
    return s;
  const next = {
    ...s,
    requests: s.requests.map((x) =>
      x.id === id ? { ...x, status: status === "Submitted" ? "Awaiting offers" : status } : x,
    ),
  };
  return notify(
    next,
    `request-status:${id}:${status}`,
    `Request ${id} ${status.toLowerCase()}.`,
    [r.ownerId!, ...s.users.filter((u) => u.role === "Dealer").map((u) => u.id!)],
    `/request/${id}`,
  );
}
