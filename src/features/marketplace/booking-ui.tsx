import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Check, Wrench, Clock, Phone, MapPin } from "lucide-react";
import { toast } from "sonner";
import { useDemo } from "./store";
import { activeUserId, canOperate } from "./operations";
import {
  serviceCategories,
  bookingError,
  submitBooking,
  canAcceptBooking,
  acceptBooking,
  declineBooking,
  advanceBooking,
  canCancelBooking,
  cancelBooking,
  type BookingInput,
} from "./enhancements";
import { Heading, Pick } from "./ui";
import { readPhotos, regions } from "./listing-ui";
import { MarketplaceImage } from "./media";
const steps = [
  "Select service",
  "Vehicle details",
  "The problem",
  "Your location",
  "Preferred time",
  "Review",
];
function emptyBooking(): BookingInput {
  return {
    id: `BK-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    service: serviceCategories[0]!,
    vehicle: { make: "", model: "", year: new Date().getFullYear(), engine: "" },
    registration: "",
    description: "",
    urgency: "Normal",
    instructions: "",
    location: "West Coast",
    area: "",
    landmark: "",
    phone: "",
    directions: "",
    timing: "Immediate assistance",
    date: "",
    time: "",
  };
}
export function BookMechanicPage() {
  const { state, setState } = useDemo();
  const [b, setB] = useState<BookingInput>(emptyBooking),
    [step, setStep] = useState(0),
    [error, setError] = useState(""),
    [done, setDone] = useState(false),
    [busy, setBusy] = useState(false);
  const [neighbourhood, setNeighbourhood] = useState("");
  const update = (values: Partial<BookingInput>) => {
    setB((p) => ({ ...p, ...values }));
    setError("");
  };
  const saved = state.vehicles.filter((v) => v.ownerId === activeUserId(state));
  function next() {
    if (!canOperate(state)) {
      setError("This account is suspended. Your booking was not submitted.");
      return;
    }
    let issue = "";
    if (
      step === 1 &&
      (!b.vehicle.make.trim() ||
        !b.vehicle.model.trim() ||
        b.vehicle.year < 1980 ||
        b.vehicle.year > new Date().getFullYear() + 1)
    )
      issue = "Enter a valid vehicle make, model and year.";
    if (step === 2 && b.description.trim().length < 10)
      issue = "Describe the problem in at least 10 characters.";
    if (step === 3 && (!b.area.trim() || !neighbourhood.trim() || !b.phone.trim()))
      issue = "Add an area, neighbourhood and contact number.";
    if (step === 4)
      issue = bookingError({
        ...b,
        description: b.description || "Mechanical service",
        location: `${b.location}, ${neighbourhood}`,
      });
    if (issue) {
      setError(issue);
      return;
    }
    if (step < 5) {
      setStep(step + 1);
      return;
    }
    const booking = { ...b, location: `${b.location}, ${neighbourhood}` };
    issue = bookingError(booking);
    if (issue) {
      setError(issue);
      return;
    }
    setState((s) => submitBooking(s, booking));
    setDone(true);
    toast.success("Your mechanic request was submitted");
  }
  if (!["Customer", "Mechanic"].includes(state.role))
    return (
      <div className="empty">
        <h2>Request mechanical assistance</h2>
        <p>Use a vehicle owner or mechanic demo account.</p>
        <Link className="btn mt-5" to="/account">
          Your account
        </Link>
      </div>
    );
  if (done)
    return (
      <div className="success-panel panel">
        <span className="success-orb">
          <Check />
        </span>
        <h1>Help starts with a request.</h1>
        <p>
          Booking reference <strong>{b.id}</strong>
        </p>
        <p className="muted">
          Awaiting a mechanic. No dispatch, tracking or arrival time is guaranteed in this
          demonstration.
        </p>
        <Link to="/bookings" className="btn">
          View my bookings
        </Link>
      </div>
    );
  return (
    <>
      <Heading
        title="Book a mechanic"
        description="Tell us what your vehicle needs. Connect with local expertise."
      />
      <div className="workflow-layout">
        <aside className="workflow-steps">
          <span className="eyebrow">MECHANICAL ASSISTANCE</span>
          {steps.map((label, i) => (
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
          <div className="notice">
            <Wrench size={22} />
            <p>Simulated requests only. In an emergency, seek real assistance directly.</p>
          </div>
        </aside>
        <section className="panel workflow-form">
          <div className="row">
            <h2>{steps[step]}</h2>
            <span className="muted text-sm">Step {step + 1} of 6</span>
          </div>
          <div className="step-progress">
            <i style={{ width: `${((step + 1) / 6) * 100}%` }} />
          </div>
          {step === 0 && (
            <div className="service-grid">
              {serviceCategories.map((service) => (
                <button
                  key={service}
                  className={b.service === service ? "selected" : ""}
                  onClick={() => update({ service })}
                >
                  <Wrench size={20} />
                  <span>{service}</span>
                  {b.service === service && <Check size={17} />}
                </button>
              ))}
            </div>
          )}
          {step === 1 && (
            <>
              <div className="action-group mb-5">
                {saved.map((v) => (
                  <button key={v.id} className="chip" onClick={() => update({ vehicle: v })}>
                    {v.make} {v.model} {v.year}
                  </button>
                ))}
              </div>
              <div className="form-grid">
                <label className="field">
                  Vehicle make
                  <input
                    value={b.vehicle.make}
                    onChange={(e) => update({ vehicle: { ...b.vehicle, make: e.target.value } })}
                    placeholder="Toyota"
                  />
                </label>
                <label className="field">
                  Vehicle model
                  <input
                    value={b.vehicle.model}
                    onChange={(e) => update({ vehicle: { ...b.vehicle, model: e.target.value } })}
                    placeholder="Corolla"
                  />
                </label>
                <label className="field">
                  Vehicle year
                  <input
                    type="number"
                    value={b.vehicle.year}
                    onChange={(e) =>
                      update({ vehicle: { ...b.vehicle, year: Number(e.target.value) } })
                    }
                  />
                </label>
                <label className="field">
                  Registration number (optional)
                  <input
                    value={b.registration}
                    onChange={(e) => update({ registration: e.target.value })}
                  />
                </label>
                <label className="field">
                  Engine information (optional)
                  <input
                    value={b.vehicle.engine}
                    onChange={(e) => update({ vehicle: { ...b.vehicle, engine: e.target.value } })}
                  />
                </label>
              </div>
            </>
          )}
          {step === 2 && (
            <div className="stack">
              <label className="field">
                Problem description
                <textarea
                  rows={5}
                  value={b.description}
                  onChange={(e) => update({ description: e.target.value })}
                  placeholder="What happened? What symptoms do you notice?"
                />
              </label>
              <label className="field">
                Urgency
                <Pick
                  label="Booking urgency"
                  value={b.urgency}
                  options={["Emergency", "Urgent", "Normal"]}
                  onChange={(urgency) => update({ urgency })}
                />
              </label>
              <label className="field">
                Problem photograph (optional; not saved yet)
                <input
                  type="file"
                  aria-label="Problem photograph"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={busy}
                  onChange={async (e) => {
                    setBusy(true);
                    try {
                      const photos = await readPhotos(e.target.files);
                      if (photos[0]) update({ image: photos[0] });
                    } catch (err) {
                      setError(err instanceof Error ? err.message : "Unable to load image.");
                    } finally {
                      setBusy(false);
                    }
                  }}
                />
              </label>
              {b.image && (
                <div className="photo-grid">
                  <MarketplaceImage src={b.image} alt="Vehicle problem preview" />
                  <button className="btn ghost" onClick={() => setB(({ image, ...rest }) => rest)}>
                    Remove photograph
                  </button>
                </div>
              )}
              <label className="field">
                Additional instructions (optional)
                <textarea
                  value={b.instructions}
                  onChange={(e) => update({ instructions: e.target.value })}
                />
              </label>
            </div>
          )}
          {step === 3 && (
            <div className="form-grid">
              <label className="field">
                Region
                <Pick
                  label="Booking region"
                  value={b.location}
                  options={regions}
                  onChange={(location) => update({ location })}
                />
              </label>
              <label className="field">
                Area
                <input
                  value={b.area}
                  onChange={(e) => update({ area: e.target.value })}
                  placeholder="Serekunda"
                />
              </label>
              <label className="field">
                Neighbourhood
                <input value={neighbourhood} onChange={(e) => setNeighbourhood(e.target.value)} />
              </label>
              <label className="field">
                Nearby landmark
                <input value={b.landmark} onChange={(e) => update({ landmark: e.target.value })} />
              </label>
              <label className="field">
                Contact number
                <input
                  type="tel"
                  placeholder="+220 765 4321"
                  value={b.phone}
                  onChange={(e) => update({ phone: e.target.value })}
                />
              </label>
              <label className="field full">
                Additional directions
                <textarea
                  value={b.directions}
                  onChange={(e) => update({ directions: e.target.value })}
                />
              </label>
            </div>
          )}
          {step === 4 && (
            <div className="stack">
              <Pick
                label="Preferred assistance time"
                value={b.timing}
                options={["Immediate assistance", "Scheduled assistance"]}
                onChange={(timing) => update({ timing })}
              />
              {b.timing === "Scheduled assistance" && (
                <div className="form-grid">
                  <label className="field">
                    Preferred date
                    <input
                      type="date"
                      min={new Date().toISOString().slice(0, 10)}
                      value={b.date}
                      onChange={(e) => update({ date: e.target.value })}
                    />
                  </label>
                  <label className="field">
                    Preferred time
                    <input
                      type="time"
                      value={b.time}
                      onChange={(e) => update({ time: e.target.value })}
                    />
                  </label>
                </div>
              )}
              <p className="notice">
                Preferred times are requests, not confirmed appointments. A mechanic must accept
                your request.
              </p>
            </div>
          )}
          {step === 5 && (
            <div className="listing-summary">
              <h3>{b.service}</h3>
              <span className="badge">{b.urgency}</span>
              <p>{b.description}</p>
              {b.image && (
                <div className="photo-grid">
                  <MarketplaceImage src={b.image} alt="Problem photograph" />
                </div>
              )}
              <dl>
                <dt>Vehicle</dt>
                <dd>
                  {b.vehicle.make} {b.vehicle.model} {b.vehicle.year} · {b.vehicle.engine} ·{" "}
                  {b.registration}
                </dd>
                <dt>Location</dt>
                <dd>
                  {b.location}, {b.area}, {neighbourhood}
                  <br />
                  {b.landmark}
                  <br />
                  {b.directions}
                </dd>
                <dt>Contact</dt>
                <dd>{b.phone}</dd>
                <dt>Preferred time</dt>
                <dd>
                  {b.timing} {b.date} {b.time}
                </dd>
                <dt>Instructions</dt>
                <dd>{b.instructions || "None"}</dd>
              </dl>
            </div>
          )}
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="workflow-actions">
            <Link to="/bookings" className="text-link">
              My bookings
            </Link>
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
              <button className="btn" disabled={busy} onClick={next}>
                {step === 5 ? "Submit request" : "Continue"}
              </button>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
export function BookingsPage({ mechanic = false }: { mechanic?: boolean }) {
  const { state, setState } = useDemo();
  const id = activeUserId(state);
  const bookings = state.bookings.filter((b) =>
    mechanic ? b.mechanicId === id || canAcceptBooking(state, b) : b.customerId === id,
  );
  return (
    <>
      <Heading
        title={mechanic ? "Mechanic service requests" : "My bookings"}
        description="Customer and mechanic views share the same request record."
      >
        {mechanic ? (
          <label className="check-field">
            <input
              type="checkbox"
              checked={state.mechanicAvailability[id] !== false}
              onChange={(e) =>
                setState((s) => ({
                  ...s,
                  mechanicAvailability: { ...s.mechanicAvailability, [id]: e.target.checked },
                }))
              }
            />
            Available for requests
          </label>
        ) : (
          <Link to="/book-mechanic" className="btn">
            Book a mechanic
          </Link>
        )}
      </Heading>
      {bookings.length ? (
        <div className="stack">
          {bookings.map((b) => (
            <div className="panel booking-card" key={b.id}>
              <div className="row">
                <div>
                  <span className="eyebrow">{b.id}</span>
                  <h2 className="mt-3">{b.service}</h2>
                </div>
                <span className={`badge ${b.status === "Completed" ? "green" : ""}`}>
                  {b.status}
                </span>
              </div>
              <p className="muted mt-3">
                {b.vehicle.make} {b.vehicle.model} {b.vehicle.year} · {b.urgency}
              </p>
              <p className="mt-3">{b.description}</p>
              <div className="booking-meta">
                <span>
                  <MapPin size={16} />
                  {b.location}, {b.area} · {b.landmark}
                </span>
                <span>
                  <Clock size={16} />
                  {b.timing} {b.date} {b.time}
                </span>
                <span>
                  <Phone size={16} />
                  {b.phone}
                </span>
              </div>
              <p className="muted text-sm">
                {b.directions} {b.instructions}
              </p>
              {b.image && (
                <div className="photo-grid">
                  <MarketplaceImage src={b.image} alt="Vehicle problem" />
                </div>
              )}
              <p className="mt-3">
                <strong>{mechanic ? "Customer" : "Assigned mechanic"}:</strong>{" "}
                {mechanic
                  ? b.customerName
                  : b.mechanicId
                    ? (state.users.find((u) => u.id === b.mechanicId)?.name ?? "Mechanic")
                    : "Awaiting acceptance"}
              </p>
              <details className="mt-3">
                <summary>Service history</summary>
                <ol className="history-list">
                  {b.history.map((h, i) => (
                    <li key={i}>
                      <strong>{h.status}</strong>
                      <small>{new Date(h.date).toLocaleString()}</small>
                    </li>
                  ))}
                </ol>
              </details>
              <div className="action-group mt-5">
                {mechanic && canAcceptBooking(state, b) && (
                  <>
                    <button className="btn" onClick={() => setState((s) => acceptBooking(s, b.id))}>
                      Accept request
                    </button>
                    <button
                      className="btn secondary"
                      onClick={() => setState((s) => declineBooking(s, b.id))}
                    >
                      Decline request
                    </button>
                  </>
                )}
                {mechanic &&
                  b.mechanicId === id &&
                  !["Completed", "Cancelled"].includes(b.status) && (
                    <button
                      className="btn"
                      onClick={() => setState((s) => advanceBooking(s, b.id))}
                    >
                      Update service progress
                    </button>
                  )}
                {!mechanic && canCancelBooking(state, b) && (
                  <button
                    className="btn secondary"
                    onClick={() => setState((s) => cancelBooking(s, b.id))}
                  >
                    Cancel booking
                  </button>
                )}
                <button
                  className="btn ghost"
                  onClick={() => toast.info("Simulated contact only. No call or message was sent.")}
                >
                  Contact {mechanic ? "customer" : "mechanic"}
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty">
          <Wrench size={36} className="mx-auto" />
          <h2>{mechanic ? "No requests available" : "No bookings yet"}</h2>
          <p>
            {mechanic
              ? "Available requests will appear here."
              : "Request local mechanical assistance when you need it."}
          </p>
        </div>
      )}
    </>
  );
}
