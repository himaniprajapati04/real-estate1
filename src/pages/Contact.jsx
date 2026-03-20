import { useState, useRef } from "react";
import axios from "axios";

/* ══════════════════════════════════════════════════════════════
   Contact.jsx — Persist Real Estate · Luxury Dark Gold Theme
   Features:
   · Full contact form → POST /contact (SMTP via nodemailer)
   · Auto-fills name/email/phone from localStorage user
   · Subject dropdown + message + inquiry type
   · Form validation
   · Office info, map embed placeholder, social links
   · FAQ accordion
   · Toast notifications
══════════════════════════════════════════════════════════════ */

const INQUIRY_TYPES = [
  "General Inquiry",
  "Property Buying",
  "Property Renting",
  "Property Selling",
  "Site Visit Request",
  "Investment Advice",
  "Partnership / Agent",
  "Complaint / Feedback",
];

const FAQS = [
  {
    q: "How do I schedule a property visit?",
    a: "You can schedule a visit by adding properties to your cart and using the 'Request Visit' feature, or by contacting us directly via this form with your preferred date and time.",
  },
  {
    q: "Is there a fee for using Persist Real Estate?",
    a: "Browsing and saving properties is completely free. Agent and brokerage fees apply only when a transaction is completed, as per industry standards.",
  },
  {
    q: "How long does it take to get a response?",
    a: "We respond to all inquiries within 24 business hours. For urgent matters, please call us directly at the number listed on this page.",
  },
  {
    q: "Can I list my property on Persist Real Estate?",
    a: "Absolutely! Register as a Seller through our signup page. Once approved, you can list and manage your properties from your seller dashboard.",
  },
  {
    q: "What documents are needed to buy a property?",
    a: "Typically you'll need proof of identity (Aadhaar/PAN), proof of address, income documents (salary slips / ITR), and bank statements. Our agents will guide you through the complete process.",
  },
  {
    q: "Do you cover properties outside India?",
    a: "Currently we focus on Indian real estate markets. We plan to expand internationally — subscribe to our newsletter to be notified.",
  },
];

const OFFICES = [
  {
    city: "Ahmedabad (HQ)",
    address: "12th Floor, Safal Profitaire, Corporate Road, Prahlad Nagar, Ahmedabad — 380015",
    phone: "+91 79 4000 1234",
    email: "ahmedabad@persistrealestate.com",
    hours: "Mon–Sat: 9:00 AM – 7:00 PM",
  },
  {
    city: "Surat",
    address: "306, Lal Darwaja Commercial Complex, Ring Road, Surat — 395003",
    phone: "+91 261 400 5678",
    email: "surat@persistrealestate.com",
    hours: "Mon–Sat: 9:00 AM – 6:00 PM",
  },
  {
    city: "Gandhinagar",
    address: "Sector 11, Near GIFT City, Gandhinagar — 382011",
    phone: "+91 79 4000 9012",
    email: "gandhinagar@persistrealestate.com",
    hours: "Mon–Fri: 9:30 AM – 6:00 PM",
  },
];

export default function Contact() {
  const user = (() => { try { return JSON.parse(localStorage.getItem("user")); } catch { return null; } })();

  const [form, setForm] = useState({
    name:    user?.name  || "",
    email:   user?.email || "",
    phone:   user?.phone || "",
    inquiry: INQUIRY_TYPES[0],
    subject: "",
    message: "",
  });
  const [errors,    setErrors]    = useState({});
  const [loading,   setLoading]   = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [toast,     setToast]     = useState(null);
  const [openFaq,   setOpenFaq]   = useState(null);
  const [focused,   setFocused]   = useState("");
  const formRef = useRef(null);

  /* ── toast ── */
  function showToast(msg, type = "success") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }

  /* ── validate ── */
  function validate() {
    const e = {};
    if (!form.name.trim())    e.name    = "Full name is required";
    if (!form.email.trim())   e.email   = "Email address is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Please enter a valid email";
    if (!form.phone.trim())   e.phone   = "Phone number is required";
    else if (!/^\+?[0-9\s\-]{8,15}$/.test(form.phone)) e.phone = "Enter a valid phone number";
    if (!form.subject.trim()) e.subject = "Please enter a subject";
    if (!form.message.trim()) e.message = "Message cannot be empty";
    else if (form.message.trim().length < 20) e.message = "Message must be at least 20 characters";
    return e;
  }

  /* ── submit ── */
  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    setErrors({});
    setLoading(true);
    try {
      const res = await axios.post("http://localhost:5000/contact", {
        name:    form.name.trim(),
        email:   form.email.trim(),
        phone:   form.phone.trim(),
        inquiry: form.inquiry,
        subject: form.subject.trim(),
        message: form.message.trim(),
      });
      if (res.data.success) {
        setSubmitted(true);
        showToast("Message sent! We'll get back to you within 24 hours.");
      } else {
        showToast(res.data.message || "Failed to send. Please try again.", "error");
      }
    } catch (err) {
      showToast(err.response?.data?.message || "Server error. Please try again.", "error");
    }
    setLoading(false);
  }

  function f(key, val) {
    setForm(p => ({ ...p, [key]: val }));
    if (errors[key]) setErrors(p => { const n = { ...p }; delete n[key]; return n; });
  }

  return (
    <>
      <style>{CSS}</style>

      {/* Toast */}
      {toast && (
        <div className={`ct-toast ct-toast--${toast.type}`}>
          <span>{toast.type === "success" ? "✓" : "✕"}</span> {toast.msg}
        </div>
      )}

      <div className="ct-page">

        {/* ══ HERO ══ */}
        <div className="ct-hero">
          <div className="ct-hero-bg" />
          <div className="ct-hero-grid" />
          <div className="ct-hero-content">
            <div className="ct-hero-tag">Get In Touch</div>
            <h1 className="ct-hero-h1">Let's <em>Talk</em> Real Estate</h1>
            <p className="ct-hero-sub">
              Our team of expert agents is ready to help you find your perfect property,
              navigate the market, or answer any question you may have.
            </p>
          </div>
          <div className="ct-hero-deco">
            <div className="ct-deco-ring r1" />
            <div className="ct-deco-ring r2" />
            <div className="ct-deco-ring r3" />
          </div>
        </div>

        {/* ══ QUICK CONTACT STRIP ══ */}
        <div className="ct-strip">
          {[
            { icon:"📞", label:"Call Us",     val:"+91 79 4000 1234",                  href:"tel:+917940001234" },
            { icon:"✉",  label:"Email Us",    val:"hello@persistrealestate.com",       href:"mailto:hello@persistrealestate.com" },
            { icon:"📍", label:"Visit Us",    val:"Prahlad Nagar, Ahmedabad",          href:"#offices" },
            { icon:"⏰", label:"Working Hours",val:"Mon–Sat: 9AM – 7PM",              href:null },
          ].map(s => (
            <div className="ct-strip-item" key={s.label}>
              <div className="ct-strip-icon">{s.icon}</div>
              <div>
                <div className="ct-strip-label">{s.label}</div>
                {s.href
                  ? <a className="ct-strip-val" href={s.href}>{s.val}</a>
                  : <div className="ct-strip-val">{s.val}</div>
                }
              </div>
            </div>
          ))}
        </div>

        {/* ══ MAIN SECTION ══ */}
        <div className="ct-main">

          {/* ── LEFT: FORM ── */}
          <div className="ct-form-col">
            <div className="ct-section-tag">Send a Message</div>
            <h2 className="ct-section-h2">How Can We Help You?</h2>
            <p className="ct-section-sub">Fill in the form below and one of our agents will contact you within 24 hours.</p>

            {submitted ? (
              /* ── SUCCESS STATE ── */
              <div className="ct-success">
                <div className="ct-success-icon">✓</div>
                <div className="ct-success-title">Message Sent Successfully!</div>
                <div className="ct-success-sub">
                  Thank you, <strong>{form.name.split(" ")[0]}</strong>! We've received your message and will reply to
                  <strong> {form.email}</strong> within 24 business hours.
                </div>
                <div className="ct-success-ref">Reference: PRE-{Date.now().toString().slice(-6)}</div>
                <button className="ct-btn-gold" onClick={() => { setSubmitted(false); setForm(p => ({ ...p, subject:"", message:"" })); }}>
                  Send Another Message
                </button>
              </div>
            ) : (
              /* ── FORM ── */
              <form className="ct-form" onSubmit={handleSubmit} noValidate ref={formRef}>

                <div className="ct-form-row">
                  {/* Name */}
                  <div className={`ct-field${focused==="name" ? " active":""}`}>
                    <label className="ct-label" htmlFor="ct-name">Full Name *</label>
                    <div className={`ct-input-wrap${errors.name ? " error":""}`}>
                      <span className="ct-input-icon">◈</span>
                      <input id="ct-name" type="text" className="ct-input"
                        placeholder="Your full name" value={form.name}
                        onChange={e => f("name", e.target.value)}
                        onFocus={() => setFocused("name")} onBlur={() => setFocused("")} />
                    </div>
                    {errors.name && <div className="ct-field-err">⚠ {errors.name}</div>}
                  </div>

                  {/* Email */}
                  <div className={`ct-field${focused==="email" ? " active":""}`}>
                    <label className="ct-label" htmlFor="ct-email">Email Address *</label>
                    <div className={`ct-input-wrap${errors.email ? " error":""}`}>
                      <span className="ct-input-icon">✉</span>
                      <input id="ct-email" type="email" className="ct-input"
                        placeholder="you@example.com" value={form.email}
                        onChange={e => f("email", e.target.value)}
                        onFocus={() => setFocused("email")} onBlur={() => setFocused("")} />
                    </div>
                    {errors.email && <div className="ct-field-err">⚠ {errors.email}</div>}
                  </div>
                </div>

                <div className="ct-form-row">
                  {/* Phone */}
                  <div className={`ct-field${focused==="phone" ? " active":""}`}>
                    <label className="ct-label" htmlFor="ct-phone">Phone Number *</label>
                    <div className={`ct-input-wrap${errors.phone ? " error":""}`}>
                      <span className="ct-input-icon">📞</span>
                      <input id="ct-phone" type="tel" className="ct-input"
                        placeholder="+91 00000 00000" value={form.phone}
                        onChange={e => f("phone", e.target.value)}
                        onFocus={() => setFocused("phone")} onBlur={() => setFocused("")} />
                    </div>
                    {errors.phone && <div className="ct-field-err">⚠ {errors.phone}</div>}
                  </div>

                  {/* Inquiry type */}
                  <div className="ct-field">
                    <label className="ct-label" htmlFor="ct-inquiry">Inquiry Type</label>
                    <div className="ct-input-wrap">
                      <span className="ct-input-icon">◎</span>
                      <select id="ct-inquiry" className="ct-input ct-select"
                        value={form.inquiry} onChange={e => f("inquiry", e.target.value)}>
                        {INQUIRY_TYPES.map(t => <option key={t}>{t}</option>)}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Subject */}
                <div className={`ct-field${focused==="subject" ? " active":""}`}>
                  <label className="ct-label" htmlFor="ct-subject">Subject *</label>
                  <div className={`ct-input-wrap${errors.subject ? " error":""}`}>
                    <span className="ct-input-icon">✎</span>
                    <input id="ct-subject" type="text" className="ct-input"
                      placeholder="Brief subject of your inquiry" value={form.subject}
                      onChange={e => f("subject", e.target.value)}
                      onFocus={() => setFocused("subject")} onBlur={() => setFocused("")} />
                  </div>
                  {errors.subject && <div className="ct-field-err">⚠ {errors.subject}</div>}
                </div>

                {/* Message */}
                <div className={`ct-field${focused==="message" ? " active":""}`}>
                  <label className="ct-label" htmlFor="ct-message">
                    Message * <span className="ct-char-count">{form.message.length} / 1000</span>
                  </label>
                  <div className={`ct-input-wrap ct-textarea-wrap${errors.message ? " error":""}`}>
                    <textarea id="ct-message" className="ct-input ct-textarea"
                      placeholder="Describe your inquiry in detail. The more specific you are, the better we can assist you…"
                      maxLength={1000}
                      value={form.message}
                      onChange={e => f("message", e.target.value)}
                      onFocus={() => setFocused("message")} onBlur={() => setFocused("")}
                      rows={5} />
                  </div>
                  {errors.message && <div className="ct-field-err">⚠ {errors.message}</div>}
                </div>

                {/* Privacy note */}
                <div className="ct-privacy-note">
                  🔒 Your information is secure and will never be shared with third parties.
                  By submitting, you agree to our <a href="/privacy-policy">Privacy Policy</a>.
                </div>

                {/* Submit */}
                <button type="submit" className="ct-btn-submit" disabled={loading}>
                  {loading ? (
                    <><span className="ct-spinner" /> Sending…</>
                  ) : (
                    <><span>Send Message</span><span className="ct-btn-arrow">→</span></>
                  )}
                </button>

              </form>
            )}
          </div>

          {/* ── RIGHT: INFO ── */}
          <div className="ct-info-col">

            {/* Why choose us */}
            <div className="ct-why-card">
              <div className="ct-why-title">Why Choose Persist?</div>
              {[
                { icon:"⬡", title:"Expert Agents",     sub:"Certified professionals with 10+ years of market experience" },
                { icon:"◈", title:"Verified Listings",  sub:"Every property is personally verified for quality assurance" },
                { icon:"◎", title:"End-to-End Support", sub:"From search to registration — we handle the entire process" },
                { icon:"✦", title:"Best Price Promise",  sub:"We negotiate the best deals so you don't have to" },
              ].map(w => (
                <div className="ct-why-row" key={w.title}>
                  <div className="ct-why-icon">{w.icon}</div>
                  <div>
                    <div className="ct-why-row-title">{w.title}</div>
                    <div className="ct-why-row-sub">{w.sub}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Testimonial */}
            <div className="ct-testimonial">
              <div className="ct-quote-mark">"</div>
              <div className="ct-quote-text">
                Persist Real Estate made our home buying journey absolutely seamless. Their agents were knowledgeable, patient, and always available. Highly recommended!
              </div>
              <div className="ct-quote-author">
                <div className="ct-quote-avatar">PK</div>
                <div>
                  <div className="ct-quote-name">Priya K.</div>
                  <div className="ct-quote-role">Happy Homeowner · Ahmedabad</div>
                </div>
              </div>
            </div>

            {/* Social links */}
            <div className="ct-social-card">
              <div className="ct-social-title">Follow Us</div>
              <div className="ct-social-links">
                {[
                  { icon:"𝕏", label:"Twitter",   href:"#" },
                  { icon:"in", label:"LinkedIn",  href:"#" },
                  { icon:"f",  label:"Facebook",  href:"#" },
                  { icon:"▶",  label:"YouTube",   href:"#" },
                  { icon:"📸", label:"Instagram", href:"#" },
                ].map(s => (
                  <a key={s.label} href={s.href} className="ct-social-btn" title={s.label}>
                    <span>{s.icon}</span>
                  </a>
                ))}
              </div>
            </div>

          </div>
        </div>

        {/* ══ OFFICES ══ */}
        <div className="ct-offices" id="offices">
          <div className="ct-offices-header">
            <div className="ct-section-tag">Our Locations</div>
            <h2 className="ct-section-h2">Visit Our Offices</h2>
          </div>
          <div className="ct-offices-grid">
            {OFFICES.map((o, i) => (
              <div className="ct-office-card" key={i}>
                <div className="ct-office-num">0{i + 1}</div>
                <div className="ct-office-city">{o.city}</div>
                <div className="ct-office-detail">📍 {o.address}</div>
                <div className="ct-office-detail">📞 <a href={`tel:${o.phone.replace(/\s/g,"")}`}>{o.phone}</a></div>
                <div className="ct-office-detail">✉ <a href={`mailto:${o.email}`}>{o.email}</a></div>
                <div className="ct-office-detail">⏰ {o.hours}</div>
                <div className="ct-office-bar" />
              </div>
            ))}
          </div>
        </div>

        {/* ══ MAP ══ */}
        <div className="ct-map-section">
          <div className="ct-map-wrap">
            <iframe
              title="Persist Real Estate - Ahmedabad HQ"
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3672.2925506429297!2d72.50571931495647!3d23.02159278496207!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x395e9b2f67c03e41%3A0x9d8d4c7e9e3b2e1a!2sPrahlad%20Nagar%2C%20Ahmedabad%2C%20Gujarat!5e0!3m2!1sen!2sin!4v1620000000000!5m2!1sen!2sin"
              width="100%" height="100%" style={{ border:0, filter:"invert(90%) hue-rotate(180deg) brightness(0.85) contrast(0.9)" }}
              allowFullScreen loading="lazy" referrerPolicy="no-referrer-when-downgrade"
            />
            <div className="ct-map-overlay-card">
              <div className="ct-map-card-title">Ahmedabad HQ</div>
              <div className="ct-map-card-addr">12th Floor, Safal Profitaire,<br />Corporate Road, Prahlad Nagar</div>
              <a href="https://maps.google.com" target="_blank" rel="noreferrer" className="ct-btn-gold-sm">
                Get Directions →
              </a>
            </div>
          </div>
        </div>

        {/* ══ FAQ ══ */}
        <div className="ct-faq-section">
          <div className="ct-faq-header">
            <div className="ct-section-tag">FAQ</div>
            <h2 className="ct-section-h2">Frequently Asked Questions</h2>
            <p className="ct-section-sub">Can't find your answer? Reach out through the form above.</p>
          </div>
          <div className="ct-faq-list">
            {FAQS.map((faq, i) => (
              <div className={`ct-faq-item${openFaq === i ? " open" : ""}`} key={i}>
                <button className="ct-faq-q" onClick={() => setOpenFaq(openFaq === i ? null : i)}>
                  <span>{faq.q}</span>
                  <span className="ct-faq-chevron">{openFaq === i ? "−" : "+"}</span>
                </button>
                <div className="ct-faq-a">
                  <div className="ct-faq-a-inner">{faq.a}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ══ BOTTOM CTA ══ */}
        <div className="ct-cta">
          <div className="ct-cta-bg" />
          <div className="ct-cta-content">
            <div className="ct-section-tag" style={{ justifyContent:"center" }}>Ready to Start?</div>
            <h2 className="ct-cta-h2">Your Dream Property <em>Awaits</em></h2>
            <p className="ct-cta-sub">Browse thousands of verified listings across India's most sought-after locations.</p>
            <div className="ct-cta-actions">
              <a href="/properties" className="ct-btn-gold">Browse Properties</a>
              <a href="/signup"     className="ct-btn-outline-white">Create Free Account</a>
            </div>
          </div>
        </div>

      </div>
    </>
  );
}

/* ══════════════════════════════════════════════════════════════
   CSS
══════════════════════════════════════════════════════════════ */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;1,400&family=DM+Sans:wght@300;400;500;600&display=swap');

*, *::before, *::after { box-sizing:border-box; margin:0; padding:0; }

:root {
  --gold:#C9A84C; --gold-light:#E8CB7D;
  --dark:#0D0D0D; --dark2:#111111; --dark3:#161616; --dark4:#1C1C1C;
  --text:#F5F0E8; --muted:#A09880; --border:rgba(201,168,76,0.18);
}

.ct-page { min-height:100vh; background:var(--dark); font-family:'DM Sans',sans-serif; padding-top:130px; }

/* ── HERO ── */
.ct-hero {
  position:relative; overflow:hidden; background:var(--dark2);
  border-bottom:1px solid var(--border); padding:80px 80px 80px;
}
.ct-hero-bg {
  position:absolute; inset:0;
  background:linear-gradient(135deg,rgba(201,168,76,0.09) 0%,transparent 55%);
  pointer-events:none;
}
.ct-hero-grid {
  position:absolute; inset:0;
  background-image:linear-gradient(rgba(201,168,76,0.03) 1px,transparent 1px),
                   linear-gradient(90deg,rgba(201,168,76,0.03) 1px,transparent 1px);
  background-size:48px 48px; pointer-events:none;
}
.ct-hero-content { position:relative; z-index:2; max-width:680px; }
.ct-hero-tag {
  font-size:9px; letter-spacing:0.30em; text-transform:uppercase;
  color:var(--gold); margin-bottom:16px;
  display:flex; align-items:center; gap:10px;
}
.ct-hero-tag::before { content:''; width:28px; height:1px; background:var(--gold); }
.ct-hero-h1 {
  font-family:'Cormorant Garamond',serif;
  font-size:clamp(38px,5vw,64px); font-weight:400;
  color:var(--text); letter-spacing:0.02em; line-height:1.05;
  margin-bottom:18px;
}
.ct-hero-h1 em { font-style:italic; color:var(--gold); }
.ct-hero-sub { font-size:14px; color:var(--muted); line-height:1.8; max-width:520px; }
.ct-hero-deco { position:absolute; right:80px; top:50%; transform:translateY(-50%); pointer-events:none; }
.ct-deco-ring { position:absolute; border-radius:50%; border:1px solid rgba(201,168,76,0.1); }
.ct-deco-ring.r1 { width:120px; height:120px; top:-60px; right:-30px; }
.ct-deco-ring.r2 { width:200px; height:200px; top:-100px; right:-70px; }
.ct-deco-ring.r3 { width:300px; height:300px; top:-150px; right:-120px; }

/* ── STRIP ── */
.ct-strip {
  display:flex; gap:0; background:var(--dark3);
  border-bottom:1px solid var(--border);
}
.ct-strip-item {
  flex:1; display:flex; align-items:center; gap:16px;
  padding:24px 32px; border-right:1px solid var(--border);
  transition:background 0.25s;
}
.ct-strip-item:last-child { border-right:none; }
.ct-strip-item:hover { background:rgba(201,168,76,0.04); }
.ct-strip-icon { font-size:22px; flex-shrink:0; }
.ct-strip-label { font-size:9px; letter-spacing:0.2em; text-transform:uppercase; color:var(--muted); margin-bottom:4px; }
.ct-strip-val { font-size:13px; color:var(--text); text-decoration:none; transition:color 0.2s; }
a.ct-strip-val:hover { color:var(--gold); }

/* ── MAIN GRID ── */
.ct-main {
  display:grid; grid-template-columns:1fr 420px; gap:0;
  padding:72px 80px; gap:60px; align-items:start;
}

/* ── SECTION LABELS ── */
.ct-section-tag {
  font-size:9px; letter-spacing:0.30em; text-transform:uppercase;
  color:var(--gold); margin-bottom:14px;
  display:flex; align-items:center; gap:10px;
}
.ct-section-tag::before { content:''; width:24px; height:1px; background:var(--gold); }
.ct-section-h2 {
  font-family:'Cormorant Garamond',serif;
  font-size:clamp(28px,3vw,40px); color:var(--text); font-weight:400;
  letter-spacing:0.02em; margin-bottom:10px;
}
.ct-section-sub { font-size:13px; color:var(--muted); line-height:1.7; margin-bottom:0; }

/* ── FORM ── */
.ct-form-col {}
.ct-form { margin-top:32px; }
.ct-form-row { display:grid; grid-template-columns:1fr 1fr; gap:20px; }

.ct-field { margin-bottom:22px; position:relative; }
.ct-label {
  display:flex; align-items:center; justify-content:space-between;
  font-size:9px; font-weight:600; letter-spacing:0.24em; text-transform:uppercase;
  color:var(--muted); margin-bottom:8px;
  transition:color 0.25s;
}
.ct-field.active .ct-label { color:var(--gold); }
.ct-char-count { font-size:9px; font-weight:400; color:#5a5040; letter-spacing:0.04em; }

.ct-input-wrap {
  display:flex; align-items:center; background:var(--dark3);
  border:1px solid rgba(201,168,76,0.2);
  transition:border-color 0.25s, box-shadow 0.25s;
}
.ct-field.active .ct-input-wrap { border-color:var(--gold); box-shadow:0 0 0 3px rgba(201,168,76,0.08); }
.ct-input-wrap.error { border-color:rgba(220,38,38,0.6); }
.ct-textarea-wrap { align-items:flex-start; }

.ct-input-icon {
  padding:0 12px 0 16px; color:var(--muted); font-size:14px;
  flex-shrink:0; transition:color 0.25s; margin-top:1px;
}
.ct-field.active .ct-input-icon { color:var(--gold); }
.ct-textarea-wrap .ct-input-icon { padding-top:14px; }

.ct-input {
  flex:1; background:transparent; border:none; outline:none;
  padding:13px 12px 13px 0; color:var(--text);
  font-family:'DM Sans',sans-serif; font-size:14px; letter-spacing:0.02em;
  width:100%; resize:none;
}
.ct-input::placeholder { color:rgba(160,152,128,0.5); }
.ct-textarea { line-height:1.7; }
.ct-select {
  appearance:none; cursor:pointer;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%23A09880' stroke-width='1.5' fill='none'/%3E%3C/svg%3E");
  background-repeat:no-repeat; background-position:right 12px center;
  padding-right:32px;
}
.ct-select option { background:var(--dark2); color:var(--text); }

.ct-field-err { font-size:10px; color:#fca5a5; margin-top:5px; letter-spacing:0.04em; }

.ct-privacy-note {
  font-size:11px; color:var(--muted); letter-spacing:0.04em;
  line-height:1.6; margin-bottom:20px; padding:12px 16px;
  border:1px solid rgba(201,168,76,0.1); background:rgba(201,168,76,0.03);
}
.ct-privacy-note a { color:var(--gold); text-decoration:none; }
.ct-privacy-note a:hover { color:var(--gold-light); }

.ct-btn-submit {
  width:100%; padding:16px; background:var(--gold); color:#080808;
  border:none; cursor:pointer;
  font-family:'DM Sans',sans-serif; font-size:12px; font-weight:600;
  letter-spacing:0.22em; text-transform:uppercase;
  display:flex; align-items:center; justify-content:center; gap:10px;
  position:relative; overflow:hidden;
  transition:background 0.3s, transform 0.2s, box-shadow 0.3s;
}
.ct-btn-submit::before {
  content:''; position:absolute; inset:0;
  background:linear-gradient(105deg,transparent 40%,rgba(255,255,255,0.15) 50%,transparent 60%);
  transform:translateX(-100%); transition:transform 0.55s ease;
}
.ct-btn-submit:hover::before { transform:translateX(100%); }
.ct-btn-submit:hover { background:var(--gold-light); transform:translateY(-2px); box-shadow:0 10px 30px rgba(201,168,76,0.3); }
.ct-btn-submit:disabled { opacity:0.7; cursor:not-allowed; transform:none; }
.ct-btn-arrow { font-size:16px; transition:transform 0.25s; }
.ct-btn-submit:hover .ct-btn-arrow { transform:translateX(4px); }
.ct-spinner {
  width:16px; height:16px; border:2px solid rgba(8,8,8,0.3);
  border-top-color:#080808; border-radius:50%;
  animation:ct-spin 0.7s linear infinite; display:inline-block;
}
@keyframes ct-spin { to { transform:rotate(360deg); } }

/* ── SUCCESS ── */
.ct-success {
  margin-top:32px; padding:48px 40px;
  background:var(--dark3); border:1px solid rgba(88,214,141,0.3);
  text-align:center;
  animation:ct-in 0.5s cubic-bezier(0.22,1,0.36,1) both;
}
@keyframes ct-in { from{opacity:0;transform:scale(0.96)} to{opacity:1;transform:scale(1)} }
.ct-success-icon {
  width:64px; height:64px; border-radius:50%;
  background:rgba(88,214,141,0.12); border:1px solid rgba(88,214,141,0.4);
  color:#58d68d; font-size:28px;
  display:flex; align-items:center; justify-content:center;
  margin:0 auto 20px;
}
.ct-success-title {
  font-family:'Cormorant Garamond',serif;
  font-size:26px; color:var(--text); font-weight:400; margin-bottom:12px;
}
.ct-success-sub { font-size:13px; color:var(--muted); line-height:1.7; margin-bottom:16px; }
.ct-success-sub strong { color:var(--text); }
.ct-success-ref {
  font-size:10px; letter-spacing:0.14em; text-transform:uppercase;
  color:var(--gold); margin-bottom:28px;
  background:rgba(201,168,76,0.08); padding:6px 14px; display:inline-block;
}

/* ── INFO COL ── */
.ct-info-col { display:flex; flex-direction:column; gap:20px; }

.ct-why-card { background:var(--dark2); border:1px solid var(--border); padding:28px; }
.ct-why-title {
  font-family:'Cormorant Garamond',serif; font-size:18px; color:var(--text);
  font-weight:500; letter-spacing:0.04em;
  padding-bottom:14px; margin-bottom:16px; border-bottom:1px solid var(--border);
}
.ct-why-row {
  display:flex; align-items:flex-start; gap:14px;
  padding:12px 0; border-bottom:1px solid rgba(201,168,76,0.07);
}
.ct-why-row:last-child { border-bottom:none; }
.ct-why-icon { font-size:16px; color:var(--gold); flex-shrink:0; margin-top:2px; width:20px; text-align:center; }
.ct-why-row-title { font-size:13px; color:var(--text); font-weight:500; margin-bottom:2px; }
.ct-why-row-sub { font-size:11px; color:var(--muted); line-height:1.5; }

.ct-testimonial {
  background:var(--dark3); border:1px solid var(--border);
  border-left:3px solid var(--gold); padding:28px;
}
.ct-quote-mark {
  font-family:'Cormorant Garamond',serif; font-size:60px;
  color:rgba(201,168,76,0.3); line-height:0.7; margin-bottom:12px;
}
.ct-quote-text { font-size:13px; color:var(--muted); line-height:1.8; font-style:italic; margin-bottom:18px; }
.ct-quote-author { display:flex; align-items:center; gap:12px; }
.ct-quote-avatar {
  width:40px; height:40px; border-radius:50%;
  background:linear-gradient(135deg,var(--gold),#8B6914);
  display:flex; align-items:center; justify-content:center;
  font-family:'Cormorant Garamond',serif; font-size:14px; font-weight:600; color:#080808;
  flex-shrink:0;
}
.ct-quote-name { font-size:13px; color:var(--text); font-weight:500; }
.ct-quote-role { font-size:10px; color:var(--muted); margin-top:2px; letter-spacing:0.04em; }

.ct-social-card { background:var(--dark2); border:1px solid var(--border); padding:24px; }
.ct-social-title {
  font-size:11px; letter-spacing:0.2em; text-transform:uppercase;
  color:var(--muted); margin-bottom:16px;
}
.ct-social-links { display:flex; gap:10px; flex-wrap:wrap; }
.ct-social-btn {
  width:40px; height:40px; display:flex; align-items:center; justify-content:center;
  background:rgba(255,255,255,0.04); border:1px solid var(--border);
  color:var(--muted); text-decoration:none; font-size:14px; font-weight:600;
  transition:all 0.25s;
}
.ct-social-btn:hover { border-color:var(--gold); color:var(--gold); background:rgba(201,168,76,0.08); transform:translateY(-2px); }

/* ── OFFICES ── */
.ct-offices { padding:72px 80px; border-top:1px solid var(--border); }
.ct-offices-header { text-align:center; margin-bottom:48px; }
.ct-offices-header .ct-section-tag { justify-content:center; }
.ct-offices-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:24px; }

.ct-office-card {
  background:var(--dark2); border:1px solid var(--border); padding:32px;
  position:relative; overflow:hidden;
  transition:transform 0.3s, border-color 0.3s;
}
.ct-office-card:hover { transform:translateY(-4px); border-color:rgba(201,168,76,0.4); }
.ct-office-num {
  font-family:'Cormorant Garamond',serif; font-size:48px;
  color:rgba(201,168,76,0.12); font-weight:400;
  position:absolute; top:16px; right:24px; line-height:1;
}
.ct-office-city {
  font-family:'Cormorant Garamond',serif;
  font-size:20px; color:var(--text); font-weight:500;
  margin-bottom:16px;
}
.ct-office-detail {
  font-size:12px; color:var(--muted); line-height:1.9;
  letter-spacing:0.02em;
}
.ct-office-detail a { color:var(--muted); text-decoration:none; transition:color 0.2s; }
.ct-office-detail a:hover { color:var(--gold); }
.ct-office-bar {
  position:absolute; bottom:0; left:0;
  width:100%; height:2px; background:var(--gold); opacity:0;
  transition:opacity 0.3s;
}
.ct-office-card:hover .ct-office-bar { opacity:1; }

/* ── MAP ── */
.ct-map-section { position:relative; height:420px; border-top:1px solid var(--border); }
.ct-map-wrap { width:100%; height:100%; position:relative; }
.ct-map-wrap iframe { display:block; }
.ct-map-overlay-card {
  position:absolute; top:24px; left:24px;
  background:var(--dark2); border:1px solid var(--border);
  padding:20px 24px; z-index:2;
  box-shadow:0 20px 50px rgba(0,0,0,0.6);
}
.ct-map-card-title {
  font-family:'Cormorant Garamond',serif;
  font-size:16px; color:var(--text); font-weight:500; margin-bottom:6px;
}
.ct-map-card-addr { font-size:11px; color:var(--muted); line-height:1.6; margin-bottom:14px; }
.ct-btn-gold-sm {
  padding:8px 16px; background:var(--gold); color:#080808;
  font-family:'DM Sans',sans-serif; font-size:10px; font-weight:600;
  letter-spacing:0.14em; text-transform:uppercase; text-decoration:none;
  display:inline-block; transition:background 0.25s;
}
.ct-btn-gold-sm:hover { background:var(--gold-light); }

/* ── FAQ ── */
.ct-faq-section {
  padding:72px 80px; background:var(--dark2);
  border-top:1px solid var(--border); border-bottom:1px solid var(--border);
}
.ct-faq-header { text-align:center; margin-bottom:48px; }
.ct-faq-header .ct-section-tag { justify-content:center; }
.ct-faq-list { max-width:800px; margin:0 auto; }

.ct-faq-item { border-bottom:1px solid var(--border); }
.ct-faq-item:first-child { border-top:1px solid var(--border); }
.ct-faq-q {
  width:100%; display:flex; align-items:center; justify-content:space-between; gap:16px;
  padding:20px 0; background:none; border:none; cursor:pointer;
  font-family:'DM Sans',sans-serif; font-size:14px; color:var(--text);
  text-align:left; letter-spacing:0.02em;
  transition:color 0.25s;
}
.ct-faq-item.open .ct-faq-q { color:var(--gold); }
.ct-faq-q:hover { color:var(--gold); }
.ct-faq-chevron {
  font-size:20px; color:var(--gold); flex-shrink:0;
  transition:transform 0.3s; font-weight:300;
}
.ct-faq-a {
  max-height:0; overflow:hidden;
  transition:max-height 0.4s ease, padding 0.4s ease;
}
.ct-faq-item.open .ct-faq-a { max-height:200px; }
.ct-faq-a-inner {
  font-size:13px; color:var(--muted); line-height:1.8;
  padding:0 0 20px; letter-spacing:0.02em;
}

/* ── CTA ── */
.ct-cta {
  position:relative; overflow:hidden;
  background:var(--dark3); padding:80px;
  text-align:center;
}
.ct-cta-bg {
  position:absolute; inset:0;
  background:linear-gradient(135deg,rgba(201,168,76,0.08) 0%,transparent 60%),
             linear-gradient(315deg,rgba(201,168,76,0.05) 0%,transparent 60%);
  pointer-events:none;
}
.ct-cta-content { position:relative; z-index:2; }
.ct-cta-h2 {
  font-family:'Cormorant Garamond',serif;
  font-size:clamp(34px,4vw,56px); color:var(--text); font-weight:400;
  letter-spacing:0.02em; line-height:1.1; margin-bottom:16px;
}
.ct-cta-h2 em { font-style:italic; color:var(--gold); }
.ct-cta-sub { font-size:14px; color:var(--muted); margin-bottom:36px; }
.ct-cta-actions { display:flex; gap:16px; justify-content:center; flex-wrap:wrap; }
.ct-btn-gold {
  padding:14px 32px; background:var(--gold); color:#080808;
  font-family:'DM Sans',sans-serif; font-size:11px; font-weight:600;
  letter-spacing:0.2em; text-transform:uppercase; text-decoration:none;
  display:inline-block; transition:background 0.25s, transform 0.2s;
}
.ct-btn-gold:hover { background:var(--gold-light); transform:translateY(-2px); }
.ct-btn-outline-white {
  padding:14px 32px; background:transparent;
  border:1px solid rgba(201,168,76,0.4); color:var(--muted);
  font-family:'DM Sans',sans-serif; font-size:11px; font-weight:400;
  letter-spacing:0.18em; text-transform:uppercase; text-decoration:none;
  display:inline-block; transition:all 0.25s;
}
.ct-btn-outline-white:hover { border-color:var(--gold); color:var(--gold); }

/* ── TOAST ── */
.ct-toast {
  position:fixed; bottom:28px; right:28px; z-index:9999;
  display:flex; align-items:center; gap:10px;
  padding:14px 22px; background:var(--dark2); border:1px solid var(--border);
  box-shadow:0 20px 50px rgba(0,0,0,0.6);
  font-family:'DM Sans',sans-serif; font-size:13px; color:var(--text);
  max-width:340px;
  animation:ct-tin 0.3s cubic-bezier(0.22,1,0.36,1) both;
}
.ct-toast--success { border-left:3px solid var(--gold); }
.ct-toast--error   { border-left:3px solid #e05252; }
.ct-toast--success span { color:var(--gold); }
.ct-toast--error   span { color:#e05252; }
@keyframes ct-tin { from{opacity:0;transform:translateX(16px)} to{opacity:1;transform:translateX(0)} }

/* ── RESPONSIVE ── */
@media(max-width:1100px) {
  .ct-main { grid-template-columns:1fr; gap:40px; padding:48px; }
  .ct-offices-grid { grid-template-columns:1fr 1fr; }
}
@media(max-width:768px) {
  .ct-hero { padding:50px 24px; }
  .ct-main, .ct-offices, .ct-faq-section, .ct-cta { padding:40px 24px; }
  .ct-strip { flex-direction:column; }
  .ct-strip-item { border-right:none; border-bottom:1px solid var(--border); }
  .ct-strip-item:last-child { border-bottom:none; }
  .ct-offices-grid { grid-template-columns:1fr; }
  .ct-form-row { grid-template-columns:1fr; }
  .ct-hero-deco { display:none; }
  .ct-map-section { height:300px; }
}
`;