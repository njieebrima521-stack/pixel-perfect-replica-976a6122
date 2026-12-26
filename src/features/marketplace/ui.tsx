import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  Car,
  Plus,
  Check,
  Heart,
  Star,
  Minus,
  Settings2,
  CircleGauge,
  Zap,
  Disc,
  Wind,
  Layers,
  Lightbulb,
  Wrench,
  Thermometer,
  Sparkles,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { incompleteCompatibility, vehicleModels } from "./vehicle-search";
import { useDemo } from "./store";
import { MarketplaceImage } from "./media";
import { publicProduct, canOperate, activeUserId } from "./operations";
import { money, compatible, type Product, type Vehicle } from "./data";
export const categoryIcons = [
  Settings2,
  Disc,
  Wind,
  Zap,
  Layers,
  Thermometer,
  CircleGauge,
  Car,
  Wrench,
  Lightbulb,
];
export function Pick({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (s: string) => void;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label}>
        <SelectValue placeholder={label} />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem value={o} key={o}>
            {o}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
export function Heading({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {children}
    </div>
  );
}
export function Section({
  title,
  to,
  children,
}: {
  title: string;
  to?: "/search" | "/sellers" | "/categories";
  children: ReactNode;
}) {
  return (
    <section className="section">
      <div className="section-head">
        <h2>{title}</h2>
        {to && (
          <Link to={to} className="text-link">
            View all
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}
export function SaveButton({ product: p }: { product: Product }) {
  const { state, setState } = useDemo();
  const saved = state.saved?.includes(p.id) ?? false;
  return (
    <button
      type="button"
      className={`heart ${saved ? "on" : ""}`}
      aria-label={saved ? `Remove ${p.name} from saved` : `Save ${p.name}`}
      aria-pressed={saved}
      onClick={() =>
        setState((s) => ({
          ...s,
          saved: s.saved?.includes(p.id)
            ? s.saved.filter((id) => id !== p.id)
            : [...(s.saved ?? []), p.id],
        }))
      }
    >
      <Heart size={18} fill={saved ? "currentColor" : "none"} />
    </button>
  );
}
export function Rating({ seller }: { seller: string }) {
  const { state } = useDemo();
  const rating = state.dealers.find((d) => d.name === seller)?.rating;
  if (!rating) return null;
  return (
    <span className="rating" title={`${seller} is rated ${rating} out of 5`}>
      <Star size={14} fill="currentColor" aria-hidden="true" />
      <span className="sr-only">Dealer rating </span>
      {rating}
    </span>
  );
}
export function ProductCard({ product: p }: { product: Product }) {
  const { state, setState } = useDemo();
  const fits = state.vehicle ? compatible(p, state.vehicle) : false;
  return (
    <article className="product-card">
      <div className="tile">
        <Link className="product-image" to="/product/$id" params={{ id: p.id }}>
          <MarketplaceImage src={p.image} alt={p.name} width={1024} height={1024} loading="lazy" />
        </Link>
        <SaveButton product={p} />
        {p.stock === 0 ? (
          <span className="flag">Out of stock</span>
        ) : fits ? (
          <span className="flag fits">
            <Check size={12} /> Fits
          </span>
        ) : p.condition !== "New" ? (
          <span className="flag">{p.condition}</span>
        ) : null}
        <button
          className="add-btn"
          disabled={
            state.role === "Delivery" ||
            p.stock === 0 ||
            !publicProduct(state, p) ||
            !canOperate(state)
          }
          aria-label={`Add ${p.name} to cart`}
          onClick={() => {
            if (state.role === "Delivery" || !canOperate(state) || !publicProduct(state, p)) return;
            setState((s) => ({
              ...s,
              cart: { ...s.cart, [p.id]: Math.min((s.cart[p.id] ?? 0) + 1, p.stock) },
            }));
            toast.success(`${p.name} added to cart`);
          }}
        >
          <Plus size={18} />
        </button>
      </div>
      <Link to="/product/$id" params={{ id: p.id }} className="product-info">
        <span className="product-category">{p.category}</span>
        <h3>{p.name}</h3>
        <p className="product-part">{p.part || "Part number not supplied"}</p>
        <p className="product-compatibility">
          {p.make || "Make not supplied"} {p.model} {p.from && p.to ? `· ${p.from}–${p.to}` : ""}
        </p>
        {incompleteCompatibility(p) && (
          <p className="compatibility-note">Confirm compatibility with the seller.</p>
        )}
        <p className={`product-stock ${p.stock === 0 ? "stock-empty" : ""}`}>
          {p.stock > 0 ? `${p.stock} in stock` : "Out of stock"}
        </p>
        <div>
          <span className="price">{money(p.price)}</span>
          <Rating seller={p.seller} />
        </div>
        <p className="product-seller">
          {p.sellerId ? <UserRound size={12} /> : <ShieldCheck size={12} />}
          <span>{p.seller}</span>
        </p>
        <p className="product-type">{p.sellerType ?? "Verified Dealer"}</p>
      </Link>
    </article>
  );
}
export function Quantity({
  value,
  max,
  onChange,
}: {
  value: number;
  max: number;
  onChange: (n: number) => void;
}) {
  return (
    <div className="qty">
      <button
        aria-label="Decrease quantity"
        disabled={value <= 1}
        onClick={() => onChange(value - 1)}
      >
        <Minus size={12} />
      </button>
      <span>{value}</span>
      <button
        aria-label="Increase quantity"
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
      >
        <Plus size={12} />
      </button>
    </div>
  );
}
export function VehicleDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, setState } = useDemo();
  const [make, setMake] = useState(state.vehicle?.make ?? "Toyota");
  const [model, setModel] = useState(state.vehicle?.model ?? "Hilux");
  const [year, setYear] = useState(String(state.vehicle?.year ?? 2020));
  const [engine, setEngine] = useState(state.vehicle?.engine ?? "2.8L Diesel");
  const models = vehicleModels;
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Find parts that fit your vehicle</DialogTitle>
          <DialogDescription>
            Choose your vehicle specification to see matching spare parts.
          </DialogDescription>
        </DialogHeader>
        <div className="form-grid">
          <label className="field">
            Make
            <Pick
              label="Vehicle make"
              value={make}
              options={Object.keys(models)}
              onChange={(v) => {
                setMake(v);
                setModel(models[v]?.[0] ?? "");
              }}
            />
          </label>
          <label className="field">
            Model
            <Pick
              label="Vehicle model"
              value={model}
              options={models[make] ?? []}
              onChange={setModel}
            />
          </label>
          <label className="field">
            Year
            <Pick
              label="Vehicle year"
              value={year}
              options={Array.from({ length: 15 }, (_, i) => String(2026 - i))}
              onChange={setYear}
            />
          </label>
          <label className="field">
            Engine
            <Pick
              label="Vehicle engine"
              value={engine}
              options={["2.8L Diesel", "2.5L Diesel", "2.0L Petrol", "1.8L Petrol"]}
              onChange={setEngine}
            />
          </label>
        </div>
        <button
          className="btn"
          onClick={() => {
            const vehicle: Vehicle = {
              id: `vehicle-${activeUserId(state)}-${make}-${model}-${year}`,
              ownerId: activeUserId(state),
              make,
              model,
              year: Number(year),
              engine,
            };
            setState((s) => ({
              ...s,
              vehicle,
              vehicles: [
                ...s.vehicles.filter(
                  (v) =>
                    !(
                      v.ownerId === activeUserId(state) &&
                      v.make === make &&
                      v.model === model &&
                      v.year === Number(year)
                    ),
                ),
                vehicle,
              ],
            }));
            onClose();
            toast.success("Vehicle saved. Compatibility filtering is ready.");
          }}
        >
          Save vehicle
        </button>
      </DialogContent>
    </Dialog>
  );
}
export function Confirm({
  open,
  title,
  description,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  description: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <div className="action-group">
          <button className="btn secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn"
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            Confirm action
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
