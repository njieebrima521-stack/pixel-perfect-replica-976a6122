import { useState } from "react";
import { Link, useSearch } from "@tanstack/react-router";
import { Plus, Trash2, Check, ImagePlus, MapPin, Package, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useDemo } from "./store";
import { categories, money, type Product } from "./data";
import { activeUserId, canOperate } from "./operations";
import { saveListing, listingError, manageListing, moderateListing } from "./listings";
import { Heading, Pick, Confirm } from "./ui";
import { MarketplaceImage } from "./media";
export const regions = [
  "Banjul",
  "Kanifing",
  "West Coast",
  "Lower River",
  "Central River",
  "Upper River",
  "North Bank",
];
export const listingSteps = [
  "Part details",
  "Photographs",
  "Compatibility",
  "Pricing",
  "Location",
  "Review",
];
export async function readPhotos(files: FileList | null): Promise<string[]> {
  if (!files) return [];
  const selected = Array.from(files);
  if (
    selected.length > 6 ||
    selected.some(
      (f) =>
        !["image/jpeg", "image/png", "image/webp"].includes(f.type) || f.size > 5 * 1024 * 1024,
    )
  )
    throw new Error("Choose up to six JPG, PNG or WebP images, each under 5 MB.");
  return Promise.all(
    selected.map(
      (f) =>
        new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onerror = () => reject(new Error("This photograph could not be opened."));
          reader.onload = () => {
            const image = new Image();
            image.onerror = () => reject(new Error("This file is not a valid image."));
            image.onload = () => {
              const canvas = document.createElement("canvas");
              const scale = Math.min(1, 1000 / Math.max(image.width, image.height));
              canvas.width = image.width * scale;
              canvas.height = image.height * scale;
              const ctx = canvas.getContext("2d");
              if (!ctx) return reject(new Error("Image previews are unavailable in this browser."));
              ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
              resolve(canvas.toDataURL("image/jpeg", 0.75));
            };
            image.src = String(reader.result);
          };
          reader.readAsDataURL(f);
        }),
    ),
  );
}
function emptyPart(): Product {
  return {
    id: `LP-${crypto.randomUUID().slice(0, 8)}`,
    name: "",
    part: "",
    oem: "",
    category: "Engine Parts",
    description: "",
    condition: "Used",
    stock: 1,
    price: 0,
    make: "",
    model: "",
    from: new Date().getFullYear(),
    to: new Date().getFullYear(),
    engine: "",
    seller: "",
    image: "",
    images: [],
    compatibility: [],
    published: false,
    moderation: "Draft",
    region: "West Coast",
    area: "",
    location: "",
    landmark: "",
    directions: "",
    negotiable: false,
  };
}
export function SellPartPage() {
  const { state, setState, ready } = useDemo();
  const { edit } = useSearch({ from: "/sell-part" });
  if (!ready) return <div className="empty">Loading your listings…</div>;
  const existing = edit
    ? state.products.find((p) => p.id === edit && p.sellerId === activeUserId(state))
    : undefined;
  if (edit && !existing)
    return (
      <div className="empty">
        <h2>Listing not found</h2>
        <Link to="/my-listings" className="btn mt-5">
          My listings
        </Link>
      </div>
    );
  if (!["Customer", "Mechanic"].includes(state.role))
    return (
      <div className="empty">
        <h2>Sell personally owned spare parts</h2>
        <p>Use a vehicle owner or mechanic account. Dealers manage products in Inventory.</p>
        <Link to="/account" className="btn mt-5">
          Choose your account
        </Link>
      </div>
    );
  return <ListingForm key={edit ?? "new"} existing={existing} />;
}
function ListingForm({ existing }: { existing: Product | undefined }) {
  const { state, setState } = useDemo();
  const [p, setP] = useState<Product>(() =>
    existing ? { ...existing, images: existing.images ?? [existing.image] } : emptyPart(),
  );
  const [step, setStep] = useState(0),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [done, setDone] = useState(false);
  const update = (values: Partial<Product>) => {
    setP((prev) => ({ ...prev, ...values }));
    setError("");
  };
  function stepError() {
    if (
      step === 0 &&
      (!p.name.trim() ||
        p.description.trim().length < 10 ||
        !Number.isInteger(p.stock) ||
        p.stock < 1)
    )
      return "Enter a part name, description (10 characters minimum) and a positive whole-number quantity.";
    if (step === 1 && !p.images?.length) return "Add at least one product photograph.";
    if (
      step === 2 &&
      (!p.make.trim() ||
        !p.model.trim() ||
        !Number.isInteger(p.from) ||
        p.from < 1980 ||
        p.from > new Date().getFullYear() + 1)
    )
      return "Enter a valid vehicle make, model and year.";
    if (
      step === 3 &&
      (!Number.isFinite(p.price) || p.price <= 0 || !Number.isInteger(p.stock) || p.stock < 1)
    )
      return "Enter a positive price and whole-number quantity.";
    if (step === 4 && (!p.area?.trim() || !p.location?.trim()))
      return "Enter your area and neighbourhood.";
    return "";
  }
  function submit(draft = false) {
    if (!canOperate(state)) {
      setError("This account is suspended. Your listing was not saved.");
      return;
    }
    const issue = draft
      ? !p.name.trim()
        ? "Enter a name to save this draft."
        : ""
      : listingError(p);
    if (issue) {
      setError(issue);
      return;
    }
    setState((s) => saveListing(s, p, draft));
    setDone(true);
    toast.success(draft ? "Draft saved" : "Listing submitted for approval");
  }
  if (done)
    return (
      <div className="success-panel panel">
        <span className="success-orb">
          <Check />
        </span>
        <h1>{p.name}</h1>
        <p>
          {p.id} · {p.moderation === "Draft" && !p.images?.length ? "Saved" : "Submission saved"}
        </p>
        <p className="muted">
          Your listing is linked to your account. Submitted listings appear in the marketplace only
          after approval.
        </p>
        <Link to="/my-listings" className="btn">
          View my listings
        </Link>
      </div>
    );
  return (
    <>
      <Heading
        title={existing ? "Edit your listing" : "Give your spare part a new journey"}
        description="Sell to mechanics and vehicle owners across The Gambia."
      />
      <div className="workflow-layout">
        <aside className="workflow-steps">
          <span className="eyebrow">SELL A PART</span>
          {listingSteps.map((label, i) => (
            <button
              key={label}
              disabled={i > step}
              className={i === step ? "current" : i < step ? "complete" : ""}
              onClick={() => {
                setStep(i);
                setError("");
              }}
            >
              <span>{i < step ? <Check size={14} /> : i + 1}</span>
              {label}
            </button>
          ))}
          <p className="muted text-sm">
            No listing fees in this demonstration. Your photographs are stored only in this browser.
          </p>
        </aside>
        <section className="panel workflow-form">
          <div className="row">
            <h2>{listingSteps[step]}</h2>
            <span className="muted text-sm">Step {step + 1} of 6</span>
          </div>
          <div className="step-progress">
            <i style={{ width: `${((step + 1) / 6) * 100}%` }} />
          </div>
          {step === 0 && (
            <div className="form-grid">
              <label className="field">
                Product name
                <input
                  value={p.name}
                  onChange={(e) => update({ name: e.target.value })}
                  placeholder="e.g. Toyota Corolla alternator"
                  maxLength={100}
                />
              </label>
              <label className="field">
                Category
                <Pick
                  label="Product category"
                  value={p.category}
                  options={categories}
                  onChange={(category) => update({ category })}
                />
              </label>
              <label className="field">
                Part number (optional)
                <input value={p.part} onChange={(e) => update({ part: e.target.value })} />
              </label>
              <label className="field">
                Condition
                <Pick
                  label="Product condition"
                  value={p.condition}
                  options={["New", "Used", "Refurbished"]}
                  onChange={(condition) => update({ condition })}
                />
              </label>
              <label className="field full">
                Description
                <textarea
                  rows={4}
                  value={p.description}
                  onChange={(e) => update({ description: e.target.value })}
                  placeholder="Describe the part, its working condition and any wear."
                  maxLength={2000}
                />
              </label>
              <label className="field">
                Quantity available
                <input
                  type="number"
                  min={1}
                  value={p.stock || ""}
                  onChange={(e) => update({ stock: Number(e.target.value) })}
                />
              </label>
            </div>
          )}
          {step === 1 && (
            <>
              <label className="photo-drop">
                <ImagePlus size={32} />
                <strong>
                  {busy ? "Preparing photographs…" : "Add photographs (not saved yet)"}
                </strong>
                <span>JPG, PNG or WebP · Up to 6 photos · 5 MB each</span>
                <input
                  aria-label="Product photographs"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  disabled={busy}
                  onChange={async (e) => {
                    setBusy(true);
                    try {
                      const images = await readPhotos(e.target.files);
                      if ((p.images?.length ?? 0) + images.length > 6)
                        throw new Error("You can add at most six photographs.");
                      update({ images: [...(p.images ?? []), ...images] });
                    } catch (err) {
                      setError(err instanceof Error ? err.message : "Unable to load images.");
                    } finally {
                      setBusy(false);
                      e.target.value = "";
                    }
                  }}
                />
              </label>
              <div className="photo-grid">
                {p.images?.map((image, i) => (
                  <div key={image}>
                    <MarketplaceImage src={image} alt={`Product photograph ${i + 1}`} />
                    <button
                      className="photo-remove"
                      aria-label={`Remove photograph ${i + 1}`}
                      onClick={() => update({ images: (p.images ?? []).filter((_, j) => i !== j) })}
                    >
                      <Trash2 size={15} />
                    </button>
                    <button
                      className="btn secondary"
                      onClick={() =>
                        update({ images: [image, ...(p.images?.filter((_, j) => i !== j) ?? [])] })
                      }
                    >
                      {i === 0 ? "Primary image" : "Make primary"}
                    </button>
                  </div>
                ))}
              </div>
              <p className="muted text-sm mt-5">
                Photographs are temporary previews, not saved yet. They disappear after a page
                reload.
              </p>
            </>
          )}
          {step === 2 && (
            <>
              <div className="form-grid">
                <label className="field">
                  Vehicle make
                  <input
                    value={p.make}
                    onChange={(e) => update({ make: e.target.value })}
                    placeholder="Toyota"
                  />
                </label>
                <label className="field">
                  Vehicle model
                  <input
                    value={p.model}
                    onChange={(e) => update({ model: e.target.value })}
                    placeholder="Corolla"
                  />
                </label>
                <label className="field">
                  Vehicle year
                  <input
                    type="number"
                    min={1980}
                    max={new Date().getFullYear() + 1}
                    value={p.from}
                    onChange={(e) =>
                      update({ from: Number(e.target.value), to: Number(e.target.value) })
                    }
                  />
                </label>
                <label className="field">
                  Engine variant (optional)
                  <input value={p.engine} onChange={(e) => update({ engine: e.target.value })} />
                </label>
              </div>
              <button
                className="btn secondary mt-5"
                onClick={() => {
                  if (!p.make.trim() || !p.model.trim()) {
                    setError("Enter a make and model first.");
                    return;
                  }
                  update({
                    compatibility: [
                      ...(p.compatibility ?? []),
                      { make: p.make, model: p.model, year: p.from, engine: p.engine },
                    ],
                  });
                }}
              >
                Add compatible vehicle
              </button>
              <div className="stack mt-5">
                {p.compatibility?.map((v, i) => (
                  <div className="row" key={i}>
                    <span>
                      {v.make} {v.model} · {v.year} · {v.engine}
                    </span>
                    <button
                      className="icon-btn"
                      aria-label={`Remove compatible vehicle ${i + 1}`}
                      onClick={() =>
                        update({ compatibility: (p.compatibility ?? []).filter((_, j) => i !== j) })
                      }
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
          {step === 3 && (
            <div className="form-grid">
              <label className="field">
                Selling price (GMD)
                <input
                  type="number"
                  min={1}
                  value={p.price || ""}
                  onChange={(e) => update({ price: Number(e.target.value) })}
                  placeholder="0.00"
                />
              </label>
              <label className="field">
                Quantity available
                <input
                  type="number"
                  min={1}
                  value={p.stock || ""}
                  onChange={(e) => update({ stock: Number(e.target.value) })}
                />
              </label>
              <label className="check-field">
                <input
                  type="checkbox"
                  checked={p.negotiable}
                  onChange={(e) => update({ negotiable: e.target.checked })}
                />
                Price is negotiable
              </label>
            </div>
          )}
          {step === 4 && (
            <div className="form-grid">
              <label className="field">
                Region
                <Pick
                  label="Seller region"
                  value={p.region ?? "West Coast"}
                  options={regions}
                  onChange={(region) => update({ region })}
                />
              </label>
              <label className="field">
                District or area
                <input
                  value={p.area}
                  onChange={(e) => update({ area: e.target.value })}
                  placeholder="Brikama"
                />
              </label>
              <label className="field">
                Neighbourhood
                <input
                  value={p.location}
                  onChange={(e) => update({ location: e.target.value })}
                  placeholder="Your neighbourhood"
                />
              </label>
              <label className="field">
                Nearby landmark (optional)
                <input value={p.landmark} onChange={(e) => update({ landmark: e.target.value })} />
              </label>
              <label className="field full">
                Additional directions (optional)
                <textarea
                  value={p.directions}
                  onChange={(e) => update({ directions: e.target.value })}
                />
              </label>
            </div>
          )}
          {step === 5 && (
            <>
              <ListingSummary
                product={{
                  ...p,
                  seller: state.profile.name,
                  sellerType:
                    state.role === "Mechanic" ? "Individual Mechanic" : "Individual Vehicle Owner",
                }}
              />
              <div className="notice mt-5">
                <ShieldCheck size={18} />
                <p>
                  Our administrator reviews every individual listing. This prototype does not
                  process real payments or publish outside this browser.
                </p>
              </div>
            </>
          )}
          {error && (
            <p role="alert" className="form-error">
              {error}
            </p>
          )}
          <div className="workflow-actions">
            <button className="btn ghost" onClick={() => submit(true)}>
              Save draft
            </button>
            <div className="action-group">
              <button
                className="btn secondary"
                disabled={step === 0 || busy}
                onClick={() => {
                  setStep(step - 1);
                  setError("");
                }}
              >
                Back
              </button>
              <button
                className="btn"
                disabled={busy}
                onClick={() => {
                  const issue = stepError();
                  if (issue) setError(issue);
                  else if (step < 5) {
                    setStep(step + 1);
                    setError("");
                  } else submit();
                }}
              >
                {step === 5 ? "Submit for approval" : "Continue"}
              </button>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
export function ListingSummary({ product: p }: { product: Product }) {
  return (
    <div className="listing-summary">
      <div className="photo-grid">
        {(p.images ?? [p.image]).map((src, i) => (
          <MarketplaceImage key={i} src={src} alt={`${p.name} photograph ${i + 1}`} />
        ))}
      </div>
      <h3>{p.name}</h3>
      <span className="price">
        {money(p.price)} {p.negotiable && <small>· Negotiable</small>}
      </span>
      <p>{p.description}</p>
      <dl>
        <dt>Condition / quantity</dt>
        <dd>
          {p.condition} · {p.stock} available
        </dd>
        <dt>Part number</dt>
        <dd>{p.part || "Not supplied"}</dd>
        <dt>Compatibility</dt>
        <dd>
          {p.make} {p.model} {p.from} · {p.engine}
          {p.compatibility?.map((v, i) => (
            <div key={i}>
              {v.make} {v.model} {v.year} {v.engine}
            </div>
          ))}
        </dd>
        <dt>Seller</dt>
        <dd>
          {p.seller} · {p.sellerType}
        </dd>
        <dt>Location</dt>
        <dd>
          {p.region}, {p.area}, {p.location}
          <br />
          {p.landmark}
          <br />
          {p.directions}
        </dd>
      </dl>
    </div>
  );
}
export function MyListingsPage() {
  const { state, setState } = useDemo();
  const [remove, setRemove] = useState("");
  const listings = state.products.filter((p) => p.sellerId === activeUserId(state));
  return (
    <>
      <Heading title="My listings" description="Your parts, prices and publication status.">
        <Link to="/sell-part" className="btn">
          <Plus size={17} />
          Sell a part
        </Link>
      </Heading>
      {listings.length ? (
        <div className="listing-list">
          {listings.map((p) => (
            <div className="panel" key={p.id}>
              <div className="listing-row">
                <MarketplaceImage src={p.image} alt={p.name} />
                <div>
                  <span className={`badge ${p.moderation === "Approved" ? "green" : ""}`}>
                    {p.moderation}
                  </span>
                  <h3 className="mt-3">{p.name}</h3>
                  <p className="muted">
                    {p.id} · {money(p.price)} · {p.stock} available
                  </p>
                  {p.rejectionReason && <p className="form-error">{p.rejectionReason}</p>}
                  <div className="action-group mt-3">
                    <Link to="/sell-part" search={{ edit: p.id }} className="btn secondary">
                      Edit listing
                    </Link>
                    <button
                      className="btn secondary"
                      disabled={p.moderation === "Sold"}
                      onClick={() => setState((s) => manageListing(s, p.id, "Sold"))}
                    >
                      Mark sold
                    </button>
                    <button
                      className="btn ghost"
                      onClick={() => setState((s) => manageListing(s, p.id, "Unpublished"))}
                    >
                      Unpublish
                    </button>
                    <button
                      className="icon-btn"
                      aria-label={`Delete ${p.name}`}
                      onClick={() => setRemove(p.id)}
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty">
          <Package size={36} className="mx-auto" />
          <h2>Your next sale starts here</h2>
          <p>List a spare part you no longer need.</p>
          <Link to="/sell-part" className="btn mt-5">
            Create a listing
          </Link>
        </div>
      )}
      <Confirm
        open={!!remove}
        title="Delete listing?"
        description="This cannot be undone. Listings linked to orders are retained; unpublish those instead."
        onClose={() => setRemove("")}
        onConfirm={() => {
          setState((s) => manageListing(s, remove, "delete"));
        }}
      />
    </>
  );
}
export function IndividualModeration() {
  const { state, setState } = useDemo();
  const [selected, setSelected] = useState(""),
    [reason, setReason] = useState("");
  const listings = state.products.filter((p) => p.sellerId);
  const p = listings.find((x) => x.id === selected);
  return (
    <section className="panel mb-6">
      <h2>Individual seller moderation</h2>
      <p className="muted mt-3">
        Review seller details and photographs before approving public visibility.
      </p>
      <div className="stack mt-5">
        {listings.map((x) => (
          <button
            key={x.id}
            className="row moderation-row"
            onClick={() => {
              setSelected(x.id);
              setReason("");
            }}
          >
            <span>
              <strong>{x.name}</strong>
              <small>
                {x.seller} · {x.sellerType}
                {x.reported ? ` · Reported: ${x.reported}` : ""}
              </small>
            </span>
            <span className="badge">{x.moderation}</span>
          </button>
        ))}
      </div>
      {p && (
        <div className="moderation-detail mt-5">
          <ListingSummary product={p} />
          <label className="field mt-5">
            Rejection reason
            <input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Required when rejecting"
            />
          </label>
          <div className="action-group mt-5">
            <button
              className="btn"
              onClick={() => {
                const next = moderateListing(state, p.id, "Approved");
                if (next === state) {
                  toast.error(
                    "Only complete submitted listings can be approved. Sold parts cannot be republished.",
                  );
                  return;
                }
                setState(next);
                toast.success("Listing approved");
              }}
            >
              Approve listing
            </button>
            <button
              className="btn secondary"
              disabled={!reason.trim()}
              onClick={() => {
                setState((s) => moderateListing(s, p.id, "Rejected", reason));
                toast.success("Listing rejected");
              }}
            >
              Reject listing
            </button>
            <button
              className="btn ghost"
              onClick={() => setState((s) => moderateListing(s, p.id, "Unpublished"))}
            >
              Unpublish listing
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
