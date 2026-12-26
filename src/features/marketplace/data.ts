import turbo from "@/assets/depaneh-turbo.webp.asset.json";
import brakes from "@/assets/depaneh-brakes.webp.asset.json";
import alternator from "@/assets/depaneh-alternator.webp.asset.json";
import suspension from "@/assets/depaneh-suspension.webp.asset.json";
import filter from "@/assets/depaneh-filter.webp.asset.json";
import radiator from "@/assets/depaneh-radiator.webp.asset.json";
export const categories = [
  "Engine Parts",
  "Braking System",
  "Suspension",
  "Electrical",
  "Transmission",
  "Cooling System",
  "Filters",
  "Body Parts",
  "Steering",
  "Lighting",
  "Other Parts",
];
export type Product = {
  id: string;
  name: string;
  part: string;
  oem: string;
  category: string;
  price: number;
  stock: number;
  condition: string;
  make: string;
  model: string;
  from: number;
  to: number;
  engine: string;
  seller: string;
  dealerId?: string;
  sellerId?: string;
  sellerType?: string;
  images?: string[];
  compatibility?: { make: string; model: string; year: number; engine: string }[];
  negotiable?: boolean;
  region?: string;
  area?: string;
  location?: string;
  landmark?: string;
  directions?: string;
  rejectionReason?: string;
  reported?: string;
  image: string;
  published: boolean;
  moderation: string;
  description: string;
};
const rows = [
  [
    "turbo",
    "Greddy Turbo T88",
    "GT-88021",
    "17201-0L040",
    "Engine Parts",
    18500,
    8,
    "Toyota",
    "Hilux",
    2018,
    2022,
    "2.8L Diesel",
    "Njie Auto Parts",
    turbo.url,
  ],
  [
    "brakes",
    "Brembo Brake Disc & Pads",
    "BR-09241",
    "43512-0K060",
    "Braking System",
    4250,
    24,
    "Toyota",
    "Hilux",
    2016,
    2023,
    "2.8L Diesel",
    "Banjul Auto Spares",
    brakes.url,
  ],
  [
    "alternator",
    "Denso Alternator 12V",
    "DN-10421",
    "27060-0L090",
    "Electrical",
    6800,
    6,
    "Toyota",
    "Corolla",
    2014,
    2020,
    "1.8L Petrol",
    "Sowe Motors",
    alternator.url,
  ],
  [
    "suspension",
    "KYB Excel-G Shock Absorbers",
    "KY-34902",
    "48510-09S30",
    "Suspension",
    5500,
    12,
    "Mercedes-Benz",
    "C-Class",
    2015,
    2021,
    "2.0L Petrol",
    "Njie Auto Parts",
    suspension.url,
  ],
  [
    "filter",
    "K&N Performance Air Filter",
    "KN-33214",
    "17801-0L040",
    "Filters",
    1850,
    30,
    "Toyota",
    "Hilux",
    2018,
    2022,
    "2.8L Diesel",
    "Banjul Auto Spares",
    filter.url,
  ],
  [
    "radiator",
    "Denso Engine Radiator",
    "DN-16400",
    "16400-0L350",
    "Cooling System",
    7200,
    5,
    "Nissan",
    "Navara",
    2016,
    2022,
    "2.5L Diesel",
    "Sowe Motors",
    radiator.url,
  ],
] as const;
export const initialProducts: Product[] = rows.map((r) => ({
  id: r[0],
  name: r[1],
  part: r[2],
  oem: r[3],
  category: r[4],
  price: r[5],
  stock: r[6],
  make: r[7],
  model: r[8],
  from: r[9],
  to: r[10],
  engine: r[11],
  seller: r[12],
  image: r[13],
  condition: "New",
  published: true,
  moderation: "Approved",
  description:
    "Precision-engineered for dependable performance. Quality inspected by the seller. Please confirm the part number and vehicle specification before purchasing.",
}));
export const sellers = [
  {
    name: "Njie Auto Parts",
    location: "Serrekunda, The Gambia",
    initials: "NA",
    verified: true,
    rating: "4.9",
    listings: 128,
  },
  {
    name: "Banjul Auto Spares",
    location: "Banjul, The Gambia",
    initials: "BA",
    verified: true,
    rating: "4.8",
    listings: 86,
  },
  {
    name: "Sowe Motors",
    location: "Brikama, The Gambia",
    initials: "SM",
    verified: true,
    rating: "4.9",
    listings: 94,
  },
];
export type Vehicle = {
  vin?: string;
  detailsSource?: string;
  id?: string;
  ownerId?: string;
  make: string;
  model: string;
  year: number;
  engine: string;
};
export type Order = {
  id: string;
  customerId?: string;
  dealerId?: string;
  offerId?: string;
  requestId?: string;
  subtotal?: number;
  deliveryFee?: number;
  date?: string;
  items: { product: Product; qty: number }[];
  total: number;
  status: string;
  fulfilment: string;
  name: string;
  address: string;
  phone: string;
};
export type Offer = {
  id: string;
  dealerId?: string;
  requestId?: string;
  date?: string;
  availability?: string;
  location?: string;
  dealer: string;
  price: number;
  condition: string;
  quantity: number;
  notes: string;
};
export type Request = {
  id: string;
  ownerId?: string;
  selectedOfferId?: string;
  orderId?: string;
  date?: string;
  part: string;
  vehicle: string;
  quantity: number;
  condition: string;
  description: string;
  status: string;
  offers: Offer[];
};
export type Dealer = {
  id: string;
  name: string;
  location: string;
  initials: string;
  verified: boolean;
  rating: string;
  listings: number;
  contact: string;
  description: string;
  status: string;
};
export type DeliveryAssignment = {
  id: string;
  orderId: string;
  personnelId: string;
  status: string;
};
export type ActivityEvent = { id: string; text: string; date: string };
export type PrototypeAccount = {
  id: string;
  name: string;
  phone: string;
  role: "Customer" | "Mechanic" | "Dealer";
  salt: string;
  passwordHash: string;
  dealerId?: string;
};
export type MechanicBooking = {
  id: string;
  customerId: string;
  customerName: string;
  service: string;
  vehicle: Vehicle;
  registration: string;
  description: string;
  image?: string;
  urgency: string;
  instructions: string;
  location: string;
  area: string;
  landmark: string;
  phone: string;
  directions: string;
  timing: string;
  date: string;
  time: string;
  status: string;
  mechanicId?: string;
  declinedBy: string[];
  history: { status: string; date: string }[];
};
export const initialDealers: Dealer[] = [
  ...sellers,
  ...["Briggs Spare Parts", "Azimex Spare Parts", "Ibrahima Spare Parts"].map((name, i) => ({
    name,
    location: ["Brikama", "Serrekunda", "Banjul"][i] + ", The Gambia",
    initials: name
      .split(" ")
      .slice(0, 2)
      .map((w) => w[0])
      .join(""),
    verified: true,
    rating: "",
    listings: 0,
  })),
].map((s, i) => ({
  ...s,
  id: `dealer-${i + 1}`,
  contact: "+220 000 0000 (sample)",
  description: "Quality automotive spare parts and local expertise for every journey.",
  status: "Approved",
}));
export type DemoState = {
  onboardingComplete: boolean;
  accounts: PrototypeAccount[];
  accountIds: Record<string, string>;
  bookings: MechanicBooking[];
  mechanicAvailability: Record<string, boolean>;
  products: Product[];
  cart: Record<string, number>;
  saved?: string[];
  shoppingByUser?: Record<
    string,
    { cart: Record<string, number>; saved: string[]; vehicle: Vehicle | null }
  >;
  profilesByUser?: Record<string, { name: string; phone: string; email: string }>;
  vehicle: Vehicle | null;
  vehicles: Vehicle[];
  orders: Order[];
  requests: Request[];
  deliveryStatus: string;
  dealers: Dealer[];
  activeDealerId: string;
  deliveries: DeliveryAssignment[];
  activity: ActivityEvent[];
  platform: { marketplace: string; support: string; announcement: string };
  users: { id?: string; dealerId?: string; name: string; role: string; status: string }[];
  applications: { id?: string; name: string; location: string; status: string }[];
  notifications: { id: string; userId?: string; target?: string; text: string; read: boolean }[];
  profile: { name: string; email: string; phone: string };
  role: string;
};
export const deliverySteps = [
  "Assigned",
  "Accepted",
  "Heading to seller",
  "Item collected",
  "In transit",
  "Delivered",
  "Delivery completed",
];
export const initialState: DemoState = {
  onboardingComplete: false,
  accounts: [],
  accountIds: {},
  bookings: [],
  mechanicAvailability: { "mechanic-1": true, "mechanic-2": true },
  dealers: initialDealers,
  activeDealerId: "dealer-1",
  deliveries: [
    { id: "DL-2048", orderId: "DP-2048", personnelId: "delivery-1", status: "Assigned" },
  ],
  activity: [],
  platform: { marketplace: "DEPANEH", support: "help@example.com", announcement: "" },
  products: [
    ...initialProducts,
    {
      ...initialProducts[0]!,
      id: "individual-alternator",
      name: "Toyota Corolla Alternator",
      part: "27060-0D110",
      category: "Electrical",
      price: 3200,
      stock: 1,
      condition: "Used",
      make: "Toyota",
      model: "Corolla",
      from: 2010,
      to: 2016,
      engine: "1.8L Petrol",
      seller: "Musa Ceesay",
      sellerId: "mechanic-2",
      dealerId: "mechanic-2",
      sellerType: "Individual Mechanic",
      region: "West Coast",
      area: "Brikama",
      location: "Brikama, West Coast",
      landmark: "Near the central market",
      description:
        "Working alternator removed from a Toyota Corolla. Tested and ready for installation. Sample listing.",
      image: alternator.url,
      images: [alternator.url],
      moderation: "Approved",
      published: true,
      negotiable: true,
    },
    {
      ...initialProducts[0]!,
      id: "pending-filter",
      name: "Toyota Oil Filter",
      part: "OF-90915",
      price: 650,
      published: false,
      moderation: "Pending",
    },
    {
      ...initialProducts[2]!,
      id: "rejected-alternator",
      name: "Used Alternator — under review",
      published: false,
      moderation: "Rejected",
    },
  ],
  cart: {},
  vehicle: null,
  vehicles: [],
  orders: [
    {
      id: "DP-2048",
      items: [{ product: initialProducts[1]!, qty: 1 }],
      total: 4500,
      status: "Confirmed",
      fulfilment: "Delivery",
      name: "Lamin Jallow",
      address: "Kairaba Avenue, Serrekunda",
      phone: "+220 000 0000 (sample)",
    },
  ],
  requests: [
    {
      id: "RQ-1042",
      part: "Front brake pads",
      vehicle: "Toyota Hilux 2020 · 2.8L Diesel",
      quantity: 2,
      condition: "New",
      description: "Front axle pads for a customer repair. Prefer OEM quality.",
      status: "Offers received",
      offers: [
        {
          id: "OF-1",
          dealer: "Njie Auto Parts",
          price: 4200,
          condition: "New",
          quantity: 4,
          notes: "In stock. Collection in Serrekunda today.",
        },
        {
          id: "OF-2",
          dealer: "Banjul Auto Spares",
          price: 3950,
          condition: "New",
          quantity: 6,
          notes: "OEM-equivalent. Delivery available.",
        },
      ],
    },
  ],
  deliveryStatus: "Assigned",
  users: [
    { id: "customer-1", name: "Lamin Jallow", role: "Customer", status: "Active" },
    { id: "mechanic-1", name: "Omar Ceesay", role: "Mechanic", status: "Active" },
    {
      id: "user-dealer-1",
      dealerId: "dealer-1",
      name: "Fatou Sowe",
      role: "Dealer",
      status: "Active",
    },
    {
      id: "user-dealer-2",
      dealerId: "dealer-2",
      name: "Musa Njie",
      role: "Dealer",
      status: "Active",
    },
    {
      id: "user-dealer-3",
      dealerId: "dealer-3",
      name: "Awa Sowe",
      role: "Dealer",
      status: "Active",
    },
    { id: "delivery-1", name: "Abdou Touray", role: "Delivery", status: "Active" },
    { id: "admin-1", name: "DEPANEH Administrator", role: "Admin", status: "Active" },
    { id: "customer-2", name: "Isatou Bah", role: "Customer", status: "Active" },
    { id: "mechanic-2", name: "Ebrima Jatta", role: "Mechanic", status: "Active" },
    { id: "delivery-2", name: "Alieu Sarr", role: "Delivery", status: "Active" },
  ],
  applications: [
    { name: "Touray Auto Centre", location: "Bakau", status: "Pending" },
    { name: "Jatta Motor Spares", location: "Brikama", status: "Pending" },
  ],
  notifications: [
    {
      id: "N1",
      text: "Welcome to DEPANEH. Find the right part for your next journey.",
      read: false,
    },
    { id: "N2", text: "Your order DP-2048 has been confirmed.", read: false },
  ],
  profile: { name: "Lamin Jallow", email: "lamin@example.com", phone: "+220 000 0000" },
  role: "Customer",
};
export function money(n: number) {
  return `GMD ${n.toLocaleString("en-US")}`;
}
export function compatible(p: Product, v: Vehicle) {
  return (
    p.compatibility?.some(
      (c) =>
        c.make.toLowerCase() === v.make.toLowerCase() &&
        c.model.toLowerCase() === v.model.toLowerCase() &&
        c.year === v.year &&
        (!c.engine || c.engine === v.engine),
    ) ||
    (p.make === v.make &&
      p.model === v.model &&
      v.year >= p.from &&
      v.year <= p.to &&
      p.engine === v.engine)
  );
}
export function cartTotal(products: Product[], cart: Record<string, number>) {
  return products.reduce((sum, p) => sum + p.price * (cart[p.id] ?? 0), 0);
}
export function nextDelivery(status: string) {
  const i = deliverySteps.indexOf(status);
  return deliverySteps[Math.min(i + 1, deliverySteps.length - 1)] ?? deliverySteps[0]!;
}
