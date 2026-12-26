import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Eye, EyeOff, Car, Wrench, ShieldCheck, Check, LogOut } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
import { useDemo } from "./store";
import {
  passwordVerifier,
  normalizePhone,
  registerAccount,
  signInAccount,
  switchDemoRole,
} from "./enhancements";
import { Heading, Pick } from "./ui";
import { MarketplaceImage } from "./media";
import engine from "@/assets/depaneh-engine.webp.asset.json";
import mechanic from "@/assets/depaneh-mechanic.webp.asset.json";
const slides = [
  {
    tag: "WELCOME TO DEPANEH",
    title: "Your Vehicle Deserves the Right Parts.",
    description:
      "Discover a smarter way to find and purchase automotive spare parts from trusted dealers and individual sellers.",
    image: engine.url,
    Icon: Car,
  },
  {
    tag: "THE PERFECT FIT",
    title: "Find Exactly What Your Vehicle Needs.",
    description:
      "Explore automotive categories, search for compatible components and discover available spare parts.",
    image: engine.url,
    Icon: Wrench,
  },
  {
    tag: "YOUR LOCAL MARKETPLACE",
    title: "Compare. Choose. Purchase.",
    description:
      "Compare offers, explore individual sellers and connect with trusted spare-parts dealers.",
    image: mechanic.url,
    Icon: ShieldCheck,
  },
  {
    tag: "HELP WHEN YOU NEED IT",
    title: "More Than Just Spare Parts.",
    description:
      "Find available mechanics and request professional assistance whenever your vehicle needs attention.",
    image: mechanic.url,
    Icon: Wrench,
  },
];
export function Onboarding() {
  const { ready, state, onboardingOpen, closeOnboarding } = useDemo();
  const [step, setStep] = useState(0);
  const slide = slides[step]!;
  return (
    <Dialog
      open={ready && (!state.onboardingComplete || onboardingOpen)}
      onOpenChange={(open) => {
        if (!open) closeOnboarding();
      }}
    >
      <DialogContent className="onboarding">
        <div className="onboarding-art">
          <span className="brand">
            <span className="brand-mark">D</span>DEPANEH
          </span>
          <MarketplaceImage
            src={slide.image}
            alt="Automotive parts and mechanical expertise"
            fetchPriority="high"
          />
          <span className="onboarding-caption">
            <slide.Icon size={18} />
            Made for every journey in The Gambia.
          </span>
        </div>
        <div className="onboarding-copy" key={step}>
          <span className="eyebrow">{slide.tag}</span>
          <DialogTitle>{slide.title}</DialogTitle>
          <DialogDescription>{slide.description}</DialogDescription>
          <div className="onboarding-dots" aria-label={`Step ${step + 1} of 4`}>
            {slides.map((_, i) => (
              <span key={i} className={i === step ? "active" : ""} />
            ))}
          </div>
          <div className="row">
            <button className="btn ghost" onClick={closeOnboarding}>
              Skip
            </button>
            <div className="action-group">
              <button
                className="btn secondary"
                disabled={step === 0}
                onClick={() => setStep(step - 1)}
              >
                Back
              </button>
              <button
                className="btn"
                onClick={() => {
                  if (step < 3) setStep(step + 1);
                  else closeOnboarding();
                }}
              >
                {step === 3 ? "Get Started" : "Next"}
                <ArrowRight size={17} />
              </button>
            </div>
          </div>
          <p className="muted text-xs mt-5">Interactive demonstration · no real transactions</p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
export function AuthPage() {
  const { state, setState } = useDemo();
  const nav = useNavigate();
  const [mode, setMode] = useState<"login" | "register">("register"),
    [role, setRole] = useState<"Customer" | "Mechanic" | "Dealer">("Customer");
  const [name, setName] = useState(""),
    [phone, setPhone] = useState(""),
    [password, setPassword] = useState(""),
    [confirm, setConfirm] = useState(""),
    [show, setShow] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [business, setBusiness] = useState(""),
    [location, setLocation] = useState(""),
    [description, setDescription] = useState(""),
    [specialization, setSpecialization] = useState("General spare parts");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const normalized = normalizePhone(phone);
    if (!normalized) {
      setError("Enter a valid seven-digit Gambian phone number, with or without +220.");
      return;
    }
    if (password.length < 8 || (mode === "register" && (!name.trim() || password !== confirm))) {
      setError("Enter your full name and matching passwords of at least 8 characters.");
      return;
    }
    if (mode === "register" && role === "Dealer" && (!business.trim() || !location.trim())) {
      setError("Enter your business name and location.");
      return;
    }
    setBusy(true);
    try {
      if (mode === "login") {
        const account = state.accounts.find((a) => a.phone === normalized);
        if (!account || (await passwordVerifier(password, account.salt)) !== account.passwordHash) {
          setError("The phone number or password is incorrect.");
          return;
        }
        if (state.users.find((u) => u.id === account.id)?.status === "Suspended") {
          setError("This prototype account is suspended.");
          return;
        }
        setState((s) => signInAccount(s, account));
      } else {
        if (state.accounts.some((a) => a.phone === normalized)) {
          setError("This phone number is already registered. Sign in instead.");
          return;
        }
        const id = `account-${crypto.randomUUID().slice(0, 8)}`,
          salt = crypto.randomUUID();
        const passwordHash = await passwordVerifier(password, salt);
        setState((s) =>
          registerAccount(
            s,
            {
              id,
              name: name.trim(),
              phone: normalized,
              role,
              salt,
              passwordHash,
              ...(role === "Dealer" ? { dealerId: `dealer-${id}` } : {}),
            },
            role === "Dealer"
              ? {
                  name: business.trim(),
                  location: location.trim(),
                  description: `${description} · ${specialization}`,
                }
              : undefined,
          ),
        );
      }
      setPassword("");
      setConfirm("");
      toast.success(
        mode === "login"
          ? "Signed in to your prototype account"
          : "Your prototype account is ready",
      );
      nav({ to: "/account" });
    } catch {
      setError("Unable to open the account. Please try again in a supported browser.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth-layout">
      <div className="auth-intro">
        <span className="eyebrow">YOUR AUTOMOTIVE COMMUNITY</span>
        <h1>
          The right part.
          <br />
          The right people.
        </h1>
        <p>Join mechanics, vehicle owners and parts dealers across The Gambia.</p>
        <div className="auth-benefits">
          <span>
            <Check />
            Find compatible spare parts
          </span>
          <span>
            <Check />
            Sell the parts you own
          </span>
          <span>
            <Check />
            Request mechanical assistance
          </span>
        </div>
        <div className="notice">
          <ShieldCheck size={23} />
          <p>
            This is simulated sign-in, not production security. Accounts stay in this browser. Never
            use a real password here.
          </p>
        </div>
      </div>
      <form className="panel auth-form" onSubmit={submit}>
        <div className="auth-tabs">
          <button
            type="button"
            className={mode === "register" ? "active" : ""}
            onClick={() => {
              setMode("register");
              setError("");
            }}
          >
            Create account
          </button>
          <button
            type="button"
            className={mode === "login" ? "active" : ""}
            onClick={() => {
              setMode("login");
              setError("");
            }}
          >
            Sign in
          </button>
        </div>
        <h2>{mode === "register" ? "Welcome to DEPANEH" : "Welcome back"}</h2>
        <p className="muted mt-3 mb-5">Your phone number is all you need. No email required.</p>
        <div className="stack">
          {mode === "register" && (
            <>
              <label className="field">
                I am a
                <Pick
                  label="Account role"
                  value={role === "Customer" ? "Vehicle Owner" : role}
                  options={["Vehicle Owner", "Mechanic", "Dealer"]}
                  onChange={(v) =>
                    setRole(v === "Vehicle Owner" ? "Customer" : (v as "Mechanic" | "Dealer"))
                  }
                />
              </label>
              <label className="field">
                Full name
                <input
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  maxLength={80}
                />
              </label>
            </>
          )}
          <label className="field">
            Phone number
            <input
              type="tel"
              autoComplete="tel"
              placeholder="+220 765 4321"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
          </label>
          {mode === "register" && role === "Dealer" && (
            <>
              <label className="field">
                Business name
                <input value={business} onChange={(e) => setBusiness(e.target.value)} required />
              </label>
              <label className="field">
                Business location
                <input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  required
                  placeholder="Serekunda, Kanifing"
                />
              </label>
              <label className="field">
                Business specialization
                <Pick
                  label="Business specialization"
                  value={specialization}
                  options={[
                    "General spare parts",
                    "Engine parts",
                    "Brakes and suspension",
                    "Electrical parts",
                    "Body parts",
                  ]}
                  onChange={setSpecialization}
                />
              </label>
              <label className="field">
                Business description (optional)
                <textarea value={description} onChange={(e) => setDescription(e.target.value)} />
              </label>
              <p className="notice">
                Dealer accounts require administrator verification before products become public.
              </p>
            </>
          )}
          <label className="field">
            Password
            <div className="password-field">
              <input
                type={show ? "text" : "password"}
                autoComplete={mode === "register" ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                required
              />
              <button
                type="button"
                aria-label={show ? "Hide password" : "Show password"}
                onClick={() => setShow(!show)}
              >
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </label>
          {mode === "register" && (
            <label className="field">
              Confirm password
              <input
                type={show ? "text" : "password"}
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                required
              />
            </label>
          )}
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button className="btn" disabled={busy}>
            {busy ? "Please wait…" : mode === "register" ? "Create prototype account" : "Sign in"}
          </button>
        </div>
        <Link className="text-link mt-5 block" to="/account">
          Explore with a demo account instead
        </Link>
      </form>
    </div>
  );
}
export function AccountExtras() {
  const { state, setState, openOnboarding } = useDemo();
  return (
    <div className="panel stack mb-6">
      <div className="row">
        <span>
          <strong>{state.profile.phone}</strong>
          <small className="muted block">Browser-only prototype account</small>
        </span>
        <Link to="/auth" className="btn secondary">
          Sign in / Register
        </Link>
      </div>
      <div className="account-shortcuts">
        <Link to="/my-listings">
          <Wrench />
          My listings
        </Link>
        <Link to="/bookings">
          <Car />
          My bookings
        </Link>
        <Link to="/book-mechanic">
          <Wrench />
          Book a mechanic
        </Link>
        <Link to="/search" search={{ saved: "yes" }}>
          Saved parts
        </Link>
      </div>
      <div className="row">
        <button className="text-link" onClick={openOnboarding}>
          Replay introduction
        </button>
        <button
          className="btn ghost"
          onClick={() => {
            setState((s) => switchDemoRole({ ...s, accountIds: {} }, "Customer"));
            toast.success("Signed out. Demo browsing is available.");
          }}
        >
          <LogOut size={15} />
          Log out
        </button>
      </div>
    </div>
  );
}
