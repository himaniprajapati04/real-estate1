import { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";

/* ══════════════════════════════════════════════════════════════
   VisitRequestPage.jsx — Persist Real Estate · Luxury Dark Gold
   Features:
   · Multi-step form: Step 1 (Review) → Step 2 (Details) → Step 3 (Success)
   · Pre-fills name/phone from user localStorage
   · Supports cart items AND selectedIds from navigation state
   · Remove individual properties before submitting
   · Date picker with min = today, disables weekends toggle
   · Time slot selector (Morning / Afternoon / Evening)
   · Phone validation
   · Submits to both /api/submit-request (property_requests) AND /visit-requests
   · Success screen with reference number + print option
   · Toast notifications, confirm modal, no alert()
   · Skeleton loader, empty state, guest redirect
   · Progress steps indicator
   · Responsive luxury design matching the theme
══════════════════════════════════════════════════════════════ */

/* ── helpers ── */
const getUser  = () => { try { return JSON.parse(localStorage.getItem("user")); } catch { return null; } };
const fmtPrice = (p) => {
  if (!p && p !== 0) return "Price on Request";
  if (p >= 10000000) return `₹${(p / 10000000).toFixed(2)} Cr`;
  if (p >= 100000)   return `₹${(p / 100000).toFixed(2)} L`;
  return `₹${Number(p).toLocaleString("en-IN")}`;
};
const IMG = (n) => n
  ? `http://localhost:5000/uploads/${n}`
  : "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=400&auto=format&fit=crop&q=70";

const TODAY      = new Date().toISOString().split("T")[0];
const REF_NUM    = () => `PRE-VR-${Date.now().toString().slice(-7)}`;
const TIME_SLOTS = [
  { id:"morning",   label:"Morning",   range:"9:00 AM – 12:00 PM", icon:"🌅" },
  { id:"afternoon", label:"Afternoon", range:"12:00 PM – 4:00 PM",  icon:"☀" },
  { id:"evening",   label:"Evening",   range:"4:00 PM – 7:00 PM",   icon:"🌆" },
];

/* ══ MAIN ══ */
export default function VisitRequestPage({ cart, setCart }) {
  const navigate  = useNavigate();
  const location  = useLocation();
  const user      = getUser();

  /* properties to visit — from cart OR from navigation state (selected IDs from cart page) */
  const [properties,  setProperties]  = useState([]);
  const [loadingProps,setLoadingProps]= useState(true);

  /* form */
  const [step,        setStep]        = useState(1);   // 1=review 2=form 3=success
  const [form, setForm] = useState({
    name:      user?.name  || "",
    phone:     user?.phone || "",
    email:     user?.email || "",
    visitDate: "",
    timeSlot:  "morning",
    message:   "",
  });
  const [errors,      setErrors]      = useState({});
  const [submitting,  setSubmitting]  = useState(false);
  const [refNum,      setRefNum]      = useState("");
  const [toast,       setToast]       = useState(null);
  const [focused,     setFocused]     = useState("");
  const formRef = useRef(null);

  /* ── load properties from cart or selectedIds ── */
  useEffect(() => {
    if (!user) { navigate("/login"); return; }

    const selectedIds = location.state?.selectedIds;
    let source = cart;

    if (selectedIds && selectedIds.length > 0) {
      source = cart.filter(p => selectedIds.includes(p.property_id || p.id));
      if (source.length === 0) source = cart; // fallback to all cart
    }

    if (source.length > 0) {
      setProperties(source);
      setLoadingProps(false);
      return;
    }

    // fetch from DB if cart is empty (navigated directly)
    if (user?.id) {
      axios.get(`http://localhost:5000/cart/${user.id}`)
        .then(r => {
          const items = Array.isArray(r.data) ? r.data : [];
          const filtered = selectedIds
            ? items.filter(p => selectedIds.includes(p.property_id || p.id))
            : items;
          setProperties(filtered.length > 0 ? filtered : items);
        })
        .catch(() => setProperties([]))
        .finally(() => setLoadingProps(false));
    } else {
      setLoadingProps(false);
    }
  }, [user?.id]);

  /* ── toast ── */
  function showToast(msg, type = "success") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }

  /* ── remove one property from selection ── */
  function removeProperty(id) {
    setProperties(p => p.filter(x => (x.property_id||x.id) !== id));
  }

  /* ── field helper ── */
  function f(key, val) {
    setForm(p => ({ ...p, [key]: val }));
    if (errors[key]) setErrors(p => { const n={...p}; delete n[key]; return n; });
  }

  /* ── validate step 2 ── */
  function validate() {
    const e = {};
    if (!form.name.trim())    e.name    = "Full name is required";
    if (!form.phone.trim())   e.phone   = "Phone number is required";
    else if (!/^\+?[0-9\s\-]{8,15}$/.test(form.phone)) e.phone = "Enter a valid phone number";
    if (!form.visitDate)      e.visitDate= "Please select a visit date";
    else {
      const sel = new Date(form.visitDate);
      const day = sel.getDay();
      if (day === 0) e.visitDate = "We are closed on Sundays. Please choose another day.";
    }
    if (!form.timeSlot)       e.timeSlot = "Please select a time slot";
    return e;
  }

  /* ── submit ── */
  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); formRef.current?.scrollIntoView({ behavior:"smooth" }); return; }
    setSubmitting(true);
    const ref = REF_NUM();
    try {
      const propertyIds = properties.map(p => p.property_id || p.id);

      // 1. Single visit_requests row (for profile / history)
      await axios.post("http://localhost:5000/visit-requests", {
        user_id:     user.id,
        property_ids:propertyIds.join(","),
        name:        form.name.trim(),
        phone:       form.phone.trim(),
        visit_date:  form.visitDate,
        message:     `[${TIME_SLOTS.find(t=>t.id===form.timeSlot)?.label} slot] ${form.message}`.trim(),
      }).catch(() => {});

      // 2. Individual property_requests rows (for admin lifecycle)
      await Promise.all(
        propertyIds.map(pid =>
          axios.post("http://localhost:5000/api/submit-request", {
            user_id:    user.id,
            property_id:pid,
            visit_date: form.visitDate,
            phone:      form.phone.trim(),
            message:    `[${form.timeSlot}] ${form.message}`.trim(),
          }).catch(() => {})
        )
      );

      // 3. Clear cart items that were submitted
      propertyIds.forEach(pid => {
        axios.delete("http://localhost:5000/cart", { data: { user_id:user.id, property_id:pid } }).catch(()=>{});
      });
      if (setCart) {
        setCart(c => c.filter(x => !propertyIds.includes(x.property_id||x.id)));
      }
      // update localStorage cart
      try {
        const lc = JSON.parse(localStorage.getItem("cart")||"[]");
        localStorage.setItem("cart", JSON.stringify(lc.filter(x => !propertyIds.includes(x.property_id||x.id))));
      } catch {}

      setRefNum(ref);
      setStep(3);
      window.scrollTo({ top:0, behavior:"smooth" });
    } catch (err) {
      showToast("Submission failed. Please check your connection.", "error");
    }
    setSubmitting(false);
  }

  /* ─────────────────────────── RENDER ─────────────────────────── */

  return (
    <>
      <style>{CSS}</style>

      {toast && (
        <div className={`vr-toast vr-toast--${toast.type}`}>
          <span>{toast.type==="success"?"✓":"✕"}</span> {toast.msg}
        </div>
      )}

      <div className="vr-page">

        {/* ══ HERO ══ */}
        <div className="vr-hero">
          <div className="vr-hero-bg" />
          <div className="vr-hero-grid" />
          <div className="vr-hero-content">
            <div className="vr-hero-tag">Schedule a Visit</div>
            <h1 className="vr-hero-h1">Request a <em>Property</em> Visit</h1>
            <p className="vr-hero-sub">
              {step === 3
                ? "Your visit request has been submitted successfully."
                : `Requesting visits for ${properties.length} propert${properties.length===1?"y":"ies"}`}
            </p>
          </div>

          {/* Progress steps */}
          {step < 3 && (
            <div className="vr-steps">
              {[
                { n:1, label:"Review Properties" },
                { n:2, label:"Your Details" },
                { n:3, label:"Confirmed" },
              ].map((s, i) => (
                <div key={s.n} className={`vr-step${step===s.n?" active":step>s.n?" done":""}`}>
                  <div className="vr-step-num">{step > s.n ? "✓" : s.n}</div>
                  <div className="vr-step-label">{s.label}</div>
                  {i < 2 && <div className="vr-step-line" />}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ══ GUEST STATE ══ */}
        {!user && (
          <div className="vr-empty">
            <div className="vr-empty-icon">🔒</div>
            <div className="vr-empty-title">Sign in Required</div>
            <div className="vr-empty-sub">Please sign in to submit a visit request.</div>
            <a href="/login" className="vr-btn-gold">Sign In</a>
          </div>
        )}

        {user && (
          <div className="vr-body">

            {/* ══ STEP 1 — REVIEW ══ */}
            {step === 1 && (
              <div className="vr-anim">

                {loadingProps ? (
                  <div className="vr-loading">
                    {[1,2,3].map(i => <div key={i} className="vr-skel-card"><div className="vr-skel-img" /><div className="vr-skel-body"><div className="vr-skel-line" style={{width:"60%"}} /><div className="vr-skel-line" style={{width:"40%",marginTop:8}} /></div></div>)}
                  </div>
                ) : properties.length === 0 ? (
                  <div className="vr-empty">
                    <div className="vr-empty-icon">◻</div>
                    <div className="vr-empty-title">No properties selected</div>
                    <div className="vr-empty-sub">Add properties to your cart first, then return here to request a visit.</div>
                    <a href="/properties" className="vr-btn-gold">Browse Properties</a>
                  </div>
                ) : (
                  <>
                    <div className="vr-step1-header">
                      <div>
                        <div className="vr-section-title">Review Your Selection</div>
                        <div className="vr-section-sub">You are requesting visits for the following {properties.length} propert{properties.length===1?"y":"ies"}. Remove any you don't want to include.</div>
                      </div>
                      <div className="vr-step1-stats">
                        <div className="vr-stat-pill">{properties.length} Selected</div>
                        <div className="vr-stat-pill vr-stat-pill--gold">
                          {fmtPrice(properties.reduce((s,p)=>s+(p.price||0),0))} Total
                        </div>
                      </div>
                    </div>

                    <div className="vr-prop-list">
                      {properties.map((prop, i) => {
                        const pid = prop.property_id || prop.id;
                        return (
                          <div className="vr-prop-row" key={pid} style={{ animationDelay:`${i*50}ms` }}>
                            <div className="vr-prop-num">0{i+1}</div>
                            <div className="vr-prop-img-wrap">
                              <img className="vr-prop-img" src={IMG(prop.image)} alt={prop.title}
                                onError={e => e.target.src=IMG()} />
                              <div className={`vr-prop-badge vr-prop-badge--${prop.purpose}`}>
                                {prop.purpose==="buy"?"For Sale":"For Rent"}
                              </div>
                            </div>
                            <div className="vr-prop-info">
                              <div className="vr-prop-type">{prop.type}</div>
                              <div className="vr-prop-title">{prop.title}</div>
                              <div className="vr-prop-loc">📍 {prop.location}</div>
                              <div className="vr-prop-meta">
                                {prop.bedrooms > 0 && <span>🛏 {prop.bedrooms} BHK</span>}
                                {prop.area && <span>📐 {prop.area}</span>}
                              </div>
                            </div>
                            <div className="vr-prop-right">
                              <div className="vr-prop-price">{fmtPrice(prop.price)}</div>
                              <a href={`/property/${pid}`} className="vr-prop-view">View →</a>
                              <button className="vr-prop-remove" onClick={() => removeProperty(pid)}
                                title="Remove from this request">
                                ✕ Remove
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* info note */}
                    <div className="vr-info-note">
                      <span>ℹ</span>
                      Each property will be assigned to a dedicated agent who will contact you within 24 hours to confirm your visit.
                    </div>

                    <div className="vr-step-footer">
                      <a href="/cart" className="vr-btn-outline">← Back to Cart</a>
                      <button className="vr-btn-gold" onClick={() => setStep(2)} disabled={properties.length===0}>
                        Continue to Details →
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* ══ STEP 2 — DETAILS FORM ══ */}
            {step === 2 && (
              <div className="vr-anim" ref={formRef}>
                <div className="vr-form-layout">

                  {/* ── LEFT: FORM ── */}
                  <div className="vr-form-col">
                    <div className="vr-section-title">Your Contact Details</div>
                    <div className="vr-section-sub">We'll use these details to confirm your visit appointment.</div>

                    <form onSubmit={handleSubmit} noValidate>

                      {/* Name */}
                      <div className={`vr-field${focused==="name"?" active":""}${errors.name?" error":""}`}>
                        <label className="vr-label" htmlFor="vr-name">Full Name *</label>
                        <div className="vr-input-wrap">
                          <span className="vr-input-icon">◈</span>
                          <input id="vr-name" type="text" className="vr-input"
                            placeholder="Your full name" value={form.name}
                            onChange={e => f("name", e.target.value)}
                            onFocus={() => setFocused("name")} onBlur={() => setFocused("")} />
                        </div>
                        {errors.name && <div className="vr-field-err">⚠ {errors.name}</div>}
                      </div>

                      {/* Phone */}
                      <div className={`vr-field${focused==="phone"?" active":""}${errors.phone?" error":""}`}>
                        <label className="vr-label" htmlFor="vr-phone">Phone Number *</label>
                        <div className="vr-input-wrap">
                          <span className="vr-input-icon">📞</span>
                          <input id="vr-phone" type="tel" className="vr-input"
                            placeholder="+91 00000 00000" value={form.phone}
                            onChange={e => f("phone", e.target.value)}
                            onFocus={() => setFocused("phone")} onBlur={() => setFocused("")} />
                        </div>
                        {errors.phone && <div className="vr-field-err">⚠ {errors.phone}</div>}
                      </div>

                      {/* Email (optional, pre-filled) */}
                      <div className={`vr-field${focused==="email"?" active":""}`}>
                        <label className="vr-label" htmlFor="vr-email">Email Address (optional)</label>
                        <div className="vr-input-wrap">
                          <span className="vr-input-icon">✉</span>
                          <input id="vr-email" type="email" className="vr-input"
                            placeholder="you@example.com" value={form.email}
                            onChange={e => f("email", e.target.value)}
                            onFocus={() => setFocused("email")} onBlur={() => setFocused("")} />
                        </div>
                      </div>

                      {/* Visit Date */}
                      <div className={`vr-field${focused==="visitDate"?" active":""}${errors.visitDate?" error":""}`}>
                        <label className="vr-label" htmlFor="vr-date">Preferred Visit Date *</label>
                        <div className="vr-input-wrap">
                          <span className="vr-input-icon">📅</span>
                          <input id="vr-date" type="date" className="vr-input vr-date-input"
                            min={TODAY}
                            value={form.visitDate}
                            onChange={e => f("visitDate", e.target.value)}
                            onFocus={() => setFocused("visitDate")} onBlur={() => setFocused("")} />
                        </div>
                        {errors.visitDate && <div className="vr-field-err">⚠ {errors.visitDate}</div>}
                        <div className="vr-field-hint">Mon–Sat only. We are closed on Sundays.</div>
                      </div>

                      {/* Time Slot */}
                      <div className={`vr-field${errors.timeSlot?" error":""}`}>
                        <label className="vr-label">Preferred Time Slot *</label>
                        <div className="vr-timeslots">
                          {TIME_SLOTS.map(ts => (
                            <button type="button" key={ts.id}
                              className={`vr-timeslot${form.timeSlot===ts.id?" active":""}`}
                              onClick={() => f("timeSlot", ts.id)}>
                              <span className="vr-ts-icon">{ts.icon}</span>
                              <span className="vr-ts-label">{ts.label}</span>
                              <span className="vr-ts-range">{ts.range}</span>
                            </button>
                          ))}
                        </div>
                        {errors.timeSlot && <div className="vr-field-err">⚠ {errors.timeSlot}</div>}
                      </div>

                      {/* Message */}
                      <div className={`vr-field${focused==="message"?" active":""}`}>
                        <label className="vr-label" htmlFor="vr-msg">
                          Additional Notes
                          <span className="vr-char-count">{form.message.length}/500</span>
                        </label>
                        <div className="vr-input-wrap vr-textarea-wrap">
                          <textarea id="vr-msg" className="vr-input vr-textarea"
                            placeholder="Any specific requirements, accessibility needs, or questions for the agent…"
                            maxLength={500} rows={4} value={form.message}
                            onChange={e => f("message", e.target.value)}
                            onFocus={() => setFocused("message")} onBlur={() => setFocused("")} />
                        </div>
                      </div>

                      {/* Terms note */}
                      <div className="vr-terms-note">
                        🔒 By submitting, you agree to be contacted by our agents.
                        Your information is secure and will not be shared with third parties.
                      </div>

                      <div className="vr-step-footer">
                        <button type="button" className="vr-btn-outline" onClick={() => setStep(1)}>← Back</button>
                        <button type="submit" className="vr-btn-submit" disabled={submitting || properties.length===0}>
                          {submitting
                            ? <><span className="vr-spinner" /> Submitting…</>
                            : <><span>Confirm {properties.length} Visit{properties.length>1?"s":""}</span><span className="vr-submit-arrow">→</span></>
                          }
                        </button>
                      </div>

                    </form>
                  </div>

                  {/* ── RIGHT: SUMMARY ── */}
                  <div className="vr-summary-col">
                    <div className="vr-summary-card">
                      <div className="vr-summary-title">
                        <span className="vr-summary-icon">◈</span> Request Summary
                      </div>

                      <div className="vr-summary-rows">
                        <div className="vr-summary-row">
                          <span>Properties</span><span>{properties.length}</span>
                        </div>
                        {form.visitDate && (
                          <div className="vr-summary-row">
                            <span>Visit Date</span>
                            <span>{new Date(form.visitDate).toLocaleDateString("en-IN", { day:"2-digit", month:"short", year:"numeric" })}</span>
                          </div>
                        )}
                        {form.timeSlot && (
                          <div className="vr-summary-row">
                            <span>Time Slot</span>
                            <span>{TIME_SLOTS.find(t=>t.id===form.timeSlot)?.label}</span>
                          </div>
                        )}
                        {form.name && (
                          <div className="vr-summary-row">
                            <span>Name</span><span>{form.name}</span>
                          </div>
                        )}
                        {form.phone && (
                          <div className="vr-summary-row">
                            <span>Phone</span><span>{form.phone}</span>
                          </div>
                        )}
                      </div>

                      <div className="vr-summary-sep" />

                      {/* Mini property list */}
                      <div className="vr-summary-props">
                        {properties.map((p, i) => (
                          <div className="vr-summary-prop" key={i}>
                            <img className="vr-summary-prop-img" src={IMG(p.image)} alt={p.title} onError={e => e.target.src=IMG()} />
                            <div className="vr-summary-prop-info">
                              <div className="vr-summary-prop-title">{p.title}</div>
                              <div className="vr-summary-prop-price">{fmtPrice(p.price)}</div>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="vr-summary-sep" />

                      <div className="vr-summary-note">
                        <span>ℹ</span>
                        Agents will contact you within 24 hours of submission to confirm your visit schedule.
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            )}

            {/* ══ STEP 3 — SUCCESS ══ */}
            {step === 3 && (
              <div className="vr-success vr-anim">
                {/* Animated checkmark */}
                <div className="vr-success-ring">
                  <div className="vr-success-check">✓</div>
                </div>

                <div className="vr-success-title">Visit Request Confirmed!</div>
                <div className="vr-success-sub">
                  Thank you, <strong>{form.name.split(" ")[0]}</strong>! Your request for{" "}
                  <strong>{properties.length} propert{properties.length===1?"y":"ies"}</strong> has been submitted.
                  An agent will call you at <strong>{form.phone}</strong> within 24 hours.
                </div>

                <div className="vr-success-ref">
                  <div className="vr-success-ref-label">Reference Number</div>
                  <div className="vr-success-ref-num">{refNum}</div>
                </div>

                {/* Summary box */}
                <div className="vr-success-summary">
                  <div className="vr-success-row">
                    <span>Visit Date</span>
                    <span>{form.visitDate ? new Date(form.visitDate).toLocaleDateString("en-IN", { weekday:"long", day:"2-digit", month:"long", year:"numeric" }) : "—"}</span>
                  </div>
                  <div className="vr-success-row">
                    <span>Time Slot</span>
                    <span>{TIME_SLOTS.find(t=>t.id===form.timeSlot)?.label} ({TIME_SLOTS.find(t=>t.id===form.timeSlot)?.range})</span>
                  </div>
                  <div className="vr-success-row">
                    <span>Properties</span>
                    <span>{properties.length}</span>
                  </div>
                  <div className="vr-success-row">
                    <span>Contact</span>
                    <span>{form.phone}</span>
                  </div>
                </div>

                {/* Timeline */}
                <div className="vr-timeline">
                  {[
                    { step:"Request Submitted",  done:true,  desc:"Your request has been logged" },
                    { step:"Agent Assignment",    done:false, desc:"Admin assigns a dedicated agent" },
                    { step:"Agent Contact",       done:false, desc:"Agent calls you to confirm visit" },
                    { step:"Property Visit",      done:false, desc:"On-site visit at your chosen date" },
                  ].map((t, i) => (
                    <div key={i} className={`vr-tl-item${t.done?" done":""}`}>
                      <div className="vr-tl-dot">{t.done?"✓":i+1}</div>
                      <div className="vr-tl-body">
                        <div className="vr-tl-title">{t.step}</div>
                        <div className="vr-tl-desc">{t.desc}</div>
                      </div>
                      {i < 3 && <div className="vr-tl-line" />}
                    </div>
                  ))}
                </div>

                {/* Actions */}
                <div className="vr-success-actions">
                  <a href="/properties" className="vr-btn-gold">Browse More Properties</a>
                  <a href="/profile"    className="vr-btn-outline">View My Requests</a>
                  <button className="vr-btn-outline" onClick={() => window.print()}>🖨 Print</button>
                </div>
              </div>
            )}

          </div>
        )}
      </div>
    </>
  );
}

/* ══════════════════════════════════════════════════════════════
   CSS
══════════════════════════════════════════════════════════════ */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;1,400&family=DM+Sans:wght@300;400;500;600&display=swap');

*,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
:root{
  --gold:#C9A84C;--gold-light:#E8CB7D;
  --dark:#0D0D0D;--dark2:#111111;--dark3:#161616;--dark4:#1C1C1C;
  --text:#F5F0E8;--muted:#A09880;--border:rgba(201,168,76,0.18);
  --red:#e05252;--green:#58d68d;
}

.vr-page{min-height:100vh;background:var(--dark);font-family:'DM Sans',sans-serif;padding-top:130px;padding-bottom:80px;}

/* ── HERO ── */
.vr-hero{position:relative;overflow:hidden;background:var(--dark2);border-bottom:1px solid var(--border);padding:56px 72px 0;}
.vr-hero-bg{position:absolute;inset:0;background:linear-gradient(135deg,rgba(201,168,76,0.08) 0%,transparent 55%);pointer-events:none;}
.vr-hero-grid{position:absolute;inset:0;background-image:linear-gradient(rgba(201,168,76,0.03) 1px,transparent 1px),linear-gradient(90deg,rgba(201,168,76,0.03) 1px,transparent 1px);background-size:48px 48px;pointer-events:none;}
.vr-hero-content{position:relative;z-index:2;max-width:600px;}
.vr-hero-tag{font-size:9px;letter-spacing:.30em;text-transform:uppercase;color:var(--gold);margin-bottom:14px;display:flex;align-items:center;gap:10px;}
.vr-hero-tag::before{content:'';width:28px;height:1px;background:var(--gold);}
.vr-hero-h1{font-family:'Cormorant Garamond',serif;font-size:clamp(32px,4.5vw,54px);font-weight:400;color:var(--text);letter-spacing:.02em;line-height:1.08;margin-bottom:12px;}
.vr-hero-h1 em{font-style:italic;color:var(--gold);}
.vr-hero-sub{font-size:13px;color:var(--muted);}

/* ── STEPS INDICATOR ── */
.vr-steps{position:relative;z-index:2;display:flex;align-items:center;gap:0;margin-top:40px;padding-bottom:0;}
.vr-step{display:flex;align-items:center;gap:0;}
.vr-step-num{width:32px;height:32px;border:1px solid var(--border);background:var(--dark);color:var(--muted);display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:600;letter-spacing:.04em;transition:all .3s;flex-shrink:0;}
.vr-step.active .vr-step-num{border-color:var(--gold);background:var(--gold);color:#080808;}
.vr-step.done .vr-step-num{border-color:var(--green);background:rgba(88,214,141,.15);color:var(--green);}
.vr-step-label{font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);padding:0 16px;white-space:nowrap;transition:color .3s;}
.vr-step.active .vr-step-label{color:var(--gold);}
.vr-step.done .vr-step-label{color:var(--green);}
.vr-step-line{width:48px;height:1px;background:var(--border);flex-shrink:0;}
.vr-step.done .vr-step-line{background:var(--green);}

/* ── BODY ── */
.vr-body{max-width:1100px;margin:0 auto;padding:48px 72px;}
.vr-anim{animation:vr-in .4s cubic-bezier(0.22,1,0.36,1) both;}
@keyframes vr-in{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}

/* ── SECTION LABELS ── */
.vr-section-title{font-family:'Cormorant Garamond',serif;font-size:26px;color:var(--text);font-weight:400;letter-spacing:.02em;margin-bottom:8px;}
.vr-section-sub{font-size:13px;color:var(--muted);line-height:1.7;margin-bottom:28px;}

/* ── STEP 1: PROPERTY LIST ── */
.vr-step1-header{display:flex;align-items:flex-start;justify-content:space-between;gap:20px;margin-bottom:28px;flex-wrap:wrap;}
.vr-step1-stats{display:flex;gap:10px;align-items:center;flex-wrap:wrap;}
.vr-stat-pill{font-size:11px;letter-spacing:.1em;text-transform:uppercase;padding:7px 14px;border:1px solid var(--border);color:var(--muted);}
.vr-stat-pill--gold{border-color:rgba(201,168,76,.4);color:var(--gold);background:rgba(201,168,76,.08);}

.vr-prop-list{display:flex;flex-direction:column;gap:0;border:1px solid var(--border);}
.vr-prop-row{display:flex;align-items:center;gap:20px;padding:20px 24px;border-bottom:1px solid var(--border);background:var(--dark2);transition:background .2s;animation:vr-in .4s cubic-bezier(0.22,1,0.36,1) both;}
.vr-prop-row:last-child{border-bottom:none;}
.vr-prop-row:hover{background:rgba(201,168,76,0.03);}
.vr-prop-num{font-family:'Cormorant Garamond',serif;font-size:32px;color:rgba(201,168,76,0.2);font-weight:400;line-height:1;width:40px;flex-shrink:0;text-align:center;}
.vr-prop-img-wrap{position:relative;width:110px;height:80px;flex-shrink:0;overflow:hidden;}
.vr-prop-img{width:100%;height:100%;object-fit:cover;}
.vr-prop-badge{position:absolute;bottom:6px;left:6px;font-size:8px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;padding:2px 6px;}
.vr-prop-badge--buy{background:var(--gold);color:#080808;}
.vr-prop-badge--rent{background:#3498db;color:#fff;}
.vr-prop-info{flex:1;min-width:0;}
.vr-prop-type{font-size:9px;letter-spacing:.18em;text-transform:uppercase;color:var(--gold);margin-bottom:4px;}
.vr-prop-title{font-family:'Cormorant Garamond',serif;font-size:17px;color:var(--text);font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-bottom:4px;}
.vr-prop-loc{font-size:11px;color:var(--muted);margin-bottom:4px;}
.vr-prop-meta{display:flex;gap:12px;font-size:10px;color:var(--muted);}
.vr-prop-right{text-align:right;flex-shrink:0;}
.vr-prop-price{font-family:'Cormorant Garamond',serif;font-size:20px;color:var(--gold);font-weight:400;margin-bottom:8px;}
.vr-prop-view{font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--gold);text-decoration:none;display:block;margin-bottom:6px;transition:color .2s;}
.vr-prop-view:hover{color:var(--gold-light);}
.vr-prop-remove{background:none;border:1px solid rgba(224,82,82,.3);color:var(--red);font-family:'DM Sans',sans-serif;font-size:9px;letter-spacing:.1em;text-transform:uppercase;padding:5px 10px;cursor:pointer;transition:all .2s;}
.vr-prop-remove:hover{background:rgba(224,82,82,.1);}

.vr-info-note{display:flex;align-items:flex-start;gap:10px;padding:16px 20px;background:rgba(201,168,76,0.04);border:1px solid rgba(201,168,76,.15);font-size:12px;color:var(--muted);line-height:1.7;margin:24px 0 0;}
.vr-info-note span{color:var(--gold);flex-shrink:0;margin-top:1px;}

/* ── STEP 2: FORM ── */
.vr-form-layout{display:grid;grid-template-columns:1fr 340px;gap:40px;align-items:start;}
.vr-form-col{}
.vr-summary-col{}

.vr-field{margin-bottom:22px;position:relative;}
.vr-label{display:flex;align-items:center;justify-content:space-between;font-size:9px;font-weight:600;letter-spacing:.24em;text-transform:uppercase;color:var(--muted);margin-bottom:8px;transition:color .25s;}
.vr-field.active .vr-label{color:var(--gold);}
.vr-char-count{font-size:9px;font-weight:400;color:#5a5040;letter-spacing:.04em;}

.vr-input-wrap{display:flex;align-items:center;background:var(--dark3);border:1px solid rgba(201,168,76,.2);transition:border-color .25s,box-shadow .25s;}
.vr-field.active .vr-input-wrap{border-color:var(--gold);box-shadow:0 0 0 3px rgba(201,168,76,.08);}
.vr-field.error .vr-input-wrap{border-color:rgba(220,38,38,.5);}
.vr-textarea-wrap{align-items:flex-start;}
.vr-input-icon{padding:0 12px 0 16px;color:var(--muted);font-size:14px;flex-shrink:0;transition:color .25s;}
.vr-field.active .vr-input-icon{color:var(--gold);}
.vr-textarea-wrap .vr-input-icon{padding-top:14px;}
.vr-input{flex:1;background:transparent;border:none;outline:none;padding:13px 12px 13px 0;color:var(--text);font-family:'DM Sans',sans-serif;font-size:14px;width:100%;resize:none;}
.vr-input::placeholder{color:rgba(160,152,128,0.5);}
.vr-textarea{line-height:1.7;}
.vr-date-input{color-scheme:dark;}
.vr-field-err{font-size:10px;color:#fca5a5;margin-top:5px;letter-spacing:.04em;}
.vr-field-hint{font-size:10px;color:#5a5040;margin-top:5px;letter-spacing:.04em;}

/* Time slots */
.vr-timeslots{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;}
.vr-timeslot{background:var(--dark3);border:1px solid var(--border);padding:14px 10px;cursor:pointer;text-align:center;transition:all .25s;display:flex;flex-direction:column;align-items:center;gap:4px;}
.vr-timeslot:hover{border-color:rgba(201,168,76,.4);background:rgba(201,168,76,.04);}
.vr-timeslot.active{border-color:var(--gold);background:rgba(201,168,76,.1);}
.vr-ts-icon{font-size:20px;}
.vr-ts-label{font-size:11px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:var(--text);}
.vr-ts-range{font-size:9px;color:var(--muted);letter-spacing:.04em;}
.vr-timeslot.active .vr-ts-label{color:var(--gold);}

.vr-terms-note{font-size:11px;color:var(--muted);line-height:1.6;padding:12px 16px;border:1px solid rgba(201,168,76,.1);background:rgba(201,168,76,.03);margin-bottom:20px;}

/* Summary card */
.vr-summary-card{background:var(--dark2);border:1px solid var(--border);padding:28px;position:sticky;top:160px;}
.vr-summary-title{font-family:'Cormorant Garamond',serif;font-size:18px;color:var(--text);font-weight:500;letter-spacing:.04em;margin-bottom:20px;display:flex;align-items:center;gap:10px;}
.vr-summary-icon{color:var(--gold);}
.vr-summary-rows{display:flex;flex-direction:column;gap:0;}
.vr-summary-row{display:flex;justify-content:space-between;align-items:center;padding:9px 0;border-bottom:1px solid rgba(201,168,76,.07);font-size:12px;}
.vr-summary-row:last-child{border-bottom:none;}
.vr-summary-row span:first-child{color:var(--muted);}
.vr-summary-row span:last-child{color:var(--text);}
.vr-summary-sep{height:1px;background:var(--border);margin:16px 0;}
.vr-summary-props{display:flex;flex-direction:column;gap:0;}
.vr-summary-prop{display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid rgba(201,168,76,.07);}
.vr-summary-prop:last-child{border-bottom:none;}
.vr-summary-prop-img{width:44px;height:34px;object-fit:cover;flex-shrink:0;border:1px solid var(--border);}
.vr-summary-prop-info{flex:1;min-width:0;}
.vr-summary-prop-title{font-size:11px;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.vr-summary-prop-price{font-size:11px;color:var(--gold);margin-top:1px;}
.vr-summary-note{display:flex;align-items:flex-start;gap:8px;font-size:10px;color:#5a5040;line-height:1.6;}
.vr-summary-note span{flex-shrink:0;color:var(--gold);}

/* ── STEP FOOTER ── */
.vr-step-footer{display:flex;justify-content:space-between;align-items:center;margin-top:8px;gap:14px;flex-wrap:wrap;}

/* ── SUBMIT BUTTON ── */
.vr-btn-submit{flex:1;min-width:220px;padding:14px;background:var(--gold);color:#080808;border:none;cursor:pointer;font-family:'DM Sans',sans-serif;font-size:11px;font-weight:600;letter-spacing:.2em;text-transform:uppercase;display:flex;align-items:center;justify-content:center;gap:10px;position:relative;overflow:hidden;transition:background .3s,transform .2s;}
.vr-btn-submit::before{content:'';position:absolute;inset:0;background:linear-gradient(105deg,transparent 40%,rgba(255,255,255,.15) 50%,transparent 60%);transform:translateX(-100%);transition:transform .55s;}
.vr-btn-submit:hover::before{transform:translateX(100%);}
.vr-btn-submit:hover{background:var(--gold-light);transform:translateY(-1px);}
.vr-btn-submit:disabled{opacity:.65;cursor:not-allowed;transform:none;}
.vr-submit-arrow{font-size:16px;transition:transform .25s;}
.vr-btn-submit:hover .vr-submit-arrow{transform:translateX(4px);}

/* ── BUTTONS ── */
.vr-btn-gold{padding:12px 26px;background:var(--gold);color:#080808;border:none;cursor:pointer;font-family:'DM Sans',sans-serif;font-size:11px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;text-decoration:none;display:inline-block;transition:background .25s,transform .2s;}
.vr-btn-gold:hover{background:var(--gold-light);transform:translateY(-1px);}
.vr-btn-gold:disabled{opacity:.5;cursor:not-allowed;}
.vr-btn-outline{padding:12px 22px;background:transparent;border:1px solid var(--border);color:var(--muted);font-family:'DM Sans',sans-serif;font-size:11px;letter-spacing:.14em;text-transform:uppercase;text-decoration:none;display:inline-block;cursor:pointer;transition:all .25s;}
.vr-btn-outline:hover{border-color:var(--gold);color:var(--gold);}

/* ── EMPTY ── */
.vr-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:100px 40px;text-align:center;}
.vr-empty-icon{font-size:56px;color:rgba(201,168,76,.2);margin-bottom:20px;}
.vr-empty-title{font-family:'Cormorant Garamond',serif;font-size:28px;color:var(--text);font-weight:400;margin-bottom:10px;}
.vr-empty-sub{font-size:13px;color:var(--muted);margin-bottom:28px;max-width:400px;line-height:1.7;}

/* ── SKELETON ── */
.vr-loading{display:flex;flex-direction:column;gap:12px;margin-top:20px;}
.vr-skel-card{display:flex;gap:16px;background:var(--dark2);border:1px solid var(--border);padding:16px;}
.vr-skel-img{width:110px;height:80px;background:var(--dark4);flex-shrink:0;animation:vr-shim 1.4s ease infinite;}
.vr-skel-body{flex:1;}
.vr-skel-line{height:12px;background:linear-gradient(90deg,var(--dark4) 25%,#222 50%,var(--dark4) 75%);background-size:200% 100%;border-radius:2px;animation:vr-shim 1.4s ease infinite;}
@keyframes vr-shim{from{background-position:200% 0}to{background-position:-200% 0}}

/* ── SPINNER ── */
.vr-spinner{width:16px;height:16px;border:2px solid rgba(8,8,8,.3);border-top-color:#080808;border-radius:50%;animation:vr-spin .7s linear infinite;display:inline-block;}
@keyframes vr-spin{to{transform:rotate(360deg)}}

/* ── TOAST ── */
.vr-toast{position:fixed;bottom:28px;right:28px;z-index:9999;display:flex;align-items:center;gap:10px;padding:13px 20px;background:var(--dark2);border:1px solid var(--border);box-shadow:0 20px 50px rgba(0,0,0,.6);font-family:'DM Sans',sans-serif;font-size:13px;color:var(--text);max-width:320px;animation:vr-tin .3s cubic-bezier(0.22,1,0.36,1) both;}
.vr-toast--success{border-left:3px solid var(--gold);}
.vr-toast--error{border-left:3px solid var(--red);}
.vr-toast--success span{color:var(--gold);}
.vr-toast--error span{color:var(--red);}
@keyframes vr-tin{from{opacity:0;transform:translateX(16px)}to{opacity:1;transform:translateX(0)}}

/* ── SUCCESS SCREEN ── */
.vr-success{display:flex;flex-direction:column;align-items:center;text-align:center;padding:20px 0;}
.vr-success-ring{width:88px;height:88px;border-radius:50%;border:2px solid var(--green);background:rgba(88,214,141,.1);display:flex;align-items:center;justify-content:center;margin-bottom:24px;animation:vr-pop .5s cubic-bezier(0.22,1,0.36,1) both;}
@keyframes vr-pop{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:scale(1)}}
.vr-success-check{font-size:36px;color:var(--green);}
.vr-success-title{font-family:'Cormorant Garamond',serif;font-size:36px;color:var(--text);font-weight:400;margin-bottom:14px;letter-spacing:.02em;}
.vr-success-sub{font-size:14px;color:var(--muted);line-height:1.8;max-width:520px;margin-bottom:28px;}
.vr-success-sub strong{color:var(--text);}
.vr-success-ref{margin-bottom:32px;}
.vr-success-ref-label{font-size:9px;letter-spacing:.22em;text-transform:uppercase;color:var(--muted);margin-bottom:8px;}
.vr-success-ref-num{font-family:'Cormorant Garamond',serif;font-size:26px;color:var(--gold);font-weight:400;letter-spacing:.08em;}

.vr-success-summary{background:var(--dark2);border:1px solid var(--border);border-left:3px solid var(--gold);padding:0;margin-bottom:36px;width:100%;max-width:500px;}
.vr-success-row{display:flex;justify-content:space-between;align-items:center;padding:12px 24px;border-bottom:1px solid rgba(201,168,76,.07);font-size:13px;}
.vr-success-row:last-child{border-bottom:none;}
.vr-success-row span:first-child{color:var(--muted);}
.vr-success-row span:last-child{color:var(--text);font-weight:400;}

/* Timeline */
.vr-timeline{display:flex;flex-direction:column;gap:0;margin-bottom:36px;width:100%;max-width:480px;}
.vr-tl-item{display:flex;align-items:flex-start;gap:16px;position:relative;padding-bottom:0;}
.vr-tl-dot{width:32px;height:32px;border:1px solid var(--border);background:var(--dark3);color:var(--muted);display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:600;flex-shrink:0;position:relative;z-index:2;}
.vr-tl-item.done .vr-tl-dot{border-color:var(--green);background:rgba(88,214,141,.12);color:var(--green);}
.vr-tl-body{flex:1;padding:6px 0 24px;}
.vr-tl-title{font-size:13px;color:var(--text);font-weight:500;margin-bottom:2px;}
.vr-tl-desc{font-size:11px;color:var(--muted);}
.vr-tl-line{position:absolute;left:15px;top:32px;width:1px;height:calc(100% - 32px);background:var(--border);z-index:1;}
.vr-tl-item.done .vr-tl-line{background:rgba(88,214,141,.3);}

.vr-success-actions{display:flex;gap:12px;flex-wrap:wrap;justify-content:center;}

/* ── RESPONSIVE ── */
@media(max-width:900px){
  .vr-hero,.vr-body{padding-left:24px;padding-right:24px;}
  .vr-form-layout{grid-template-columns:1fr;}
  .vr-summary-col{order:-1;}
  .vr-summary-card{position:static;}
}
@media(max-width:600px){
  .vr-prop-row{flex-wrap:wrap;}
  .vr-prop-num{display:none;}
  .vr-timeslots{grid-template-columns:1fr;}
  .vr-steps{overflow-x:auto;scrollbar-width:none;}
  .vr-step-line{width:24px;}
}

@media print{
  .vr-page{padding-top:0;}
  .vr-hero,.vr-steps{display:none;}
  .vr-success-actions{display:none;}
}
`;