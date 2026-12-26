import { AccountExtras } from "./welcome-auth";
import { switchDemoRole, normalizePhone } from "./enhancements";
import { useState, type FormEvent } from "react";
import { Link, useNavigate, useParams, useSearch } from "@tanstack/react-router";
import {
  ArrowRight,
  Search,
  Car,
  MapPin,
  ChevronDown,
  ShieldCheck,
  Truck,
  ShoppingBag,
  Trash2,
  CheckCircle2,
  Phone,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  ShoppingCart,
  Check,
  Package,
  Bell,
  Plus,
  Wrench,
  Clock,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import mechanicAsset from "@/assets/depaneh-mechanic.webp.asset.json";
import {
  filterParts,
  chassisError,
  normalizeChassis,
  demoVehicles,
  vehicleModels,
} from "./vehicle-search";
import { regions } from "./listing-ui";
import engineAsset from "@/assets/depaneh-engine.webp.asset.json";
import { useDemo } from "./store";
import { MarketplaceImage, isIllustrativeImage } from "./media";
import {
  checkout,
  selectOffer,
  publicProduct,
  canOperate,
  visibleOrders,
  activeUserId,
  changeRequestStatus,
  cancelOrder,
  updateOrder,
  allowedOrderStatuses,
} from "./operations";
import { categories, money, compatible, cartTotal, type Product, type Request } from "./data";
import {
  ProductCard,
  SaveButton,
  Rating,
  Section,
  Heading,
  VehicleDialog,
  Quantity,
  Pick,
  categoryIcons,
  Confirm,
} from "./ui";
function SearchBar() {
  const currentSearch = useSearch({ strict: false }) as { q?: string };
  const [q, setQ] = useState(currentSearch.q ?? "");
  const [focused, setFocused] = useState(false);
  const nav = useNavigate();
  const { state } = useDemo();
  return (
    <form
      className="searchbox relative"
      onSubmit={(e) => {
        e.preventDefault();
        nav({ to: "/search", search: (prev) => ({ ...prev, q }) });
        setFocused(false);
      }}
    >
      <Search size={18} className="muted" />
      <input
        aria-label="Search spare parts"
        enterKeyHint="search"
        placeholder="Part name or part number"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setTimeout(() => setFocused(false), 150)}
      />
      <button className="btn" type="submit">
        Search
      </button>
      {focused && q && (
        <div className="absolute top-full left-0 right-0 z-20 panel mt-2">
          {state.products
            .filter((p) => publicProduct(state, p))
            .filter((p) =>
              `${p.name} ${p.part} ${p.oem} ${p.make} ${p.model}`
                .toLowerCase()
                .includes(q.toLowerCase()),
            )
            .slice(0, 4)
            .map((p) => (
              <Link key={p.id} to="/product/$id" params={{ id: p.id }} className="row py-3">
                <span>{p.name}</span>
                <span className="price">{money(p.price)}</span>
              </Link>
            ))}
        </div>
      )}
    </form>
  );
}
const shortNames: Record<string, string> = {
  "Engine Parts": "Engine",
  "Braking System": "Brakes",
  "Cooling System": "Cooling",
  "Body Parts": "Body",
};
function Chips({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  return (
    <div className="chips" role="group" aria-label="Categories">
      {["All", ...categories].map((c) => (
        <button
          key={c}
          className={`chip ${value === c ? "on" : ""}`}
          aria-pressed={value === c}
          onClick={() => onChange(c)}
        >
          {shortNames[c] ?? c}
        </button>
      ))}
    </div>
  );
}
function FeaturedCard() {
  const { state } = useDemo();
  const [index, setIndex] = useState(0);
  const image = (category: string) =>
    state.products.find((p) => p.category === category && publicProduct(state, p))?.image ?? "";
  const slides = [
    {
      category: "Engine Parts",
      title: "Engine",
      text: "Turbos and engine parts from local dealers.",
      image: engineAsset.url,
    },
    {
      category: "Braking System",
      title: "Brakes",
      text: "Discs and pads to stop with confidence.",
      image: image("Braking System"),
    },
    {
      category: "Suspension",
      title: "Suspension",
      text: "Shock absorbers for rough roads.",
      image: image("Suspension"),
    },
  ];
  const slide = slides[index]!;
  const step = (n: number) => setIndex((i) => (i + n + slides.length) % slides.length);
  return (
    <div className="feature">
      <div className="feature-text">
        <h2>{slide.title}</h2>
        <p>{slide.text}</p>
        <Link className="btn" to="/search" search={{ category: slide.category }}>
          Shop {slide.title.toLowerCase()}
        </Link>
        <div className="feature-arrows">
          <button aria-label="Previous category" onClick={() => step(-1)}>
            <ChevronLeft size={18} />
          </button>
          <button aria-label="Next category" onClick={() => step(1)}>
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
      <MarketplaceImage src={slide.image} alt="" />
    </div>
  );
}
export function HomePage() {
  const { state } = useDemo();
  const [vehicle, setVehicle] = useState(false);
  const [category, setCategory] = useState("All");
  const products = state.products.filter(
    (p) =>
      publicProduct(state, p) &&
      p.stock > 0 &&
      (!state.vehicle || compatible(p, state.vehicle)) &&
      (category === "All" || p.category === category),
  );
  return (
    <>
      <section className="hero">
        <div className="hero-find">
          <span className="eyebrow hero-eyebrow">THE GAMBIA’S AUTOMOTIVE MARKETPLACE</span>
          <h1>Find parts that fit your vehicle</h1>
          <div className="find-row">
            <SearchBar />
            <button
              className="filter-btn"
              aria-label="Choose your vehicle"
              onClick={() => setVehicle(true)}
            >
              <Car size={22} />
            </button>
          </div>
          <p className="hero-description">
            Quality spare parts. Trusted local sellers. A better journey.
          </p>
          <button className="vehicle-line" onClick={() => setVehicle(true)}>
            {state.vehicle
              ? `Showing parts for ${state.vehicle.make} ${state.vehicle.model} ${state.vehicle.year}`
              : "Choose your vehicle to see parts that fit"}
            <ChevronDown size={14} />
          </button>
        </div>
        <FeaturedCard />
      </section>
      <div className="sheet">
        <section className="section dealer-showcase">
          <div className="section-head">
            <h2>Verified Spare-Parts Dealers</h2>
            <Link to="/sellers" className="text-link">
              View All Dealers
            </Link>
          </div>
          <p className="section-description">
            Find trusted spare-parts dealers working with DEPANEH across The Gambia.
          </p>
          <p className="demo-caption">
            Demonstration profiles only — verification, contacts and ratings are sample information.
          </p>
          <SellerCards />
        </section>
        <section className="service-promo">
          <MarketplaceImage
            src={mechanicAsset.url}
            alt="Mechanic assistance illustration"
            loading="lazy"
            className="mechanic-visual"
          />
          <div>
            <span className="eyebrow">LOCAL EXPERTISE, WHEN YOU NEED IT</span>
            <h2>Need a Mechanic?</h2>
            <p>Find mechanical assistance when your vehicle needs attention.</p>
            <p>Book help for maintenance, repairs or an unexpected breakdown.</p>
          </div>
          <Link className="btn" to="/book-mechanic">
            Book a Mechanic <ArrowRight size={17} />
          </Link>
        </section>
        <h2>Popular categories</h2>
        <Chips value={category} onChange={setCategory} />
        <div className="section-head">
          <h2>Popular Spare Parts</h2>
          <Link to="/search" search={category === "All" ? {} : { category }} className="text-link">
            View All Parts
          </Link>
        </div>
        {products.length ? (
          <div className="product-grid">
            {products.slice(0, 10).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        ) : (
          <div className="empty">
            <h2>No parts here yet</h2>
            <p>Ask dealers to find it for you.</p>
            <Link className="btn mt-4" to="/requests">
              Request a part
            </Link>
          </div>
        )}
        <div className="promo">
          <div>
            <h2>Can’t find your part?</h2>
            <p>Send one request and compare dealer offers.</p>
          </div>
          <Link className="btn" to="/requests">
            Request a part
          </Link>
        </div>
      </div>
      <VehicleDialog open={vehicle} onClose={() => setVehicle(false)} />
    </>
  );
}
function CategoryGrid() {
  const { state } = useDemo();
  return (
    <div className="category-grid">
      {categories.map((c, i) => {
        const Icon = categoryIcons[i] ?? Wrench;
        const n = state.products.filter((p) => p.category === c && publicProduct(state, p)).length;
        return (
          <Link key={c} to="/search" search={{ category: c }} className="category-tile">
            <Icon />
            <div>
              <h3>{c}</h3>
              <span>{n === 1 ? "1 part" : `${n} parts`}</span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
export function CategoriesPage() {
  return (
    <>
      <Heading title="Categories" description="Browse parts by vehicle system." />
      <CategoryGrid />
      <Section title="Popular spare parts" to="/search">
        <Featured />
      </Section>
    </>
  );
}
function Featured() {
  const { state } = useDemo();
  return (
    <div className="product-grid">
      {state.products
        .filter((p) => publicProduct(state, p))
        .slice(0, 4)
        .map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
    </div>
  );
}
export function SearchPage() {
  const { state, setState } = useDemo();
  const search = useSearch({ from: "/search" });
  const nav = useNavigate({ from: "/search" });
  const [v, setV] = useState(false);
  const items = filterParts(state, search);
  const savedView = search.saved === "yes";
  const vin = normalizeChassis(search.vin ?? "");
  const error = chassisError(vin);
  const known = !error ? demoVehicles[vin] : undefined;
  const update = (key: string, value: string) =>
    nav({ to: ".", search: (prev) => ({ ...prev, [key]: value }) });
  return (
    <>
      <Heading
        title={
          savedView
            ? "Saved parts"
            : search.category && search.category !== "All"
              ? search.category
              : "Spare parts"
        }
        description={`${items.length} ${items.length === 1 ? "part" : "parts"}${savedView ? " saved" : " listed"}`}
      />
      <div className="find-row">
        <SearchBar />
        <button className="filter-btn" aria-label="Choose your vehicle" onClick={() => setV(true)}>
          <Car size={22} />
        </button>
      </div>
      <Chips
        value={search.category ?? "All"}
        onChange={(category) => nav({ to: ".", search: (prev) => ({ ...prev, category }) })}
      />
      <div className="filter-row">
        <div>
          <Pick
            label="Sort products"
            value={search.sort ?? "Recommended"}
            options={["Recommended", "Price: low to high", "Price: high to low"]}
            onChange={(sort) => nav({ to: ".", search: (prev) => ({ ...prev, sort }) })}
          />
        </div>
        <button
          className={`btn ${search.fits === "yes" ? "" : "secondary"}`}
          disabled={!state.vehicle}
          onClick={() =>
            nav({
              to: ".",
              search: (prev) => ({ ...prev, fits: prev.fits === "yes" ? "no" : "yes" }),
            })
          }
        >
          {search.fits === "yes" ? <Check size={15} /> : <SlidersHorizontal size={15} />} Fits my
          vehicle
        </button>
        {search.q && (
          <button
            className="btn ghost"
            onClick={() => nav({ to: ".", search: (prev) => ({ ...prev, q: "" }) })}
          >
            Clear “{search.q}”
          </button>
        )}
      </div>
      <section className="vehicle-filter-panel" aria-label="Vehicle compatibility filters">
        <div className="section-head">
          <h2>Find the right fit</h2>
          <span className="badge">Vehicle search</span>
        </div>
        <label className="field vin-field">
          Vehicle VIN / Chassis Number
          <input
            placeholder="Enter your vehicle VIN or chassis number."
            value={search.vin ?? ""}
            aria-invalid={!!error}
            aria-describedby="vin-help"
            onChange={(e) => update("vin", normalizeChassis(e.target.value))}
          />
        </label>
        <p
          id="vin-help"
          role={error ? "alert" : "status"}
          className={error ? "vin-error" : "vin-help"}
        >
          {error ||
            (known
              ? `Local demonstration match: ${known.make} ${known.model} · ${known.year} · ${known.engine}. Not externally decoded.`
              : vin
                ? "No local match. Complete the vehicle details below manually; this app does not decode unknown VINs."
                : "Optional. Short chassis/frame numbers are welcome. Try fictional demo VIN JT123456789012345.")}
        </p>
        <div className="vehicle-filter-grid">
          <label className="field">
            Vehicle make
            <input
              list="vehicle-makes"
              placeholder="Search vehicle make"
              value={search.make ?? ""}
              onChange={(e) => update("make", e.target.value)}
            />
          </label>
          <datalist id="vehicle-makes">
            {Array.from(
              new Set([...Object.keys(vehicleModels), ...state.products.map((p) => p.make)]),
            )
              .filter(Boolean)
              .map((make) => (
                <option key={make} value={make} />
              ))}
          </datalist>
          <label className="field">
            Vehicle year
            <Pick
              label="Vehicle year"
              value={search.year || "Any year"}
              options={["Any year", ...Array.from({ length: 77 }, (_, i) => String(2027 - i))]}
              onChange={(year) => update("year", year === "Any year" ? "" : year)}
            />
          </label>
          <label className="field">
            Vehicle model (optional)
            <input
              placeholder="e.g. Hilux"
              value={search.model ?? ""}
              onChange={(e) => update("model", e.target.value)}
            />
          </label>
          <label className="field">
            Engine (optional)
            <input
              placeholder="e.g. 2.8L Diesel"
              value={search.engine ?? ""}
              onChange={(e) => update("engine", e.target.value)}
            />
          </label>
        </div>
        {(search.make || search.year || search.model || search.engine) && (
          <p className="vin-help">
            Vehicle details entered manually. Confirm the part number and compatibility with the
            seller.
          </p>
        )}
        <button
          className="btn secondary"
          disabled={!!error || !(known || (search.make && search.year))}
          onClick={() => {
            const profile = {
              ...(known ?? {
                make: search.make ?? "",
                model: search.model ?? "",
                year: Number(search.year),
                engine: search.engine ?? "",
              }),
              vin,
              detailsSource: known ? "Local demo match" : "Manually entered",
            };
            setState((s) => ({ ...s, vehicle: profile }));
            toast.success("Vehicle search profile saved in this browser");
          }}
        >
          Save vehicle search
        </button>
      </section>
      <div className="marketplace-filters">
        <Pick
          label="Seller type"
          value={search.sellerType ?? "All sellers"}
          options={[
            "All sellers",
            "Verified Dealer",
            "Individual Mechanic",
            "Individual Vehicle Owner",
          ]}
          onChange={(value) =>
            nav({
              to: ".",
              search: (prev) => ({ ...prev, sellerType: value === "All sellers" ? "" : value }),
            })
          }
        />
        <Pick
          label="Part condition"
          value={search.condition ?? "Any condition"}
          options={["Any condition", "New", "Used", "Refurbished"]}
          onChange={(value) =>
            nav({
              to: ".",
              search: (prev) => ({ ...prev, condition: value === "Any condition" ? "" : value }),
            })
          }
        />
        <input
          aria-label="Filter by location"
          placeholder="Location in The Gambia"
          list="gambia-locations"
          value={search.location ?? ""}
          onChange={(e) =>
            nav({ to: ".", search: (prev) => ({ ...prev, location: e.target.value }) })
          }
        />
        <datalist id="gambia-locations">
          {[...regions, "Serrekunda", "Brikama", "Bakau"].map((location) => (
            <option key={location} value={location} />
          ))}
        </datalist>
        <label className="check-field">
          <input
            type="checkbox"
            checked={search.available === "yes"}
            onChange={(e) =>
              nav({
                to: ".",
                search: (prev) => ({ ...prev, available: e.target.checked ? "yes" : "" }),
              })
            }
          />
          In stock
        </label>
        <button className="text-link" onClick={() => nav({ to: ".", search: {} })}>
          Reset filters
        </button>
      </div>
      <div className="applied-filters" aria-label="Applied filters">
        {Object.entries(search)
          .filter(
            ([key, value]) =>
              value && value !== "All" && value !== "no" && !["sort", "saved"].includes(key),
          )
          .map(([key, value]) => (
            <button
              key={key}
              className="chip on"
              aria-label={`Remove ${key} filter`}
              onClick={() => update(key, "")}
            >
              {key}: {value} ×
            </button>
          ))}
      </div>
      {items.length ? (
        <div className="product-grid">
          {items.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      ) : (
        <div className="empty">
          <Search className="mx-auto" size={35} />
          <h2>{savedView ? "Nothing saved yet" : "No matching parts yet"}</h2>
          <p>
            {savedView
              ? "Tap the heart on a part to keep it here."
              : "Try another part number or request it from our dealers."}
          </p>
          <Link to="/requests" className="btn mt-5">
            Request a part
          </Link>
        </div>
      )}
      <VehicleDialog open={v} onClose={() => setV(false)} />
    </>
  );
}
export function ProductPage() {
  const { id } = useParams({ from: "/product/$id" });
  const { state, setState } = useDemo();
  const nav = useNavigate();
  const [fit, setFit] = useState(false);
  const [directions, setDirections] = useState(false);
  const p = state.products.find(
    (p) =>
      p.id === id &&
      (publicProduct(state, p) ||
        state.role === "Admin" ||
        (state.role === "Dealer" && p.dealerId === state.activeDealerId) ||
        p.sellerId === activeUserId(state)),
  );
  if (!p)
    return (
      <div className="empty">
        <h2>Part unavailable</h2>
        <Link className="btn" to="/search">
          Browse spare parts
        </Link>
      </div>
    );
  const seller = state.dealers.find((s) => s.name === p.seller);
  function add(buy = false) {
    if (!p || !canOperate(state) || !publicProduct(state, p) || p.stock < 1) {
      toast.error("This account or part is unavailable for purchasing");
      return;
    }
    setState((s) => ({
      ...s,
      cart: { ...s.cart, [p.id]: Math.min((s.cart[p.id] ?? 0) + 1, p.stock) },
    }));
    toast.success("Added to cart");
    if (buy) nav({ to: "/cart" });
  }
  return (
    <>
      <div className="detail">
        <div className="detail-media">
          <Link to="/search" className="round-btn light back" aria-label="Back to spare parts">
            <ChevronLeft size={22} />
          </Link>
          <SaveButton product={p} />
          <MarketplaceImage
            className="detail-image"
            width={1024}
            height={1024}
            fetchPriority="high"
            src={p.image}
            alt={p.name}
          />
          {isIllustrativeImage(p.image) && (
            <p className="image-note">AI-generated illustration. Confirm with the seller.</p>
          )}
        </div>
        <div className="detail-body">
          <div className="detail-title">
            <h1>{p.name}</h1>
            <Rating seller={p.seller} />
          </div>
          <span className="detail-price">{money(p.price)}</span>
          <span className={`stock ${p.stock > 0 ? "" : "out"}`}>
            {p.stock > 0 ? `In stock, ${p.stock} available` : "Out of stock"}
          </span>
          {!publicProduct(state, p) && (
            <div className="toast-demo">{p.moderation}. Not publicly available for purchase.</div>
          )}
          {p.images && p.images.length > 1 && (
            <div className="photo-grid">
              {p.images.slice(1).map((src, i) => (
                <MarketplaceImage key={i} src={src} alt={`${p.name} photograph ${i + 2}`} />
              ))}
            </div>
          )}
          <h2>Description</h2>
          <p className="muted">{p.description}</p>
          <h2>Fits these vehicles</h2>
          <div className="action-group">
            {p.make && p.model && p.from && p.to ? (
              <>
                <span className="chip on">
                  {p.make} {p.model} {p.from}–{p.to}
                </span>
                <span className="chip dark">{p.engine}</span>
              </>
            ) : (
              <span className="muted">Not supplied. Confirm with the seller.</span>
            )}
          </div>
          {state.vehicle && (
            <p
              className={`font-semibold ${compatible(p, state.vehicle) ? "text-success" : "text-orange"}`}
            >
              {compatible(p, state.vehicle)
                ? `✓ Fits your ${state.vehicle.make} ${state.vehicle.model} ${state.vehicle.year}`
                : `Does not fit your ${state.vehicle.make} ${state.vehicle.model} ${state.vehicle.year}`}
            </p>
          )}
          <p className="muted text-sm">
            Part number {p.part}. OEM {p.oem}. Condition: {p.condition}.
          </p>
          <div className="panel">
            <Link to="/seller/$name" params={{ name: p.seller }} className="row">
              <h3>{p.seller}</h3>
              {!p.sellerId && <ShieldCheck size={19} className="text-primary" />}
            </Link>
            <p className="muted text-sm mt-1">
              {p.sellerType ?? "Verified Dealer"} · {p.location ?? seller?.location ?? "The Gambia"}
            </p>
            {p.negotiable && <span className="badge mt-3">Price negotiable</span>}
            <div className="action-group mt-3">
              <button
                className="btn secondary"
                onClick={() =>
                  toast.info(
                    "Sample seller contact: +220 000 0000. This demonstration does not place calls.",
                  )
                }
              >
                <Phone size={14} />
                Call seller
              </button>
              <button className="btn secondary" onClick={() => setDirections(true)}>
                <MapPin size={14} />
                Directions
              </button>
            </div>
          </div>
          <button
            className="text-link"
            onClick={() => {
              const reason = window.prompt("Why are you reporting this part?");
              if (reason?.trim()) {
                setState((s) => ({
                  ...s,
                  products: s.products.map((x) =>
                    x.id === p.id ? { ...x, reported: reason.trim() } : x,
                  ),
                }));
                toast.success("Report saved for administrator review");
              }
            }}
          >
            Report this product
          </button>
          <div className="buy-bar">
            <button
              className="cart-round"
              aria-label="Add to cart"
              disabled={!p.stock || !publicProduct(state, p) || !canOperate(state)}
              onClick={() => add()}
            >
              <ShoppingCart size={20} />
            </button>
            <button className="btn soft" onClick={() => setFit(true)}>
              Check vehicle fit
            </button>
            <button
              className="btn dark"
              disabled={!p.stock || !publicProduct(state, p) || !canOperate(state)}
              onClick={() => add(true)}
            >
              Buy now
            </button>
          </div>
        </div>
      </div>
      <VehicleDialog open={fit} onClose={() => setFit(false)} />
      <Section title="You may also need" to="/search">
        <div className="product-grid">
          {state.products
            .filter((x) => x.id !== id && publicProduct(state, x))
            .slice(0, 4)
            .map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
        </div>
      </Section>
      <Dialog open={directions} onOpenChange={setDirections}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Seller pickup location</DialogTitle>
            <DialogDescription>
              Mock location presentation. No live map or navigation service.
            </DialogDescription>
          </DialogHeader>
          <div className="panel text-center py-12">
            <MapPin size={40} className="mx-auto text-primary mb-4" />
            <h3>{p.seller}</h3>
            <p className="muted mt-3">{seller?.location}</p>
            <p className="text-xs mt-3">
              Sample landmark: near the main market. Confirm collection details with your seller.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
export function CartPage() {
  const { state, setState } = useDemo();
  const cart = state.products.filter((p) => (state.cart[p.id] ?? 0) > 0);
  const total = cartTotal(state.products, state.cart);
  const unavailable = cart.some(
    (p) => !publicProduct(state, p) || (state.cart[p.id] ?? 0) > p.stock,
  );
  return (
    <>
      <Heading
        title="Your cart"
        description={((n) => `${n} ${n === 1 ? "item" : "items"}`)(
          Object.values(state.cart).reduce((a, b) => a + b, 0),
        )}
      >
        <Link to="/search" className="text-link">
          Continue shopping
        </Link>
      </Heading>
      {cart.length ? (
        <div className="two-col">
          <div className="cart-list">
            {cart.map((p) => (
              <div className="cart-item" key={p.id}>
                <Link className="cart-thumb" to="/product/$id" params={{ id: p.id }}>
                  <MarketplaceImage src={p.image} alt={p.name} />
                </Link>
                <div className="cart-info">
                  <h3>{p.name}</h3>
                  <p>{p.seller}</p>
                  <span className="price">{money(p.price * (state.cart[p.id] ?? 1))}</span>
                  <Quantity
                    value={state.cart[p.id] ?? 1}
                    max={p.stock}
                    onChange={(n) => setState((s) => ({ ...s, cart: { ...s.cart, [p.id]: n } }))}
                  />
                </div>
                <button
                  className="icon-btn"
                  aria-label={`Remove ${p.name}`}
                  onClick={() =>
                    setState((s) => {
                      const cart = { ...s.cart };
                      delete cart[p.id];
                      return { ...s, cart };
                    })
                  }
                >
                  <Trash2 size={18} />
                </button>
              </div>
            ))}
          </div>
          <div className="panel h-fit stack">
            <h2>Order summary</h2>
            <div className="row">
              <span className="muted">Subtotal</span>
              {money(total)}
            </div>
            <div className="row">
              <span className="muted">Delivery</span>
              <span className="text-xs">Chosen at checkout</span>
            </div>
            <div className="divider" />
            <div className="row">
              <strong>Total before delivery</strong>
              <span className="price">{money(total)}</span>
            </div>
            <Link
              to={unavailable ? "/cart" : "/checkout"}
              className="btn"
              onClick={(e) => {
                if (unavailable || !canOperate(state)) {
                  e.preventDefault();
                  toast.error("Remove unavailable parts or reduce quantities before checkout");
                }
              }}
            >
              Proceed to checkout
            </Link>
            <p className="muted text-xs text-center">
              Simulated checkout. No real payment is taken.
            </p>
          </div>
        </div>
      ) : (
        <div className="empty">
          <ShoppingBag size={42} className="mx-auto" />
          <h2>Your cart is empty</h2>
          <Link to="/search" className="btn mt-5">
            Browse spare parts
          </Link>
        </div>
      )}
    </>
  );
}
export function CheckoutPage() {
  const { state, setState } = useDemo();
  const nav = useNavigate();
  const [method, setMethod] = useState("Pickup");
  const total = cartTotal(state.products, state.cart);
  const fee = method === "Delivery" ? 250 : 0;
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const items = state.products
      .filter((p) => (state.cart[p.id] ?? 0) > 0)
      .map((product) => ({ product, qty: state.cart[product.id] ?? 1 }));
    if (!items.length) {
      toast.error("Add a part to your cart first");
      return;
    }
    const next = checkout(state, {
      name: String(f.get("name")),
      phone: String(f.get("phone")),
      address: method === "Delivery" ? String(f.get("address")) : "Collect from seller store",
      fulfilment: method,
    });
    if (next === state) {
      toast.error(
        "Checkout unavailable. Check account status, listing approval and stock quantities.",
      );
      return;
    }
    setState(next);
    toast.success("Your simulated order has been placed");
    nav({ to: "/orders" });
  }
  return (
    <>
      <Heading title="Checkout" description="This is a demo checkout. No payment is taken." />
      {!total ? (
        <div className="empty">
          <h2>Your cart is empty</h2>
          <Link to="/search" className="btn mt-5">
            Browse parts
          </Link>
        </div>
      ) : (
        <form className="two-col" onSubmit={submit}>
          <div className="panel stack">
            <h2>Your details</h2>
            <div className="form-grid">
              <label className="field">
                Full name
                <input name="name" required defaultValue={state.profile.name} />
              </label>
              <label className="field">
                Phone number
                <input name="phone" required type="tel" defaultValue={state.profile.phone} />
              </label>
              <label className="field full">
                Email
                <input name="email" type="email" defaultValue={state.profile.email} />
              </label>
            </div>
            <div className="divider" />
            <h2>How would you like your parts?</h2>
            <div className="action-group">
              {["Pickup", "Delivery"].map((m) => (
                <button
                  type="button"
                  key={m}
                  className={`btn ${method === m ? "" : "secondary"}`}
                  onClick={() => setMethod(m)}
                >
                  {m === "Pickup" ? <ShoppingBag size={15} /> : <Truck size={15} />} {m}
                </button>
              ))}
            </div>
            {method === "Delivery" ? (
              <label className="field">
                Delivery address
                <textarea
                  name="address"
                  required
                  placeholder="Street, area and nearby landmark in The Gambia"
                />
              </label>
            ) : (
              <p className="muted text-sm">
                Collect from each seller’s store. Pickup locations are shown with your order.
              </p>
            )}
            <div className="toast-demo">
              Demo payment: cash on {method === "Pickup" ? "collection" : "delivery"}. No payment
              will be processed.
            </div>
          </div>
          <div className="panel stack h-fit">
            <h2>Order summary</h2>
            {state.products
              .filter((p) => state.cart[p.id])
              .map((p) => (
                <div className="row text-xs" key={p.id}>
                  <span>
                    {p.name} × {state.cart[p.id]}
                  </span>
                  <span>{money(p.price * (state.cart[p.id] ?? 1))}</span>
                </div>
              ))}
            <div className="divider" />
            <div className="row">
              <span>Subtotal</span>
              {money(total)}
            </div>
            <div className="row">
              <span>Delivery fee</span>
              {money(fee)}
            </div>
            <div className="row">
              <strong>Total</strong>
              <span className="price">{money(total + fee)}</span>
            </div>
            <button className="btn" type="submit">
              Place simulated order
            </button>
            <p className="muted text-xs">
              All order information stays in this browser demonstration.
            </p>
          </div>
        </form>
      )}
    </>
  );
}
export function OrdersPage() {
  const { state, setState } = useDemo();
  const [selected, setSelected] = useState<string | null>(null);
  const [cancel, setCancel] = useState<string | null>(null);
  const order = visibleOrders(state).find((o) => o.id === selected);
  return (
    <>
      <Heading title="Your orders" description="Track each order from the dealer to you." />
      {visibleOrders(state).map((o) => (
        <div className="panel mb-4" key={o.id}>
          <div className="row">
            <div>
              <h3>{o.id}</h3>
              <p className="muted text-xs mt-2">
                {o.items.map((i) => `${i.product.name} × ${i.qty}`).join(", ")}
              </p>
            </div>
            <span className="badge">{o.status}</span>
          </div>
          <div className="row mt-5">
            <span className="price">{money(o.total)}</span>
            <div className="action-group">
              <button className="btn secondary" onClick={() => setSelected(o.id)}>
                View order
              </button>
              {o.status === "Pending" && o.customerId === activeUserId(state) && (
                <button className="text-link" onClick={() => setCancel(o.id)}>
                  Cancel order
                </button>
              )}
            </div>
          </div>
        </div>
      ))}
      <Dialog open={!!order} onOpenChange={(v) => !v && setSelected(null)}>
        <DialogContent className="dialog-content">
          <DialogHeader>
            <DialogTitle>Order {order?.id}</DialogTitle>
            <DialogDescription>
              Simulated order tracking and fulfilment information.
            </DialogDescription>
          </DialogHeader>
          {order && (
            <div className="stack">
              <span className="badge">{order.status}</span>
              {order.items.map((i) => (
                <div className="row" key={i.product.id}>
                  <span>
                    {i.product.name} × {i.qty}
                  </span>
                  <span>{money(i.product.price * i.qty)}</span>
                </div>
              ))}
              <div className="divider" />
              <h3>{order.fulfilment}</h3>
              <p>
                {order.name} · {order.address}
              </p>
              {order.fulfilment === "Pickup" &&
                order.items.map((i) => (
                  <p className="muted text-xs" key={i.product.id}>
                    {i.product.seller} ·{" "}
                    {state.dealers.find((s) => s.name === i.product.seller)?.location}
                  </p>
                ))}
              <p className="muted text-xs">{order.phone} · sample order contact</p>
              <p className="muted text-xs">
                Placed {order.date?.slice(0, 10)} · Seller:{" "}
                {state.dealers.find((d) => d.id === order.dealerId)?.name ??
                  order.items[0]?.product.seller}
              </p>
              <p className="muted text-xs">
                Subtotal {money(order.subtotal ?? order.total)} · Delivery{" "}
                {money(order.deliveryFee ?? 0)}
              </p>
              <strong>Total {money(order.total)}</strong>
              {state.deliveries
                .filter((d) => d.orderId === order.id)
                .map((d) => (
                  <div className="toast-demo" key={d.id}>
                    Delivery progress: {d.status}
                  </div>
                ))}
              {order.dealerId === activeUserId(state) && (
                <div className="stack">
                  <h3>Seller fulfilment</h3>
                  {allowedOrderStatuses(order)
                    .filter((status) => status !== order.status)
                    .map((status) => (
                      <button
                        key={status}
                        className="btn secondary"
                        onClick={() => setState((s) => updateOrder(s, order.id, status))}
                      >
                        {status}
                      </button>
                    ))}
                </div>
              )}
              <div className="timeline">
                {[
                  "Pending",
                  "Confirmed",
                  "Processing",
                  order.fulfilment === "Pickup" ? "Ready for collection" : "Out for delivery",
                  "Completed",
                ].map((s, i) => (
                  <div
                    className={`timeline-step ${["Pending", "Confirmed", "Processing", "Ready for collection", "Out for delivery", "Completed"].indexOf(order.status) >= i ? "done" : ""}`}
                    key={s}
                  >
                    <span className="timeline-dot">
                      <CheckCircle2 size={13} />
                    </span>
                    {s}
                  </div>
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
      <Confirm
        open={!!cancel}
        title="Cancel this order?"
        description="This will cancel the simulated order. No real payment is involved."
        onClose={() => setCancel(null)}
        onConfirm={() => setState((s) => cancelOrder(s, cancel!))}
      />
    </>
  );
}
function SellerCards() {
  const { state } = useDemo();
  return (
    <div className="seller-grid">
      {state.dealers
        .filter((d) => d.verified && d.status === "Approved")
        .map((s) => (
          <Link className="seller-card" key={s.name} to="/seller/$name" params={{ name: s.name }}>
            <span className="seller-avatar">{s.initials}</span>
            <div>
              <h3>
                {s.name} <ShieldCheck size={15} className="inline text-primary" />
              </h3>
              <p>{s.location}</p>
              <span className="seller-rating">
                {s.rating ? `★ ${s.rating} · ` : ""}
                {
                  state.products.filter(
                    (p) => p.seller === s.name && p.stock > 0 && publicProduct(state, p),
                  ).length
                }{" "}
                active listings
              </span>
              <span className="store-action">
                View Store <ArrowRight size={14} />
              </span>
            </div>
          </Link>
        ))}
    </div>
  );
}
export function SellersPage() {
  return (
    <>
      <Heading title="Dealers" description="Verified spare-parts dealers in The Gambia." />
      <SellerCards />
    </>
  );
}
export function SellerPage() {
  const { name } = useParams({ from: "/seller/$name" });
  const { state } = useDemo();
  const s = state.dealers.find((s) => s.name === name);
  const individual = state.products.find((p) => p.seller === name && p.sellerId);
  return (
    <>
      <Heading
        title={s?.name ?? name}
        description={individual?.location ?? s?.location ?? "The Gambia"}
      >
        <span className="badge success">
          {!individual && <ShieldCheck size={14} />}
          {individual?.sellerType ?? (s?.verified ? "Verified dealer" : "Dealer")}
        </span>
      </Heading>
      <div className="panel row">
        <div>
          <h3>Contact this seller</h3>
          <p className="muted text-sm mt-1">
            Sample contact: +220 000 0000{s?.rating ? `. Rated ${s.rating} out of 5.` : ""}
          </p>
        </div>
        <button
          className="btn secondary"
          onClick={() =>
            toast.info("Sample contact: +220 000 0000. Calls are not placed in this demo.")
          }
        >
          <Phone size={14} />
          Contact seller
        </button>
      </div>
      <Section title="Store inventory">
        <div className="product-grid">
          {state.products
            .filter((p) => p.seller === name && publicProduct(state, p))
            .map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
        </div>
      </Section>
    </>
  );
}
export function AccountPage() {
  const { state, setState } = useDemo();
  return (
    <>
      <Heading title="Your account" description="Your details, orders, vehicles and requests." />
      <AccountExtras />
      <div className="two-col">
        <div className="stack">
          <div className="panel">
            <div className="row">
              <h2>{state.profile.name}</h2>
              <span className="badge">{state.role} demo</span>
            </div>
            <p className="muted mt-3">{state.profile.email}</p>
            <Link to="/settings" className="btn secondary mt-5">
              Edit account details
            </Link>
          </div>
          <div className="panel stack">
            <Link to="/orders" className="row">
              <span>
                <Package size={17} className="inline mr-3" />
                My orders
              </span>
              <ArrowRight size={17} />
            </Link>
            <Link to="/vehicles" className="row">
              <span>
                <Car size={17} className="inline mr-3" />
                My vehicles
              </span>
              <ArrowRight size={17} />
            </Link>
            <Link to="/requests" className="row">
              <span>
                <Wrench size={17} className="inline mr-3" />
                Part requests
              </span>
              <ArrowRight size={17} />
            </Link>
            <Link to="/notifications" className="row">
              <span>
                <Bell size={17} className="inline mr-3" />
                Notifications
              </span>
              <ArrowRight size={17} />
            </Link>
          </div>
        </div>
        <div className="panel">
          <h2>Explore a workspace</h2>
          <p className="muted text-xs mt-3 mb-5">Simulated roles share data in this browser.</p>
          <div className="role-grid">
            {["Mechanic", "Dealer", "Delivery", "Admin"].map((role) => (
              <Link
                key={role}
                className="role-card"
                to="/workspace/$role/$section"
                params={{ role: role.toLowerCase(), section: "dashboard" }}
                onClick={() => setState((s) => switchDemoRole(s, role))}
              >
                <Wrench size={20} />
                <strong>{role === "Admin" ? "Administrator" : role}</strong>
                <span className="text-link">Open workspace</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
export function SettingsPage() {
  const { state, setState } = useDemo();
  return (
    <>
      <Heading
        title="Account settings"
        description="Manage your simulated profile and preferences."
      />
      <form
        className="panel max-w-2xl stack"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const phone = normalizePhone(String(f.get("phone")));
          if (
            !phone ||
            state.accounts.some((a) => a.phone === phone && a.id !== activeUserId(state))
          ) {
            toast.error("Enter a valid, unused Gambian phone number.");
            return;
          }
          setState((s) => ({
            ...s,
            profile: {
              name: String(f.get("name")),
              email: String(f.get("email")),
              phone,
            },
          }));
          toast.success("Profile saved");
        }}
      >
        <label className="field">
          Full name
          <input required name="name" defaultValue={state.profile.name} />
        </label>
        <label className="field">
          Email
          <input type="email" name="email" defaultValue={state.profile.email} />
        </label>
        <label className="field">
          Phone
          <input required type="tel" name="phone" defaultValue={state.profile.phone} />
        </label>
        <button className="btn self-start">Save changes</button>
      </form>
    </>
  );
}
export function NotificationsPage() {
  const { state, setState } = useDemo();
  return (
    <>
      <Heading title="Notifications" description="Updates on your requests, orders and deliveries.">
        <button
          className="btn secondary"
          onClick={() =>
            setState((s) => ({
              ...s,
              notifications: s.notifications.map((n) =>
                n.userId === activeUserId(s) ? { ...n, read: true } : n,
              ),
            }))
          }
        >
          Mark all as read
        </button>
      </Heading>
      <div className="panel">
        {state.notifications
          .filter((n) => n.userId === activeUserId(state))
          .map((n) => (
            <div key={n.id} className="notification">
              <Bell size={20} className={n.read ? "muted" : "text-primary"} />
              <div className="flex-1">
                <p>{n.text}</p>
                {n.target?.startsWith("/request/") ? (
                  <Link
                    className="text-link mt-2"
                    to="/request/$id"
                    params={{ id: n.target.slice(9) }}
                  >
                    View request
                  </Link>
                ) : n.target === "/orders" ? (
                  <Link
                    className="text-link mt-2"
                    to={
                      state.role === "Dealer" || state.role === "Admin"
                        ? "/workspace/$role/$section"
                        : "/orders"
                    }
                    {...(state.role === "Dealer" || state.role === "Admin"
                      ? { params: { role: state.role.toLowerCase(), section: "orders" } }
                      : {})}
                  >
                    View orders
                  </Link>
                ) : n.target?.startsWith("/workspace/") ? (
                  <Link
                    className="text-link mt-2"
                    to="/workspace/$role/$section"
                    params={{
                      role: n.target.split("/")[2] ?? "dealer",
                      section: n.target.split("/")[3] ?? "dashboard",
                    }}
                  >
                    View update
                  </Link>
                ) : n.target === "/my-listings" ? (
                  state.role === "Admin" ? (
                    <Link
                      className="text-link mt-2"
                      to="/workspace/$role/$section"
                      params={{ role: "admin", section: "moderation" }}
                    >
                      Review listing
                    </Link>
                  ) : (
                    <Link className="text-link mt-2" to="/my-listings">
                      View listing
                    </Link>
                  )
                ) : n.target === "/account" ? (
                  <Link
                    className="text-link mt-2"
                    to={state.role === "Mechanic" ? "/workspace/$role/$section" : "/bookings"}
                    {...(state.role === "Mechanic"
                      ? { params: { role: "mechanic", section: "bookings" } }
                      : {})}
                  >
                    View booking
                  </Link>
                ) : null}
                <p className="muted text-xs mt-2">
                  {n.read ? "Read" : "New notification"} · Demo update
                </p>
              </div>
              {!n.read && (
                <button
                  className="text-link"
                  onClick={() =>
                    setState((s) => ({
                      ...s,
                      notifications: s.notifications.map((x) =>
                        x.id === n.id ? { ...x, read: true } : x,
                      ),
                    }))
                  }
                >
                  Mark read
                </button>
              )}
            </div>
          ))}
      </div>
    </>
  );
}
export function VehiclesPage() {
  const { state, setState } = useDemo();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Heading title="My vehicles" description="Save a vehicle to see which parts fit it.">
        <button className="btn" onClick={() => setOpen(true)}>
          <Plus size={16} />
          Add vehicle
        </button>
      </Heading>
      {state.vehicles.some((v) => v.ownerId === activeUserId(state)) ? (
        state.vehicles
          .filter((v) => v.ownerId === activeUserId(state))
          .map((v) => (
            <div className="panel row mb-4" key={`${v.make}-${v.model}-${v.year}`}>
              <div>
                <h3>
                  {v.make} {v.model} {v.year}
                </h3>
                <p className="muted text-xs mt-2">{v.engine}</p>
              </div>
              <div className="action-group">
                <button
                  className="btn secondary"
                  onClick={() => {
                    setState((s) => ({ ...s, vehicle: v }));
                    toast.success("Vehicle selected");
                  }}
                >
                  Use vehicle
                </button>
                <button
                  className="icon-btn"
                  aria-label={`Remove ${v.make} ${v.model}`}
                  onClick={() =>
                    setState((s) => ({
                      ...s,
                      vehicles: s.vehicles.filter((x) => x.id !== v.id),
                      vehicle:
                        s.vehicle?.make === v.make &&
                        s.vehicle.model === v.model &&
                        s.vehicle.year === v.year
                          ? null
                          : s.vehicle,
                    }))
                  }
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))
      ) : (
        <div className="empty">
          <Car size={40} className="mx-auto" />
          <h2>No vehicles saved</h2>
          <p>Add a vehicle to find compatible parts.</p>
        </div>
      )}
      <VehicleDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
}
export function RequestForm({ onDone }: { onDone: () => void }) {
  const { state, setState } = useDemo();
  const [make, setMake] = useState("Toyota");
  const [condition, setCondition] = useState("New");
  const [photos, setPhotos] = useState<{ name: string; url: string }[]>([]);
  const [voice, setVoice] = useState("");
  const [draft, setDraft] = useState(false);
  const models: Record<string, string[]> = {
    Toyota: ["Hilux", "Corolla"],
    "Mercedes-Benz": ["C-Class"],
    Honda: ["Civic"],
    Nissan: ["Navara"],
    BMW: ["3 Series"],
    Hyundai: ["Tucson"],
    Ford: ["Ranger"],
    Mitsubishi: ["L200"],
  };
  const [model, setModel] = useState("Hilux");
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        if (!canOperate(state)) {
          toast.error("This account is suspended");
          return;
        }
        const f = new FormData(e.currentTarget);
        const id = `RQ-${Date.now().toString().slice(-6)}`;
        const request: Request = {
          id,
          part: String(f.get("part")),
          vehicle: `${make} ${model} ${f.get("year")} · ${f.get("engine")}`,
          quantity: Number(f.get("quantity")),
          condition,
          description: `${f.get("description")}${f.get("number") ? ` · Part no. ${f.get("number")}` : ""}`,
          status: draft ? "Draft" : "Awaiting offers",
          offers: [],
        };
        setState((s) => ({
          ...s,
          requests: [request, ...s.requests],
          notifications: [
            {
              id: `N-${id}`,
              text: `New part request ${id}: ${request.part}. Dealers can now respond.`,
              read: false,
            },
            ...s.notifications,
          ],
        }));
        toast.success(
          draft
            ? "Request draft saved"
            : "Request submitted. Open the dealer workspace to respond.",
        );
        onDone();
      }}
    >
      <div className="form-grid">
        <label className="field">
          Vehicle make
          <Pick
            label="Request vehicle make"
            value={make}
            options={Object.keys(models)}
            onChange={(v) => {
              setMake(v);
              setModel(models[v]?.[0] ?? "");
            }}
          />
        </label>
        <label className="field">
          Vehicle model
          <Pick
            label="Request vehicle model"
            value={model}
            options={models[make] ?? []}
            onChange={setModel}
          />
        </label>
        <label className="field">
          Year
          <input name="year" type="number" min="1980" max="2026" defaultValue="2020" required />
        </label>
        <label className="field">
          Engine / variant
          <input name="engine" placeholder="2.8L Diesel" required />
        </label>
        <label className="field">
          Part name
          <input name="part" placeholder="e.g. Front brake pads" required />
        </label>
        <label className="field">
          Part number (optional)
          <input name="number" placeholder="OEM or part reference" />
        </label>
        <label className="field">
          Condition
          <Pick
            label="Preferred condition"
            value={condition}
            options={["New", "Used", "Reconditioned"]}
            onChange={setCondition}
          />
        </label>
        <label className="field">
          Quantity
          <input type="number" min="1" max="100" defaultValue="1" name="quantity" required />
        </label>
        <label className="field full">
          Additional details
          <textarea name="description" placeholder="Tell the dealers what you need" required />
        </label>
        <label className="field full">
          Photos (preview only, not saved)
          <input
            aria-label="Reference photos"
            type="file"
            accept="image/*"
            multiple
            onChange={(e) =>
              setPhotos(
                Array.from(e.target.files ?? []).map((f) => ({
                  name: f.name,
                  url: URL.createObjectURL(f),
                })),
              )
            }
          />
          {photos.map((p) => (
            <MarketplaceImage src={p.url} alt={p.name} key={p.url} className="w-20 rounded-md" />
          ))}
          {photos.length > 0 && (
            <span className="muted text-xs">{photos.map((p) => p.name).join(", ")}</span>
          )}
        </label>
        <label className="field full">
          Voice note (preview only, not saved)
          <input
            aria-label="Voice note"
            type="file"
            accept="audio/*"
            onChange={(e) =>
              setVoice(e.target.files?.[0] ? URL.createObjectURL(e.target.files[0]) : "")
            }
          />
          {voice && (
            <>
              <audio controls src={voice} />
              <span className="muted text-xs">Voice note selected; not saved</span>
            </>
          )}
        </label>
      </div>
      <button className="btn secondary" type="submit" onClick={() => setDraft(true)}>
        Save request draft
      </button>
      <button className="btn" type="submit" onClick={() => setDraft(false)}>
        Submit part request
      </button>
    </form>
  );
}
export function RequestsPage() {
  const { state } = useDemo();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Heading title="Part requests" description="Ask dealers for a part and compare their offers.">
        <button className="btn" onClick={() => setOpen(true)}>
          <Plus size={15} />
          Create request
        </button>
      </Heading>
      <RequestList />
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="dialog-content">
          <DialogHeader>
            <DialogTitle>Create a part request</DialogTitle>
            <DialogDescription>
              Share your vehicle and part details with local dealers.
            </DialogDescription>
          </DialogHeader>
          <RequestForm onDone={() => setOpen(false)} />
        </DialogContent>
      </Dialog>
    </>
  );
}
export function RequestList() {
  const { state } = useDemo();
  const requests = state.requests.filter(
    (r) =>
      state.role === "Admin" ||
      (state.role === "Dealer" && r.status !== "Draft") ||
      r.ownerId === activeUserId(state),
  );
  if (!requests.length)
    return (
      <div className="empty">
        <Wrench size={32} className="mx-auto" />
        <h2>No part requests yet</h2>
        <p>Create a request and dealers can reply with their price and availability.</p>
      </div>
    );
  return (
    <div className="stack">
      {requests.map((r) => (
        <Link className="panel" to="/request/$id" params={{ id: r.id }} key={r.id}>
          <div className="row">
            <span className="muted text-sm">{r.id}</span>
            <span className="badge">{r.status}</span>
          </div>
          <h2 className="mt-4">{r.part}</h2>
          <p className="muted text-xs mt-2">
            {r.vehicle} · Quantity {r.quantity} · {r.condition}
          </p>
          <div className="row mt-5">
            <span className="text-success text-xs">{r.offers.length} dealer offers</span>
            <span className="text-link">View request</span>
          </div>
        </Link>
      ))}
    </div>
  );
}
export function RequestPage() {
  const { id } = useParams({ from: "/request/$id" });
  const { state, setState } = useDemo();
  const nav = useNavigate();
  const [fulfilment, setFulfilment] = useState("Pickup");
  const [address, setAddress] = useState("");
  const [cancelRequest, setCancelRequest] = useState(false);
  const r = state.requests.find(
    (r) =>
      r.id === id &&
      (r.ownerId === activeUserId(state) ||
        state.role === "Admin" ||
        (state.role === "Dealer" && r.status !== "Draft")),
  );
  if (!r)
    return (
      <div className="empty">
        <h2>Request not found</h2>
        <Link to="/requests">View all requests</Link>
      </div>
    );
  return (
    <>
      <Heading title={r.part} description={`${r.id} · ${r.vehicle}`}>
        <div className="action-group items-center">
          <span className="badge">{r.status}</span>
          {r.ownerId === activeUserId(state) &&
            !r.selectedOfferId &&
            !["Cancelled", "Completed"].includes(r.status) && (
              <div className="action-group">
                {r.status === "Draft" && (
                  <button
                    className="btn"
                    onClick={() => setState((s) => changeRequestStatus(s, r.id, "Submitted"))}
                  >
                    Submit draft
                  </button>
                )}
                <button className="btn secondary" onClick={() => setCancelRequest(true)}>
                  Cancel request
                </button>
              </div>
            )}
        </div>
      </Heading>
      <div className="panel">
        <div className="row">
          <h3>
            Quantity: {r.quantity} · {r.condition}
          </h3>
        </div>
        <p className="muted text-sm mt-4">{r.description}</p>
      </div>
      {["Mechanic", "Customer"].includes(state.role) && !r.selectedOfferId && (
        <div className="panel mt-5 stack">
          <span className="text-sm font-semibold">How would you like to receive it?</span>
          <Pick
            label="Offer fulfilment"
            value={fulfilment}
            options={["Pickup", "Delivery"]}
            onChange={setFulfilment}
          />
          {fulfilment === "Delivery" && (
            <label className="field">
              Delivery address
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Area and landmark in The Gambia"
              />
            </label>
          )}
        </div>
      )}
      {r.orderId && (
        <div className="toast-demo mt-5">
          Selected offer: {r.offers.find((o) => o.id === r.selectedOfferId)?.dealer} · Order{" "}
          {r.orderId}
        </div>
      )}
      <Confirm
        open={cancelRequest}
        title="Cancel this part request?"
        description="Dealers will no longer be able to submit offers."
        onClose={() => setCancelRequest(false)}
        onConfirm={() => setState((s) => changeRequestStatus(s, r.id, "Cancelled"))}
      />
      <Section title="Compare dealer offers">
        <div className="seller-grid">
          {r.offers.map((o) => (
            <div className="panel stack" key={o.id}>
              <h3>
                {o.dealer} <ShieldCheck size={14} className="inline text-primary" />
              </h3>
              <span className="detail-price">{money(o.price)}</span>
              <p className="muted text-xs">
                {o.condition} · {o.quantity} available ·{" "}
                {state.dealers.find((s) => s.name === o.dealer)?.location ?? "The Gambia"}
              </p>
              <p className="muted text-xs">{o.notes}</p>
              <p className="muted text-xs">
                {o.availability} · {o.date?.slice(0, 10)}
              </p>
              <button
                className="btn"
                disabled={
                  !["Customer", "Mechanic"].includes(state.role) ||
                  r.ownerId !== activeUserId(state) ||
                  !canOperate(state) ||
                  !!r.selectedOfferId ||
                  ["Order created", "Cancelled", "Completed"].includes(r.status) ||
                  o.quantity < r.quantity ||
                  (fulfilment === "Delivery" && !address.trim())
                }
                onClick={() => {
                  const next = selectOffer(
                    state,
                    r.id,
                    o.id,
                    fulfilment,
                    address || "Collect from seller store",
                  );
                  if (next === state) {
                    toast.error("Offer selection is unavailable for this account or request");
                    return;
                  }
                  setState(next);
                  toast.success("Offer selected. Your simulated order is ready.");
                  nav({ to: "/orders" });
                }}
              >
                Select offer
              </button>
            </div>
          ))}
        </div>
        {!r.offers.length && (
          <div className="empty">
            <Clock size={35} className="mx-auto" />
            <h2>Your request is open</h2>
            <p>Dealers can respond from their incoming requests workspace.</p>
            <Link
              className="btn mt-5"
              to="/workspace/$role/$section"
              params={{ role: "dealer", section: "requests" }}
            >
              Open dealer workspace
            </Link>
          </div>
        )}
      </Section>
    </>
  );
}
