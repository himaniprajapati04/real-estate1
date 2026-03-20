import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import axios from "axios";
import RealTimeChat from "../../components/RealTimeChat";

// ═══════════════════════════════════════════════════════════════════════════════
// CONFIG & HELPERS
// ═══════════════════════════════════════════════════════════════════════════════
const API  = "http://localhost:5000/api";
const IMGS = "http://localhost:5000/uploads/";

const fmt = (n) => {
  if (!n && n !== 0) return "—";
  n = Number(n);
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(2)} Cr`;
  if (n >= 100000)   return `₹${(n / 100000).toFixed(2)} L`;
  return `₹${n.toLocaleString("en-IN")}`;
};
const fmtDate = (d) => {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};
const ago = (ts) => {
  if (!ts) return "";
  const s = Math.floor((Date.now() - new Date(ts)) / 1000);
  if (s < 60)    return `${s}s ago`;
  if (s < 3600)  return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
};
const daysUntil = (d) => {
  if (!d) return null;
  return Math.ceil((new Date(d) - Date.now()) / 86400000);
};

const PROP_TYPES  = ["Villas", "Flats", "Houses", "Farm Houses", "Commercial"];
const PURPOSES    = ["buy", "rent"];
const AMENITY_LIST = ["Swimming Pool","Gym","Parking","CCTV","Lift","Security","Garden","Power Backup","Club House","Children Play Area"];
const STAGES      = ["client_request","admin_assigns","agent_contacts","client_confirms","property_visit","registration","complaint_closed","feedback"];
const STAGE_LABELS = ["Client Request","Admin Assigns","Agent Contacts","Client Confirms","Property Visit","Registration","Complaint Closed","Feedback"];
const STAGE_ICONS  = ["📋","👤","📞","✅","🏡","📝","🔒","⭐"];

// ═══════════════════════════════════════════════════════════════════════════════
// MOCK DATA  (mirrors real DB — used when backend is offline)
// ═══════════════════════════════════════════════════════════════════════════════
const MOCK_SELLER = { id: 1, name: "Priya Prajapati", email: "piyuprajapati2003@gmail.com", phone: "9408098061", role: "seller", created_at: "2026-03-10T04:26:06" };

const MOCK_PROPERTIES = [
  { id:1,  title:"Cozy Villa",         price:500000,   location:"New York",    type:"Villas",      purpose:"buy",  image:"house1.jpg", featured:1, created_at:"2026-02-27T00:49:49", bedrooms:4, bathrooms:3, area:"3200 sq ft", garage:2, year_built:2023, status:"Ready",      overview:"Luxury villa with modern design and large garden",  amenities:["Swimming Pool","Gym","Parking","CCTV"],    videos:["flat.mp4"],     images:["house1.jpg","house2.jpg","house3.jpg"] },
  { id:2,  title:"Modern Apartment",   price:350000,   location:"Los Angeles", type:"Flats",       purpose:"buy",  image:"house2.jpg", featured:1, created_at:"2026-02-27T00:49:49", bedrooms:3, bathrooms:2, area:"1800 sq ft", garage:1, year_built:2022, status:"Ready",      overview:"Modern apartment located in city center",           amenities:["Lift","Security","Parking"],               videos:["flat.mp4"],     images:["house1.jpg","house2.jpg","house3.jpg"] },
  { id:3,  title:"Beach House",        price:750000,   location:"Miami",       type:"Villas",      purpose:"rent", image:"house3.jpg", featured:1, created_at:"2026-02-27T00:49:49", bedrooms:5, bathrooms:4, area:"4200 sq ft", garage:2, year_built:2021, status:"Ready",      overview:"Beautiful beach house with sea view",               amenities:["Swimming Pool","Garden","Parking"],        videos:["flat.mp4"],     images:["house1.jpg","house2.jpg","house3.jpg"] },
  { id:4,  title:"Commercial Space",   price:900000,   location:"Chicago",     type:"Commercial",  purpose:"buy",  image:"house1.jpg", featured:1, created_at:"2026-02-27T00:49:49", bedrooms:0, bathrooms:2, area:"5000 sq ft", garage:5, year_built:2020, status:"Commercial", overview:"Spacious commercial office space",                  amenities:["Parking","Security"],                     videos:["flat.mp4"],     images:["house1.jpg","house2.jpg","house3.jpg"] },
  { id:5,  title:"Luxury Farm Stay",   price:12000000, location:"Surat",       type:"Farm Houses", purpose:"rent", image:"house3.jpg", featured:0, created_at:"2026-02-28T21:55:50", bedrooms:4, bathrooms:3, area:"3500 sq ft", garage:2, year_built:2023, status:"Ready",      overview:"Luxury farm stay surrounded by nature",             amenities:["Swimming Pool","Garden","CCTV"],           videos:["villa-tour.mp4"],images:["house1.jpg","house2.jpg","house3.jpg"] },
  { id:17, title:"Villa",              price:80200,    location:"Gandhinager", type:"Villas",      purpose:"rent", image:"house1.jpg", featured:0, created_at:"2026-02-28T23:08:01", bedrooms:4, bathrooms:3, area:"3000 sq ft", garage:2, year_built:2023, status:"Ready",      overview:"Beautiful villa property",                          amenities:["Swimming Pool","Garden","Parking"],        videos:["vilaa.mp4"],    images:["house1.jpg","house2.jpg","house3.jpg"] },
];

const MOCK_REQUESTS = [
  { id:7,  user_id:5, property_id:1,  agent_id:null, status:"client_request",  visit_date:"2026-04-15", phone:"1234567890", message:"Very interested in Cozy Villa, want quick visit",  created_at:"2026-03-14T11:04:40", updated_at:"2026-03-14T11:04:40", buyer_name:"Admin User",  buyer_email:"admin@gmail.com" },
  { id:6,  user_id:5, property_id:2,  agent_id:null, status:"client_request",  visit_date:"2026-04-12", phone:"1234567890", message:"Looking to buy apartment for family",              created_at:"2026-03-14T11:04:40", updated_at:"2026-03-14T11:04:40", buyer_name:"Admin User",  buyer_email:"admin@gmail.com" },
  { id:3,  user_id:6, property_id:3,  agent_id:6,    status:"client_confirms", visit_date:"2026-04-05", phone:"1234567890", message:"Interested in beach house, prefer morning visits", created_at:"2026-03-14T09:30:53", updated_at:"2026-03-14T10:23:31", buyer_name:"Agent User",  buyer_email:"agent@gmail.com" },
  { id:9,  user_id:5, property_id:2,  agent_id:null, status:"admin_assigns",   visit_date:"2026-04-12", phone:"1234567890", message:"fr3f",                                            created_at:"2026-03-14T15:53:29", updated_at:"2026-03-14T16:43:31", buyer_name:"Admin User",  buyer_email:"admin@gmail.com" },
  { id:1,  user_id:6, property_id:14, agent_id:null, status:"admin_assigns",   visit_date:null,         phone:null,         message:null,                                              created_at:"2026-03-14T08:49:03", updated_at:"2026-03-14T08:56:58", buyer_name:"Agent User",  buyer_email:"agent@gmail.com" },
  { id:8,  user_id:5, property_id:5,  agent_id:null, status:"admin_assigns",   visit_date:"2026-03-15", phone:"1234567890", message:"bfy8ewboj",                                       created_at:"2026-03-14T11:04:41", updated_at:"2026-03-14T15:52:05", buyer_name:"Admin User",  buyer_email:"admin@gmail.com" },
  { id:11, user_id:5, property_id:5,  agent_id:6,    status:"feedback",        visit_date:"2026-04-12", phone:"1234567890", message:"fr3f",                                            created_at:"2026-03-14T15:53:29", updated_at:"2026-03-14T17:04:08", buyer_name:"Admin User",  buyer_email:"admin@gmail.com" },
];

const MOCK_VISITS = [
  { id:1, user_id:6, property_ids:"3,1",  name:"Agent User",  phone:"123456789",  visit_date:"2026-04-05", message:"Plz visit at that time",      created_at:"2026-03-14T08:33:30" },
  { id:2, user_id:6, property_ids:"1,2",  name:"Agent User",  phone:"1234567890", visit_date:"2026-04-08", message:"Visit early morning preferred", created_at:"2026-03-14T08:49:03" },
  { id:3, user_id:5, property_ids:"3,5",  name:"Admin User",  phone:"1234567890", visit_date:"2026-04-18", message:"Available weekends",            created_at:"2026-03-14T09:30:53" },
];

const MOCK_WISHLIST = [
  { id:1, user_id:7, property_id:3,  created_at:"2026-03-14T10:09:31", user_name:"Patel Riti" },
  { id:2, user_id:7, property_id:1,  created_at:"2026-03-14T10:09:33", user_name:"Patel Riti" },
  { id:3, user_id:5, property_id:5,  created_at:"2026-03-14T10:25:47", user_name:"Admin User" },
  { id:5, user_id:5, property_id:2,  created_at:"2026-03-14T10:34:47", user_name:"Admin User" },
];

const MOCK_CART = [
  { id:22, user_id:2,  property_id:2,  created_at:"2026-03-14T05:24:37", user_name:"Patel Riti" },
  { id:23, user_id:2,  property_id:3,  created_at:"2026-03-14T05:26:24", user_name:"Patel Riti" },
  { id:29, user_id:5,  property_id:2,  created_at:"2026-03-14T10:32:38", user_name:"Admin User" },
  { id:30, user_id:5,  property_id:1,  created_at:"2026-03-14T10:32:58", user_name:"Admin User" },
  { id:34, user_id:7,  property_id:3,  created_at:"2026-03-14T16:49:30", user_name:"Patel Riti" },
];

// ═══════════════════════════════════════════════════════════════════════════════
// TINY SHARED COMPONENTS
// ═══════════════════════════════════════════════════════════════════════════════
function Toast({ toasts, remove }) {
  return (
    <div className="sd-toast-stack">
      {toasts.map(t => (
        <div key={t.id} className={`sd-toast sd-toast-${t.type}`}>
          <span className="sd-toast-ico">{t.type === "success" ? "✓" : t.type === "error" ? "✕" : "ℹ"}</span>
          <span className="sd-toast-txt">{t.msg}</span>
          <button onClick={() => remove(t.id)}>×</button>
        </div>
      ))}
    </div>
  );
}

function Badge({ v, color }) {
  const auto = { buy:"green", rent:"blue", Villas:"amber", Flats:"purple", Commercial:"orange", "Farm Houses":"green", Houses:"cyan", Ready:"green", featured:"gold" };
  const c = color || auto[v] || "gray";
  return <span className={`sd-badge sd-badge-${c}`}>{v}</span>;
}

function Avatar({ name, size = 32 }) {
  const initials = (name || "?").split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
  const hue = (name || "").charCodeAt(0) % 360;
  return (
    <div className="sd-avatar" style={{ width: size, height: size, fontSize: size * 0.36, background: `hsl(${hue},40%,18%)`, border: `1px solid hsl(${hue},40%,28%)`, color: `hsl(${hue},60%,70%)` }}>
      {initials}
    </div>
  );
}

function StatCard({ icon, label, value, sub, accent, onClick }) {
  return (
    <div className={`sd-stat sd-stat-${accent} ${onClick ? "sd-stat-click" : ""}`} onClick={onClick}>
      <div className="sd-stat-icon">{icon}</div>
      <div className="sd-stat-body">
        <div className="sd-stat-val">{value}</div>
        <div className="sd-stat-lbl">{label}</div>
        {sub && <div className="sd-stat-sub">{sub}</div>}
      </div>
    </div>
  );
}

function SectionHead({ title, count, action, actionLabel }) {
  return (
    <div className="sd-sec-head">
      <h3 className="sd-sec-title">{title} {count != null && <span className="sd-sec-count">{count}</span>}</h3>
      {action && <button className="sd-btn sd-btn-ghost sd-btn-xs" onClick={action}>{actionLabel || "View All →"}</button>}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// ADD / EDIT PROPERTY MODAL
// ═══════════════════════════════════════════════════════════════════════════════
function PropertyFormModal({ property, onClose, onSave }) {
  const isEdit = !!property?.id;
  const [form, setForm] = useState({
    title: property?.title || "",
    price: property?.price || "",
    location: property?.location || "",
    type: property?.type || "Villas",
    purpose: property?.purpose || "buy",
    bedrooms: property?.bedrooms ?? "",
    bathrooms: property?.bathrooms ?? "",
    area: property?.area || "",
    garage: property?.garage ?? "",
    year_built: property?.year_built || "",
    status: property?.status || "Ready",
    overview: property?.overview || "",
    amenities: property?.amenities || [],
    featured: property?.featured || 0,
  });
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  const set = (k, v) => { setForm(p => ({ ...p, [k]: v })); setErrors(p => ({ ...p, [k]: "" })); };
  const toggleAmenity = (a) => set("amenities", form.amenities.includes(a) ? form.amenities.filter(x => x !== a) : [...form.amenities, a]);

  const validate = () => {
    const e = {};
    if (!form.title.trim())    e.title    = "Title is required";
    if (!form.price)           e.price    = "Price is required";
    if (!form.location.trim()) e.location = "Location is required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      if (isEdit) {
        await axios.put(`${API}/seller/property/${property.id}`, form);
      } else {
        await axios.post(`${API}/seller/property`, form);
      }
    } catch {}
    await new Promise(r => setTimeout(r, 400));
    setSaving(false);
    onSave(form, isEdit ? property.id : null);
    onClose();
  };

  return (
    <div className="sd-overlay" onClick={onClose}>
      <div className="sd-modal sd-modal-xl" onClick={e => e.stopPropagation()}>
        <div className="sd-modal-head">
          <div>
            <div className="sd-modal-tag">{isEdit ? `Editing Property #${property.id}` : "New Property Listing"}</div>
            <h2 className="sd-modal-title">{isEdit ? "Edit Property" : "Add New Property"}</h2>
          </div>
          <button className="sd-close-btn" onClick={onClose}>✕</button>
        </div>
        <div className="sd-modal-body">
          {/* Basic Info */}
          <div className="sd-form-section">
            <div className="sd-form-section-title">Basic Information</div>
            <div className="sd-form-grid-3">
              <div className="sd-fg">
                <label className="sd-flbl">Property Title *</label>
                <input className={`sd-finput ${errors.title ? "error" : ""}`} value={form.title} onChange={e => set("title", e.target.value)} placeholder="e.g. Cozy Villa in New York" />
                {errors.title && <span className="sd-ferr">{errors.title}</span>}
              </div>
              <div className="sd-fg">
                <label className="sd-flbl">Price (₹) *</label>
                <input className={`sd-finput ${errors.price ? "error" : ""}`} type="number" value={form.price} onChange={e => set("price", e.target.value)} placeholder="e.g. 5000000" />
                {errors.price && <span className="sd-ferr">{errors.price}</span>}
                {form.price && <span className="sd-fhint">{fmt(form.price)}</span>}
              </div>
              <div className="sd-fg">
                <label className="sd-flbl">Location *</label>
                <input className={`sd-finput ${errors.location ? "error" : ""}`} value={form.location} onChange={e => set("location", e.target.value)} placeholder="e.g. Gandhinagar, Gujarat" />
                {errors.location && <span className="sd-ferr">{errors.location}</span>}
              </div>
            </div>
            <div className="sd-form-grid-3">
              <div className="sd-fg">
                <label className="sd-flbl">Property Type</label>
                <select className="sd-fselect" value={form.type} onChange={e => set("type", e.target.value)}>
                  {PROP_TYPES.map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div className="sd-fg">
                <label className="sd-flbl">Purpose</label>
                <select className="sd-fselect" value={form.purpose} onChange={e => set("purpose", e.target.value)}>
                  {PURPOSES.map(p => <option key={p} value={p}>{p === "buy" ? "For Sale" : "For Rent"}</option>)}
                </select>
              </div>
              <div className="sd-fg">
                <label className="sd-flbl">Status</label>
                <select className="sd-fselect" value={form.status} onChange={e => set("status", e.target.value)}>
                  {["Ready", "Under Construction", "Commercial"].map(s => <option key={s}>{s}</option>)}
                </select>
              </div>
            </div>
          </div>

          {/* Details */}
          <div className="sd-form-section">
            <div className="sd-form-section-title">Property Details</div>
            <div className="sd-form-grid-4">
              <div className="sd-fg">
                <label className="sd-flbl">Bedrooms</label>
                <input className="sd-finput" type="number" min="0" value={form.bedrooms} onChange={e => set("bedrooms", e.target.value)} placeholder="0" />
              </div>
              <div className="sd-fg">
                <label className="sd-flbl">Bathrooms</label>
                <input className="sd-finput" type="number" min="0" value={form.bathrooms} onChange={e => set("bathrooms", e.target.value)} placeholder="0" />
              </div>
              <div className="sd-fg">
                <label className="sd-flbl">Garage / Parking</label>
                <input className="sd-finput" type="number" min="0" value={form.garage} onChange={e => set("garage", e.target.value)} placeholder="0" />
              </div>
              <div className="sd-fg">
                <label className="sd-flbl">Year Built</label>
                <input className="sd-finput" type="number" value={form.year_built} onChange={e => set("year_built", e.target.value)} placeholder="2023" />
              </div>
            </div>
            <div className="sd-form-grid-2">
              <div className="sd-fg">
                <label className="sd-flbl">Area</label>
                <input className="sd-finput" value={form.area} onChange={e => set("area", e.target.value)} placeholder="e.g. 2400 sq ft" />
              </div>
              <div className="sd-fg sd-fg-toggle">
                <label className="sd-flbl">Featured Listing</label>
                <button className={`sd-toggle ${form.featured ? "on" : ""}`} onClick={() => set("featured", form.featured ? 0 : 1)}>
                  <span className="sd-toggle-knob" />
                </button>
                <span className="sd-toggle-lbl">{form.featured ? "Yes — shown in featured section" : "No"}</span>
              </div>
            </div>
            <div className="sd-fg">
              <label className="sd-flbl">Overview / Description</label>
              <textarea className="sd-ftextarea" value={form.overview} onChange={e => set("overview", e.target.value)} placeholder="Describe the property…" rows={3} />
            </div>
          </div>

          {/* Amenities */}
          <div className="sd-form-section">
            <div className="sd-form-section-title">Amenities</div>
            <div className="sd-amenity-picker">
              {AMENITY_LIST.map(a => (
                <button key={a} className={`sd-amenity-opt ${form.amenities.includes(a) ? "selected" : ""}`} onClick={() => toggleAmenity(a)}>
                  {form.amenities.includes(a) ? "✓ " : ""}{a}
                </button>
              ))}
            </div>
            {form.amenities.length > 0 && <div className="sd-fhint">{form.amenities.length} selected: {form.amenities.join(", ")}</div>}
          </div>
        </div>
        <div className="sd-modal-foot">
          <button className="sd-btn sd-btn-ghost" onClick={onClose}>Cancel</button>
          <button className="sd-btn sd-btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? "Saving…" : isEdit ? "Save Changes" : "List Property"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// PROPERTY DETAIL MODAL (view)
// ═══════════════════════════════════════════════════════════════════════════════
function PropertyViewModal({ property, requests, visits, wishlist, cart, onClose, onEdit, onToggleFeatured, onDelete }) {
  if (!property) return null;
  const [tab, setTab] = useState("overview");
  const propRequests = requests.filter(r => r.property_id === property.id);
  const propVisits   = visits.filter(v => (v.property_ids || "").split(",").map(x => x.trim()).includes(String(property.id)));
  const propWishlist = wishlist.filter(w => w.property_id === property.id);
  const propCart     = cart.filter(c => c.property_id === property.id);
  const interested   = propRequests.length + propVisits.length;

  return (
    <div className="sd-overlay" onClick={onClose}>
      <div className="sd-modal sd-modal-xl" onClick={e => e.stopPropagation()}>
        <div className="sd-modal-head">
          <div className="sd-modal-head-left">
            <div className="sd-modal-tag">Property #{property.id} · {fmtDate(property.created_at)}</div>
            <h2 className="sd-modal-title">{property.title}</h2>
            <div className="sd-modal-sub">📍 {property.location} &nbsp;·&nbsp; {fmt(property.price)} &nbsp;·&nbsp; <Badge v={property.purpose} /> <Badge v={property.type} /></div>
          </div>
          <div className="sd-modal-head-actions">
            <button className="sd-btn sd-btn-ghost sd-btn-sm" onClick={() => onEdit(property)}>✎ Edit</button>
            <button className={`sd-btn sd-btn-sm ${property.featured ? "sd-btn-amber" : "sd-btn-ghost"}`} onClick={() => onToggleFeatured(property)}>
              {property.featured ? "⭐ Featured" : "☆ Feature"}
            </button>
            <button className="sd-btn sd-btn-danger sd-btn-sm" onClick={() => { onDelete(property); onClose(); }}>🗑 Delete</button>
            <button className="sd-close-btn" onClick={onClose}>✕</button>
          </div>
        </div>

        {/* sub-tabs */}
        <div className="sd-modal-tabs">
          {["overview","inquiries","visits","interest"].map(t => (
            <button key={t} className={`sd-modal-tab ${tab === t ? "active" : ""}`} onClick={() => setTab(t)}>
              {{ overview:"Overview", inquiries:`Inquiries (${propRequests.length})`, visits:`Visits (${propVisits.length})`, interest:`Interest (${interested})` }[t]}
            </button>
          ))}
        </div>

        <div className="sd-modal-body">
          {tab === "overview" && (
            <>
              <div className="sd-modal-2col">
                <div className="sd-msec">
                  <div className="sd-msec-lbl">Property Specs</div>
                  <div className="sd-spec-grid">
                    {property.bedrooms > 0 && <div className="sd-spec"><span>🛏</span><strong>{property.bedrooms}</strong><span>Bedrooms</span></div>}
                    {property.bathrooms > 0 && <div className="sd-spec"><span>🚿</span><strong>{property.bathrooms}</strong><span>Bathrooms</span></div>}
                    {property.area && <div className="sd-spec"><span>📐</span><strong>{property.area}</strong><span>Area</span></div>}
                    {property.garage > 0 && <div className="sd-spec"><span>🚗</span><strong>{property.garage}</strong><span>Garage</span></div>}
                    {property.year_built && <div className="sd-spec"><span>🏗</span><strong>{property.year_built}</strong><span>Built</span></div>}
                    <div className="sd-spec"><span>💰</span><strong style={{ fontSize: 12 }}>{fmt(property.price)}</strong><span>Price</span></div>
                  </div>
                </div>
                <div className="sd-msec">
                  <div className="sd-msec-lbl">Engagement</div>
                  <div className="sd-engage-grid">
                    <div className="sd-engage-item"><div className="sd-engage-val">{propRequests.length}</div><div className="sd-engage-lbl">Inquiries</div></div>
                    <div className="sd-engage-item"><div className="sd-engage-val">{propVisits.length}</div><div className="sd-engage-lbl">Visits</div></div>
                    <div className="sd-engage-item"><div className="sd-engage-val">{propWishlist.length}</div><div className="sd-engage-lbl">Wishlisted</div></div>
                    <div className="sd-engage-item"><div className="sd-engage-val">{propCart.length}</div><div className="sd-engage-lbl">In Cart</div></div>
                  </div>
                </div>
              </div>
              {property.amenities?.length > 0 && (
                <div className="sd-msec">
                  <div className="sd-msec-lbl">Amenities</div>
                  <div className="sd-chips">{property.amenities.map(a => <span key={a} className="sd-chip">{a}</span>)}</div>
                </div>
              )}
              {property.overview && (
                <div className="sd-msec">
                  <div className="sd-msec-lbl">Overview</div>
                  <div className="sd-overview-box">"{property.overview}"</div>
                </div>
              )}
              {property.videos?.length > 0 && (
                <div className="sd-msec">
                  <div className="sd-msec-lbl">Videos</div>
                  <div className="sd-chips">{property.videos.map(v => <span key={v} className="sd-chip">🎬 {v}</span>)}</div>
                </div>
              )}
            </>
          )}

          {tab === "inquiries" && (
            <div className="sd-inquiry-list">
              {propRequests.length === 0 ? <div className="sd-empty-sm">No inquiries yet for this property</div> :
                propRequests.map(r => {
                  const idx = STAGES.indexOf(r.status);
                  return (
                    <div key={r.id} className="sd-inquiry-row">
                      <Avatar name={r.buyer_name} size={36} />
                      <div className="sd-inq-body">
                        <div className="sd-inq-name">{r.buyer_name}</div>
                        <div className="sd-inq-contact">{r.buyer_email} · {r.phone || "—"}</div>
                        {r.message && <div className="sd-inq-msg">"{r.message}"</div>}
                      </div>
                      <div className="sd-inq-right">
                        <div className="sd-inq-stage">{STAGE_ICONS[idx]} {STAGE_LABELS[idx]}</div>
                        {r.visit_date && <div className="sd-inq-visit">📅 {fmtDate(r.visit_date)}</div>}
                        <div className="sd-inq-age">{ago(r.created_at)}</div>
                      </div>
                    </div>
                  );
                })
              }
            </div>
          )}

          {tab === "visits" && (
            <div className="sd-inquiry-list">
              {propVisits.length === 0 ? <div className="sd-empty-sm">No visits scheduled for this property</div> :
                propVisits.map(v => {
                  const dl = daysUntil(v.visit_date);
                  return (
                    <div key={v.id} className="sd-inquiry-row">
                      <div className="sd-visit-cal">
                        <div className="sd-cal-month">{new Date(v.visit_date).toLocaleString("en-IN", { month: "short" })}</div>
                        <div className="sd-cal-day">{new Date(v.visit_date).getDate()}</div>
                      </div>
                      <div className="sd-inq-body">
                        <div className="sd-inq-name">{v.name}</div>
                        <div className="sd-inq-contact">📞 {v.phone}</div>
                        {v.message && <div className="sd-inq-msg">"{v.message}"</div>}
                      </div>
                      <div className="sd-inq-right">
                        <span className={`sd-days-badge ${dl !== null && dl <= 0 ? "past" : dl !== null && dl <= 3 ? "soon" : ""}`}>
                          {dl === null ? "—" : dl < 0 ? "Past" : dl === 0 ? "Today" : dl === 1 ? "Tomorrow" : `${dl}d`}
                        </span>
                        <div className="sd-inq-age">{ago(v.created_at)}</div>
                      </div>
                    </div>
                  );
                })
              }
            </div>
          )}

          {tab === "interest" && (
            <div className="sd-modal-2col">
              <div className="sd-msec">
                <div className="sd-msec-lbl">Wishlisted By ({propWishlist.length})</div>
                {propWishlist.length === 0 ? <div className="sd-empty-sm">Not wishlisted yet</div> :
                  propWishlist.map(w => (
                    <div key={w.id} className="sd-interest-row">
                      <Avatar name={w.user_name} size={28} />
                      <div>{w.user_name}</div>
                      <div className="sd-interest-age">{ago(w.created_at)}</div>
                    </div>
                  ))
                }
              </div>
              <div className="sd-msec">
                <div className="sd-msec-lbl">Added to Cart By ({propCart.length})</div>
                {propCart.length === 0 ? <div className="sd-empty-sm">Not in any cart yet</div> :
                  propCart.map(c => (
                    <div key={c.id} className="sd-interest-row">
                      <Avatar name={c.user_name} size={28} />
                      <div>{c.user_name}</div>
                      <div className="sd-interest-age">{ago(c.created_at)}</div>
                    </div>
                  ))
                }
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// DELETE CONFIRM MODAL
// ═══════════════════════════════════════════════════════════════════════════════
function DeleteModal({ property, onConfirm, onCancel }) {
  if (!property) return null;
  return (
    <div className="sd-overlay" onClick={onCancel}>
      <div className="sd-confirm" onClick={e => e.stopPropagation()}>
        <div className="sd-confirm-ico">🗑</div>
        <h3>Delete Property</h3>
        <p>Are you sure you want to delete <strong>"{property.title}"</strong>? This will permanently remove the listing, all images, videos, and associated data.</p>
        <div className="sd-confirm-actions">
          <button className="sd-btn sd-btn-ghost" onClick={onCancel}>Cancel</button>
          <button className="sd-btn sd-btn-danger" onClick={onConfirm}>Yes, Delete</button>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// PROFILE MODAL
// ═══════════════════════════════════════════════════════════════════════════════
function ProfileModal({ seller, stats, onClose }) {
  const [editMode, setEditMode]     = useState(false);
  const [form,     setForm]         = useState({ name: seller.name, phone: seller.phone || "" });
  return (
    <div className="sd-overlay" onClick={onClose}>
      <div className="sd-modal sd-modal-sm" onClick={e => e.stopPropagation()}>
        <div className="sd-modal-head">
          <h2 className="sd-modal-title">My Profile</h2>
          <button className="sd-close-btn" onClick={onClose}>✕</button>
        </div>
        <div className="sd-modal-body">
          <div className="sd-profile-hero">
            <Avatar name={seller.name} size={64} />
            <div className="sd-profile-name">{seller.name}</div>
            <div className="sd-profile-role">Property Seller · #{seller.id}</div>
            <div className="sd-profile-since">Member since {fmtDate(seller.created_at)}</div>
          </div>
          <div className="sd-profile-stats">
            <div className="sd-ps"><div className="sd-ps-val">{stats.total}</div><div className="sd-ps-lbl">Listings</div></div>
            <div className="sd-ps"><div className="sd-ps-val">{stats.featured}</div><div className="sd-ps-lbl">Featured</div></div>
            <div className="sd-ps"><div className="sd-ps-val">{stats.inquiries}</div><div className="sd-ps-lbl">Inquiries</div></div>
          </div>
          <div className="sd-msec" style={{ marginTop: 16 }}>
            {editMode ? (
              <>
                <div className="sd-fg"><label className="sd-flbl">Name</label><input className="sd-finput" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} /></div>
                <div className="sd-fg"><label className="sd-flbl">Phone</label><input className="sd-finput" value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} /></div>
                <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                  <button className="sd-btn sd-btn-primary sd-btn-sm" onClick={() => setEditMode(false)}>Save</button>
                  <button className="sd-btn sd-btn-ghost sd-btn-sm" onClick={() => setEditMode(false)}>Cancel</button>
                </div>
              </>
            ) : (
              <>
                <div className="sd-info-row">✉ {seller.email}</div>
                <div className="sd-info-row">📞 {form.phone || "—"}</div>
                <div className="sd-info-row">🏷 {seller.role}</div>
                <button className="sd-btn sd-btn-ghost sd-btn-sm" style={{ marginTop: 10 }} onClick={() => setEditMode(true)}>✎ Edit Profile</button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// PROPERTY CARD (listing card)
// ═══════════════════════════════════════════════════════════════════════════════
function PropertyCard({ prop, requests, visits, wishlist, cart, onView, onEdit, onDelete, onToggleFeatured }) {
  const propRequests = requests.filter(r => r.property_id === prop.id);
  const propVisits   = visits.filter(v => (v.property_ids || "").split(",").map(x => x.trim()).includes(String(prop.id)));
  const propWishlist = wishlist.filter(w => w.property_id === prop.id);
  const propCart     = cart.filter(c => c.property_id === prop.id);
  const pending      = propRequests.filter(r => r.status === "client_request").length;
  const upcoming     = propVisits.filter(v => daysUntil(v.visit_date) >= 0).length;

  return (
    <div className="sd-prop-card">
      <div className="sd-prop-thumb">
        <div className="sd-prop-emoji">🏠</div>
        <div className="sd-prop-thumb-top">
          <Badge v={prop.purpose} />
          {prop.featured === 1 && <span className="sd-featured-badge">⭐ Featured</span>}
        </div>
        {pending > 0 && <div className="sd-prop-alert-dot">{pending} new</div>}
      </div>
      <div className="sd-prop-body">
        <div className="sd-prop-name">{prop.title}</div>
        <div className="sd-prop-loc">📍 {prop.location}</div>
        <div className="sd-prop-price">{fmt(prop.price)}</div>
        <div className="sd-prop-chips">
          <Badge v={prop.type} />
          {prop.bedrooms > 0 && <span className="sd-chip-sm">🛏 {prop.bedrooms}</span>}
          {prop.bathrooms > 0 && <span className="sd-chip-sm">🚿 {prop.bathrooms}</span>}
          {prop.area && <span className="sd-chip-sm">📐 {prop.area}</span>}
        </div>
        <div className="sd-prop-metrics">
          <span className={`sd-metric ${propRequests.length > 0 ? "active" : ""}`}>💬 {propRequests.length} inquir{propRequests.length !== 1 ? "ies" : "y"}</span>
          <span className={`sd-metric ${upcoming > 0 ? "active-amber" : ""}`}>📅 {upcoming} visit{upcoming !== 1 ? "s" : ""}</span>
          <span className="sd-metric">❤ {propWishlist.length}</span>
          <span className="sd-metric">🛒 {propCart.length}</span>
        </div>
      </div>
      <div className="sd-prop-actions">
        <button className="sd-btn sd-btn-ghost sd-btn-sm" onClick={() => onView(prop)}>View</button>
        <button className="sd-btn sd-btn-secondary sd-btn-sm" onClick={() => onEdit(prop)}>✎ Edit</button>
        <button className={`sd-btn sd-btn-sm ${prop.featured ? "sd-btn-amber" : "sd-btn-ghost"}`} onClick={() => onToggleFeatured(prop)}>{prop.featured ? "⭐" : "☆"}</button>
        <button className="sd-btn sd-btn-danger sd-btn-sm" onClick={() => onDelete(prop)}>🗑</button>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// PAGE: DASHBOARD
// ═══════════════════════════════════════════════════════════════════════════════
function DashboardPage({ properties, requests, visits, wishlist, cart, onTab, onViewProp }) {
  const totalVal      = properties.reduce((s, p) => s + (p.price || 0), 0);
  const featuredCount = properties.filter(p => p.featured).length;
  const pendingInq    = requests.filter(r => r.status === "client_request").length;
  const upcomingVis   = visits.filter(v => daysUntil(v.visit_date) >= 0).length;
  const totalWishlist = wishlist.length;
  const totalCart     = cart.length;
  const closedDeals   = requests.filter(r => ["feedback", "complaint_closed"].includes(r.status)).length;

  // top properties by engagement
  const topProps = properties.map(p => ({
    ...p,
    score: requests.filter(r => r.property_id === p.id).length * 3 +
      visits.filter(v => (v.property_ids || "").split(",").includes(String(p.id))).length * 2 +
      wishlist.filter(w => w.property_id === p.id).length +
      cart.filter(c => c.property_id === p.id).length,
  })).sort((a, b) => b.score - a.score).slice(0, 5);

  // new inquiries (client_request status)
  const newInquiries = requests.filter(r => r.status === "client_request").slice(0, 5);

  // stage breakdown
  const stageBreak = STAGES.map((s, i) => ({ label: STAGE_LABELS[i], icon: STAGE_ICONS[i], count: requests.filter(r => r.status === s).length }));

  return (
    <div className="sd-page">
      {pendingInq > 0 && (
        <div className="sd-alert-bar">
          <span>🔔</span>
          <span><strong>{pendingInq} new buyer inquir{pendingInq > 1 ? "ies" : "y"}</strong> waiting on your properties</span>
          <button className="sd-alert-link" onClick={() => onTab("inquiries")}>Review now →</button>
        </div>
      )}

      <div className="sd-stats-row">
        <StatCard icon="🏠" label="Total Listings"   value={properties.length} accent="blue"   sub={`${featuredCount} featured`} onClick={() => onTab("listings")} />
        <StatCard icon="💰" label="Portfolio Value"  value={fmt(totalVal)}     accent="gold"   sub="All properties" />
        <StatCard icon="💬" label="New Inquiries"    value={pendingInq}        accent="red"    sub="Awaiting review" onClick={() => onTab("inquiries")} />
        <StatCard icon="📅" label="Upcoming Visits"  value={upcomingVis}       accent="amber"  sub="Scheduled"       onClick={() => onTab("visits")} />
        <StatCard icon="❤"  label="Wishlisted"       value={totalWishlist}     accent="purple" sub="By buyers" />
        <StatCard icon="✅" label="Deals Closed"     value={closedDeals}       accent="green"  sub="Completed" />
      </div>

      <div className="sd-dash-grid">
        {/* New inquiries */}
        <div className="sd-panel">
          <SectionHead title="New Inquiries" count={pendingInq} action={() => onTab("inquiries")} />
          {newInquiries.length === 0
            ? <div className="sd-empty-sm">No new inquiries — share your listings to get interest!</div>
            : newInquiries.map(r => {
                const prop = properties.find(p => p.id === r.property_id);
                return (
                  <div key={r.id} className="sd-inq-mini-row">
                    <Avatar name={r.buyer_name} size={32} />
                    <div className="sd-inq-mini-body">
                      <div className="sd-inq-mini-name">{r.buyer_name}</div>
                      <div className="sd-inq-mini-prop">🏠 {prop?.title || `Property #${r.property_id}`}</div>
                      {r.message && <div className="sd-inq-mini-msg">"{r.message}"</div>}
                    </div>
                    <div className="sd-inq-mini-right">
                      {r.visit_date && <div className="sd-inq-mini-visit">📅 {fmtDate(r.visit_date)}</div>}
                      <div className="sd-inq-mini-age">{ago(r.created_at)}</div>
                    </div>
                  </div>
                );
              })
          }
        </div>

        {/* Top properties */}
        <div className="sd-panel">
          <SectionHead title="Top Properties" action={() => onTab("listings")} />
          {topProps.map((p, i) => (
            <div key={p.id} className="sd-top-prop-row" onClick={() => onViewProp(p)}>
              <div className="sd-top-rank">#{i + 1}</div>
              <div className="sd-top-info">
                <div className="sd-top-name">{p.title}</div>
                <div className="sd-top-loc">📍 {p.location} · {fmt(p.price)}</div>
              </div>
              <div className="sd-top-score">
                <div className="sd-top-score-val">{p.score}</div>
                <div className="sd-top-score-lbl">score</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Upcoming visits */}
      <div className="sd-panel">
        <SectionHead title="Upcoming Site Visits" count={upcomingVis} action={() => onTab("visits")} />
        {visits.filter(v => daysUntil(v.visit_date) >= 0).length === 0
          ? <div className="sd-empty-sm">No upcoming visits scheduled</div>
          : <div className="sd-visit-mini-table">
              {visits.filter(v => daysUntil(v.visit_date) >= 0).slice(0, 5).map(v => {
                const dl = daysUntil(v.visit_date);
                const propNames = (v.property_ids || "").split(",").map(id => {
                  const p = properties.find(x => x.id === parseInt(id));
                  return p?.title || `#${id}`;
                }).join(", ");
                return (
                  <div key={v.id} className="sd-visit-mini-row">
                    <div className="sd-visit-cal-mini">
                      <div className="sd-cal-month">{new Date(v.visit_date).toLocaleString("en-IN", { month: "short" })}</div>
                      <div className="sd-cal-day">{new Date(v.visit_date).getDate()}</div>
                    </div>
                    <div className="sd-visit-mini-info">
                      <div className="sd-visit-mini-name">{v.name}</div>
                      <div className="sd-visit-mini-props">🏠 {propNames}</div>
                    </div>
                    <div className="sd-visit-mini-meta">
                      <span className={`sd-days-badge ${dl <= 0 ? "past" : dl <= 1 ? "today" : dl <= 3 ? "soon" : ""}`}>{dl === 0 ? "Today" : dl === 1 ? "Tomorrow" : `${dl}d`}</span>
                      <div className="sd-visit-mini-phone">{v.phone}</div>
                    </div>
                  </div>
                );
              })}
            </div>
        }
      </div>

      {/* Inquiry pipeline */}
      <div className="sd-panel">
        <SectionHead title="Deal Pipeline" />
        <div className="sd-funnel-row">
          {stageBreak.map((s, i) => (
            <div key={s.label} className={`sd-funnel-cell ${s.count > 0 ? "has-data" : ""}`}>
              <div className="sd-funnel-ico">{s.icon}</div>
              <div className="sd-funnel-val">{s.count}</div>
              <div className="sd-funnel-lbl">{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Buyer interest summary */}
      <div className="sd-dash-grid">
        <div className="sd-panel">
          <SectionHead title="Wishlist Activity" count={wishlist.length} />
          {wishlist.length === 0 ? <div className="sd-empty-sm">No wishlist activity yet</div> :
            wishlist.slice(0, 5).map(w => {
              const p = properties.find(x => x.id === w.property_id);
              return (
                <div key={w.id} className="sd-interest-mini-row">
                  <Avatar name={w.user_name} size={28} />
                  <div className="sd-interest-mini-body">
                    <div>{w.user_name}</div>
                    <div className="sd-interest-mini-prop">❤ {p?.title || `Property #${w.property_id}`}</div>
                  </div>
                  <div className="sd-interest-mini-age">{ago(w.created_at)}</div>
                </div>
              );
            })
          }
        </div>
        <div className="sd-panel">
          <SectionHead title="Cart Activity" count={cart.length} />
          {cart.length === 0 ? <div className="sd-empty-sm">No cart activity yet</div> :
            cart.slice(0, 5).map(c => {
              const p = properties.find(x => x.id === c.property_id);
              return (
                <div key={c.id} className="sd-interest-mini-row">
                  <Avatar name={c.user_name} size={28} />
                  <div className="sd-interest-mini-body">
                    <div>{c.user_name}</div>
                    <div className="sd-interest-mini-prop">🛒 {p?.title || `Property #${c.property_id}`}</div>
                  </div>
                  <div className="sd-interest-mini-age">{ago(c.created_at)}</div>
                </div>
              );
            })
          }
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// PAGE: MY LISTINGS
// ═══════════════════════════════════════════════════════════════════════════════
function ListingsPage({ properties, requests, visits, wishlist, cart, onView, onEdit, onDelete, onToggleFeatured, onAdd }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort,   setSort]   = useState("newest");
  const [view,   setView]   = useState("grid");

  const filtered = useMemo(() => {
    return properties.filter(p => {
      if (filter === "buy"      && p.purpose !== "buy")   return false;
      if (filter === "rent"     && p.purpose !== "rent")  return false;
      if (filter === "featured" && !p.featured)           return false;
      if (search) {
        const q = search.toLowerCase();
        return p.title?.toLowerCase().includes(q) || p.location?.toLowerCase().includes(q) || p.type?.toLowerCase().includes(q);
      }
      return true;
    }).sort((a, b) => {
      if (sort === "newest")   return new Date(b.created_at) - new Date(a.created_at);
      if (sort === "price_hi") return (b.price || 0) - (a.price || 0);
      if (sort === "price_lo") return (a.price || 0) - (b.price || 0);
      if (sort === "inquiries") return requests.filter(r => r.property_id === b.id).length - requests.filter(r => r.property_id === a.id).length;
      return 0;
    });
  }, [properties, search, filter, sort, requests]);

  return (
    <div className="sd-page">
      <div className="sd-toolbar">
        <div className="sd-toolbar-search">
          <span>🔍</span>
          <input className="sd-search-inp" placeholder="Search title, location, type…" value={search} onChange={e => setSearch(e.target.value)} />
          {search && <button className="sd-clear-btn" onClick={() => setSearch("")}>×</button>}
        </div>
        <select className="sd-select" value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="all">All Listings</option>
          <option value="buy">For Sale</option>
          <option value="rent">For Rent</option>
          <option value="featured">Featured Only</option>
        </select>
        <select className="sd-select" value={sort} onChange={e => setSort(e.target.value)}>
          <option value="newest">Newest First</option>
          <option value="price_hi">Price: High→Low</option>
          <option value="price_lo">Price: Low→High</option>
          <option value="inquiries">Most Inquiries</option>
        </select>
        <div className="sd-view-toggle">
          <button className={`sd-vt ${view === "grid" ? "active" : ""}`} onClick={() => setView("grid")}>⊞</button>
          <button className={`sd-vt ${view === "list" ? "active" : ""}`} onClick={() => setView("list")}>≡</button>
        </div>
        <button className="sd-btn sd-btn-primary" onClick={onAdd}>+ Add Property</button>
        <div className="sd-toolbar-count">{filtered.length} listing{filtered.length !== 1 ? "s" : ""}</div>
      </div>

      {view === "grid"
        ? <div className="sd-listings-grid">
            {filtered.map(p => (
              <PropertyCard key={p.id} prop={p} requests={requests} visits={visits} wishlist={wishlist} cart={cart}
                onView={onView} onEdit={onEdit} onDelete={onDelete} onToggleFeatured={onToggleFeatured} />
            ))}
          </div>
        : <div className="sd-listings-table-wrap">
            <table className="sd-listings-table">
              <thead><tr><th>#</th><th>Property</th><th>Price</th><th>Type</th><th>Purpose</th><th>Location</th><th>Inquiries</th><th>Visits</th><th>Wishlist</th><th>Featured</th><th>Listed</th><th>Actions</th></tr></thead>
              <tbody>
                {filtered.map(p => {
                  const inqs = requests.filter(r => r.property_id === p.id).length;
                  const vis  = visits.filter(v => (v.property_ids || "").split(",").includes(String(p.id))).length;
                  const wl   = wishlist.filter(w => w.property_id === p.id).length;
                  return (
                    <tr key={p.id} onClick={() => onView(p)} style={{ cursor: "pointer" }}>
                      <td className="sd-td-mono">#{p.id}</td>
                      <td className="sd-td-name"><span>🏠</span> {p.title}</td>
                      <td className="sd-td-val">{fmt(p.price)}</td>
                      <td><Badge v={p.type} /></td>
                      <td><Badge v={p.purpose} /></td>
                      <td>📍 {p.location}</td>
                      <td><span className={inqs > 0 ? "sd-td-active" : ""}>{inqs}</span></td>
                      <td>{vis}</td>
                      <td>{wl}</td>
                      <td>{p.featured ? <span className="sd-badge sd-badge-gold">⭐ Yes</span> : <span className="sd-badge sd-badge-gray">No</span>}</td>
                      <td className="sd-td-muted">{fmtDate(p.created_at)}</td>
                      <td>
                        <div className="sd-td-actions" onClick={e => e.stopPropagation()}>
                          <button className="sd-act-btn sd-act-edit"   onClick={() => onEdit(p)}>✎</button>
                          <button className="sd-act-btn sd-act-feat"   onClick={() => onToggleFeatured(p)}>{p.featured ? "⭐" : "☆"}</button>
                          <button className="sd-act-btn sd-act-delete" onClick={() => onDelete(p)}>🗑</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
      }
      {filtered.length === 0 && (
        <div className="sd-empty-full"><div style={{ fontSize: 40, opacity: .3 }}>🏠</div><p>No listings found</p><button className="sd-btn sd-btn-primary" onClick={onAdd}>+ Add Your First Property</button></div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// PAGE: INQUIRIES
// ═══════════════════════════════════════════════════════════════════════════════
function InquiriesPage({ requests, properties }) {
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    return requests.filter(r => {
      if (filter !== "all" && r.status !== filter) return false;
      if (search) {
        const q = search.toLowerCase();
        const p = properties.find(x => x.id === r.property_id);
        return r.buyer_name?.toLowerCase().includes(q) || p?.title?.toLowerCase().includes(q) || r.message?.toLowerCase().includes(q);
      }
      return true;
    }).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }, [requests, filter, search, properties]);

  return (
    <div className="sd-page">
      <div className="sd-toolbar">
        <div className="sd-toolbar-search">
          <span>🔍</span>
          <input className="sd-search-inp" placeholder="Search buyer, property, message…" value={search} onChange={e => setSearch(e.target.value)} />
          {search && <button className="sd-clear-btn" onClick={() => setSearch("")}>×</button>}
        </div>
        <select className="sd-select" value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="all">All Stages</option>
          {STAGES.map((s, i) => <option key={s} value={s}>{STAGE_LABELS[i]}</option>)}
        </select>
        <div className="sd-toolbar-count">{filtered.length} request{filtered.length !== 1 ? "s" : ""}</div>
      </div>

      <div className="sd-inquiry-full-list">
        {filtered.length === 0 ? <div className="sd-empty-full"><div style={{ fontSize: 40, opacity: .3 }}>💬</div><p>No inquiries match your filter</p></div> :
          filtered.map(r => {
            const prop = properties.find(p => p.id === r.property_id);
            const idx  = STAGES.indexOf(r.status);
            const dl   = daysUntil(r.visit_date);
            return (
              <div key={r.id} className="sd-inq-full-card">
                <div className="sd-inq-full-head">
                  <Avatar name={r.buyer_name} size={42} />
                  <div className="sd-inq-full-buyer">
                    <div className="sd-inq-full-name">{r.buyer_name}</div>
                    <div className="sd-inq-full-contact">{r.buyer_email} · {r.phone || "—"}</div>
                  </div>
                  <div className="sd-inq-full-prop">
                    <div className="sd-inq-full-prop-name">🏠 {prop?.title || `Property #${r.property_id}`}</div>
                    <div className="sd-inq-full-prop-price">{prop ? fmt(prop.price) : "—"} · {prop?.location}</div>
                  </div>
                  <div className="sd-inq-full-right">
                    <div className="sd-inq-stage-badge">{STAGE_ICONS[idx >= 0 ? idx : 0]} {STAGE_LABELS[idx >= 0 ? idx : 0]}</div>
                    {r.visit_date && (
                      <div className={`sd-inq-visit-badge ${dl !== null && dl <= 3 && dl >= 0 ? "urgent" : ""}`}>
                        📅 {fmtDate(r.visit_date)} {dl !== null && dl >= 0 && dl <= 3 && <strong>({dl === 0 ? "Today!" : `${dl}d`})</strong>}
                      </div>
                    )}
                    <div className="sd-inq-age">{ago(r.created_at)}</div>
                  </div>
                </div>
                {r.message && <div className="sd-inq-full-msg">"{r.message}"</div>}
                {/* progress bar */}
                <div className="sd-inq-progress">
                  <div className="sd-inq-progress-track">
                    <div className="sd-inq-progress-fill" style={{ width: `${Math.max(5, ((idx >= 0 ? idx : 0) / (STAGES.length - 1)) * 100)}%` }} />
                  </div>
                  <span className="sd-inq-pct">{Math.round(((idx >= 0 ? idx : 0) / (STAGES.length - 1)) * 100)}%</span>
                </div>
                <div className="sd-inq-stage-row">
                  {STAGES.map((s, i) => (
                    <div key={s} className={`sd-inq-stage-dot ${i < idx ? "done" : i === idx ? "active" : ""}`} title={STAGE_LABELS[i]}>
                      {i < idx ? "✓" : STAGE_ICONS[i]}
                    </div>
                  ))}
                </div>
              </div>
            );
          })
        }
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// PAGE: VISITS
// ═══════════════════════════════════════════════════════════════════════════════
function VisitsPage({ visits, properties }) {
  const now      = new Date();
  const upcoming = visits.filter(v => new Date(v.visit_date) >= now).sort((a, b) => new Date(a.visit_date) - new Date(b.visit_date));
  const past     = visits.filter(v => new Date(v.visit_date) < now).sort((a, b) => new Date(b.visit_date) - new Date(a.visit_date));

  const resolvePropNames = (ids) =>
    (ids || "").split(",").map(id => {
      const p = properties.find(x => x.id === parseInt(id.trim()));
      return p ? { id: p.id, title: p.title, price: p.price, location: p.location } : { id, title: `Property #${id}`, price: null, location: "" };
    });

  return (
    <div className="sd-page">
      {upcoming.length > 0 && (
        <>
          <div className="sd-section-hd">Upcoming Visits <span className="sd-section-cnt">{upcoming.length}</span></div>
          <div className="sd-visits-grid">
            {upcoming.map(v => {
              const dl    = daysUntil(v.visit_date);
              const props = resolvePropNames(v.property_ids);
              return (
                <div key={v.id} className={`sd-visit-card ${dl === 0 ? "today" : dl <= 1 ? "tomorrow" : dl <= 3 ? "soon" : ""}`}>
                  <div className="sd-vc-head">
                    <div className="sd-vc-cal">
                      <div className="sd-cal-month">{new Date(v.visit_date).toLocaleString("en-IN", { month: "short" })}</div>
                      <div className="sd-cal-day">{new Date(v.visit_date).getDate()}</div>
                      <div className="sd-cal-year">{new Date(v.visit_date).getFullYear()}</div>
                    </div>
                    <div className="sd-vc-info">
                      <div className="sd-vc-name">{v.name}</div>
                      <div className="sd-vc-meta">📞 {v.phone}</div>
                      <div className="sd-vc-meta">📅 {fmtDate(v.visit_date)}</div>
                    </div>
                    <span className={`sd-days-badge ${dl === 0 ? "today" : dl <= 1 ? "tomorrow" : dl <= 3 ? "soon" : ""}`}>
                      {dl === 0 ? "TODAY" : dl === 1 ? "TMR" : `${dl}d`}
                    </span>
                  </div>
                  {v.message && <div className="sd-vc-msg">"{v.message}"</div>}
                  <div className="sd-vc-props">
                    {props.map(p => (
                      <div key={p.id} className="sd-vc-prop-chip">
                        <span>🏠</span>
                        <div>
                          <div style={{ fontWeight: 500, fontSize: 12 }}>{p.title}</div>
                          <div style={{ fontSize: 10, color: "var(--t3)" }}>{p.location} · {p.price ? fmt(p.price) : "—"}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="sd-vc-foot">
                    <a href={`tel:${v.phone}`} className="sd-btn sd-btn-secondary sd-btn-sm">📞 Call {v.name}</a>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {past.length > 0 && (
        <>
          <div className="sd-section-hd" style={{ marginTop: 24 }}>Past Visits <span className="sd-section-cnt">{past.length}</span></div>
          <div className="sd-past-visits-wrap">
            {past.map(v => (
              <div key={v.id} className="sd-past-row">
                <div className="sd-past-date">{fmtDate(v.visit_date)}</div>
                <div className="sd-past-name">{v.name}</div>
                <div className="sd-past-phone">{v.phone}</div>
                <div className="sd-past-props">{v.property_ids}</div>
                {v.message && <div className="sd-past-msg">"{v.message}"</div>}
                <span className="sd-badge sd-badge-gray">Past</span>
              </div>
            ))}
          </div>
        </>
      )}

      {upcoming.length === 0 && past.length === 0 && (
        <div className="sd-empty-full"><div style={{ fontSize: 40, opacity: .3 }}>📅</div><p>No visits scheduled yet</p></div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// PAGE: ANALYTICS
// ═══════════════════════════════════════════════════════════════════════════════
function AnalyticsPage({ properties, requests, visits, wishlist, cart }) {
  const totalVal       = properties.reduce((s, p) => s + (p.price || 0), 0);
  const avgPrice       = properties.length > 0 ? totalVal / properties.length : 0;
  const featuredCount  = properties.filter(p => p.featured).length;
  const byPurpose      = { buy: properties.filter(p => p.purpose === "buy").length, rent: properties.filter(p => p.purpose === "rent").length };
  const byType         = PROP_TYPES.map(t => ({ type: t, count: properties.filter(p => p.type === t).length })).filter(x => x.count > 0);
  const maxType        = Math.max(...byType.map(x => x.count), 1);
  const byStage        = STAGES.map((s, i) => ({ label: STAGE_LABELS[i], icon: STAGE_ICONS[i], count: requests.filter(r => r.status === s).length }));
  const maxStage       = Math.max(...byStage.map(x => x.count), 1);

  // per-property engagement
  const propEngagement = properties.map(p => ({
    ...p,
    inqs:  requests.filter(r => r.property_id === p.id).length,
    vis:   visits.filter(v => (v.property_ids || "").split(",").includes(String(p.id))).length,
    wl:    wishlist.filter(w => w.property_id === p.id).length,
    crt:   cart.filter(c => c.property_id === p.id).length,
  })).sort((a, b) => (b.inqs + b.vis + b.wl + b.crt) - (a.inqs + a.vis + a.wl + a.crt));

  return (
    <div className="sd-page">
      <div className="sd-stats-row">
        <StatCard icon="🏠" label="Total Listings"  value={properties.length} accent="blue"   />
        <StatCard icon="💰" label="Portfolio Value" value={fmt(totalVal)}     accent="gold"   />
        <StatCard icon="📊" label="Avg. Price"      value={fmt(avgPrice)}     accent="purple" />
        <StatCard icon="⭐" label="Featured"         value={featuredCount}     accent="amber"  sub={`of ${properties.length}`} />
        <StatCard icon="💬" label="Total Inquiries" value={requests.length}   accent="red"    />
        <StatCard icon="📅" label="Total Visits"    value={visits.length}     accent="cyan"   />
      </div>

      <div className="sd-analytics-grid">
        {/* Purpose split */}
        <div className="sd-panel">
          <SectionHead title="By Purpose" />
          <div className="sd-analytics-body">
            {[{ label: "For Sale", val: byPurpose.buy, color: "var(--green)" }, { label: "For Rent", val: byPurpose.rent, color: "var(--blue)" }].map(item => (
              <div key={item.label} className="sd-bar-row">
                <div className="sd-bar-label">{item.label}</div>
                <div className="sd-bar-track"><div className="sd-bar-fill" style={{ width: `${(item.val / properties.length) * 100}%`, background: item.color }} /></div>
                <div className="sd-bar-val">{item.val}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Type breakdown */}
        <div className="sd-panel">
          <SectionHead title="By Property Type" />
          <div className="sd-analytics-body">
            {byType.map(t => (
              <div key={t.type} className="sd-bar-row">
                <div className="sd-bar-label">{t.type}</div>
                <div className="sd-bar-track"><div className="sd-bar-fill" style={{ width: `${(t.count / maxType) * 100}%`, background: "var(--acc)" }} /></div>
                <div className="sd-bar-val">{t.count}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Stage pipeline */}
        <div className="sd-panel sd-panel-full">
          <SectionHead title="Inquiry Stage Breakdown" />
          <div className="sd-analytics-body">
            {byStage.map(s => (
              <div key={s.label} className="sd-bar-row">
                <div className="sd-bar-label">{s.icon} {s.label}</div>
                <div className="sd-bar-track"><div className="sd-bar-fill" style={{ width: `${Math.max(3, (s.count / maxStage) * 100)}%`, background: "var(--blue)" }} /></div>
                <div className="sd-bar-val">{s.count}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Per-property engagement table */}
      <div className="sd-panel">
        <SectionHead title="Property Engagement Overview" />
        <div className="sd-engagement-table-wrap">
          <table className="sd-engagement-table">
            <thead><tr><th>Property</th><th>Price</th><th>Type</th><th>Inquiries</th><th>Visits</th><th>Wishlisted</th><th>In Cart</th><th>Total Score</th></tr></thead>
            <tbody>
              {propEngagement.map(p => {
                const score = p.inqs * 3 + p.vis * 2 + p.wl + p.crt;
                const maxScore = propEngagement[0] ? propEngagement[0].inqs * 3 + propEngagement[0].vis * 2 + propEngagement[0].wl + propEngagement[0].crt : 1;
                return (
                  <tr key={p.id}>
                    <td className="sd-td-name"><span>🏠</span> {p.title}</td>
                    <td className="sd-td-val">{fmt(p.price)}</td>
                    <td><Badge v={p.type} /></td>
                    <td><span className={p.inqs > 0 ? "sd-td-active" : "sd-td-muted"}>{p.inqs}</span></td>
                    <td><span className={p.vis > 0 ? "sd-td-active" : "sd-td-muted"}>{p.vis}</span></td>
                    <td><span className={p.wl > 0 ? "sd-td-active" : "sd-td-muted"}>{p.wl}</span></td>
                    <td><span className={p.crt > 0 ? "sd-td-active" : "sd-td-muted"}>{p.crt}</span></td>
                    <td>
                      <div className="sd-score-cell">
                        <div className="sd-score-bar" style={{ width: `${(score / Math.max(maxScore, 1)) * 100}%` }} />
                        <span>{score}</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════
export default function SellerDashboard() {
  const stored = (() => { try { return JSON.parse(localStorage.getItem("user")); } catch { return null; } })();
  const seller = stored?.role === "seller" ? stored : MOCK_SELLER;

  const [tab,         setTab]         = useState("dashboard");
  const [properties,  setProperties]  = useState([]);
  const [requests,    setRequests]    = useState([]);
  const [visits,      setVisits]      = useState([]);
  const [wishlist,    setWishlist]    = useState([]);
  const [cart,        setCart]        = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [toasts,      setToasts]      = useState([]);

  // modals
  const [showForm,     setShowForm]     = useState(false);
  const [editProperty, setEditProperty] = useState(null);
  const [viewProperty, setViewProperty] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [showProfile,  setShowProfile]  = useState(false);

  const toast = useCallback((msg, type = "success") => {
    const id = Date.now();
    setToasts(p => [...p, { id, msg, type }]);
    setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), 3500);
  }, []);

  const fetchAll = useCallback(async () => {
    try {
      const [pr, rq, vi, wl, ct] = await Promise.all([
        axios.get(`${API}/seller/properties/${seller.id}`),
        axios.get(`${API}/seller/requests/${seller.id}`),
        axios.get(`${API}/seller/visits/${seller.id}`),
        axios.get(`${API}/seller/wishlist/${seller.id}`),
        axios.get(`${API}/seller/cart/${seller.id}`),
      ]);
      setProperties(pr.data); setRequests(rq.data); setVisits(vi.data); setWishlist(wl.data); setCart(ct.data);
    } catch {
      setProperties(MOCK_PROPERTIES); setRequests(MOCK_REQUESTS);
      setVisits(MOCK_VISITS);          setWishlist(MOCK_WISHLIST); setCart(MOCK_CART);
    } finally { setLoading(false); }
  }, [seller.id]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // CRUD handlers
  const handleSaveProperty = async (form, editId) => {
    if (editId) {
      setProperties(p => p.map(x => x.id === editId ? { ...x, ...form } : x));
      toast("Property updated successfully");
    } else {
      const newProp = { ...form, id: Date.now(), created_at: new Date().toISOString(), images: [], videos: [], amenities: form.amenities || [] };
      setProperties(p => [newProp, ...p]);
      toast("Property listed successfully! 🎉");
    }
  };

  const handleDelete = async (property) => {
    try { await axios.delete(`${API}/seller/property/${property.id}`); } catch {}
    setProperties(p => p.filter(x => x.id !== property.id));
    setDeleteTarget(null);
    toast(`"${property.title}" deleted`, "error");
  };

  const handleToggleFeatured = async (property) => {
    try { await axios.put(`${API}/seller/property/${property.id}/featured`, { featured: property.featured ? 0 : 1 }); } catch {}
    setProperties(p => p.map(x => x.id === property.id ? { ...x, featured: x.featured ? 0 : 1 } : x));
    toast(property.featured ? "Removed from featured listings" : "Added to featured listings ⭐");
  };

  const pendingInq   = requests.filter(r => r.status === "client_request").length;
  const upcomingVis  = visits.filter(v => daysUntil(v.visit_date) >= 0).length;

  const navItems = [
    { id: "dashboard",  icon: "⊞", label: "Dashboard" },
    { id: "listings",   icon: "🏠", label: "My Listings",     badge: null },
    { id: "inquiries",  icon: "💬", label: "Inquiries",        badge: pendingInq || null },
    { id: "visits",     icon: "📅", label: "Site Visits",      badge: upcomingVis || null },
    { id: "analytics",  icon: "📊", label: "Analytics" },
  ];

  const tabTitles = { dashboard: "Dashboard", listings: "My Listings", inquiries: "Buyer Inquiries", visits: "Site Visits", analytics: "Analytics" };

  if (loading) return (
    <>
      <style>{CSS}</style>
      <div className="sd-loading"><div className="sd-spinner" /><span>Loading your seller workspace…</span></div>
    </>
  );

  return (
    <>
      <style>{CSS}</style>
      <div className={`sd-shell ${sidebarOpen ? "" : "sd-collapsed"}`}>

        {/* ── Sidebar ── */}
        <aside className="sd-sidebar">
          <div className="sd-sb-brand">
            <div className="sd-sb-logo">🏡</div>
            <div className="sd-sb-brand-text">
              <div className="sd-sb-brand-name">EstateHub</div>
              <div className="sd-sb-brand-sub">Seller Portal</div>
            </div>
            <button className="sd-sb-toggle" onClick={() => setSidebarOpen(p => !p)}>{sidebarOpen ? "‹" : "›"}</button>
          </div>

          <nav className="sd-sb-nav">
            {navItems.map(item => (
              <button key={item.id} className={`sd-sb-item ${tab === item.id ? "active" : ""}`} onClick={() => setTab(item.id)}>
                <span className="sd-sb-icon">{item.icon}</span>
                <span className="sd-sb-lbl">{item.label}</span>
                {item.badge ? <span className="sd-sb-badge">{item.badge}</span> : null}
              </button>
            ))}
          </nav>

          <div className="sd-sb-foot">
            <button className="sd-sb-item" onClick={() => setShowForm(true)}>
              <span className="sd-sb-icon">+</span>
              <span className="sd-sb-lbl">Add Property</span>
            </button>
            <button className="sd-sb-item sd-sb-profile-btn" onClick={() => setShowProfile(true)}>
              <Avatar name={seller.name} size={24} />
              <div className="sd-sb-user">
                <div className="sd-sb-uname">{seller.name}</div>
                <div className="sd-sb-urole">Seller · #{seller.id}</div>
              </div>
            </button>
            <button className="sd-sb-item sd-sb-logout" onClick={() => { localStorage.removeItem("user"); window.location.href = "/login"; }}>
              <span className="sd-sb-icon">⏻</span>
              <span className="sd-sb-lbl">Logout</span>
            </button>
          </div>
        </aside>

        {/* ── Main ── */}
        <main className="sd-main">
          <header className="sd-topbar">
            <div>
              <div className="sd-topbar-title">{tabTitles[tab]}</div>
              <div className="sd-topbar-sub">
                {tab === "dashboard"  && `Welcome back, ${seller.name} · ${properties.length} active listing${properties.length !== 1 ? "s" : ""}`}
                {tab === "listings"   && `${properties.length} total · ${properties.filter(p => p.featured).length} featured`}
                {tab === "inquiries"  && `${requests.length} total · ${pendingInq} new`}
                {tab === "visits"     && `${visits.length} total · ${upcomingVis} upcoming`}
                {tab === "analytics"  && `Portfolio overview & engagement metrics`}
              </div>
            </div>
            <div className="sd-topbar-right">
              <button className="sd-topbar-btn" onClick={fetchAll} title="Refresh">↻</button>
              <button className="sd-btn sd-btn-primary sd-btn-sm" onClick={() => { setEditProperty(null); setShowForm(true); }}>+ List Property</button>
              <button className="sd-topbar-avatar" onClick={() => setShowProfile(true)}>{seller.name?.[0]}</button>
            </div>
          </header>

          <div className="sd-body">
            {tab === "dashboard" && <DashboardPage properties={properties} requests={requests} visits={visits} wishlist={wishlist} cart={cart} onTab={setTab} onViewProp={setViewProperty} />}
            {tab === "listings"  && <ListingsPage  properties={properties} requests={requests} visits={visits} wishlist={wishlist} cart={cart} onView={setViewProperty} onEdit={p => { setEditProperty(p); setShowForm(true); }} onDelete={setDeleteTarget} onToggleFeatured={handleToggleFeatured} onAdd={() => { setEditProperty(null); setShowForm(true); }} />}
            {tab === "inquiries" && <InquiriesPage requests={requests} properties={properties} />}
            {tab === "visits"    && <VisitsPage    visits={visits} properties={properties} />}
            {tab === "analytics" && <AnalyticsPage properties={properties} requests={requests} visits={visits} wishlist={wishlist} cart={cart} />}
          </div>
        </main>
      </div>

      {/* Modals */}
      {showForm     && <PropertyFormModal property={editProperty} onClose={() => { setShowForm(false); setEditProperty(null); }} onSave={handleSaveProperty} />}
      {viewProperty && <PropertyViewModal property={viewProperty} requests={requests} visits={visits} wishlist={wishlist} cart={cart} onClose={() => setViewProperty(null)} onEdit={p => { setViewProperty(null); setEditProperty(p); setShowForm(true); }} onToggleFeatured={handleToggleFeatured} onDelete={p => { setViewProperty(null); setDeleteTarget(p); }} />}
      {deleteTarget && <DeleteModal property={deleteTarget} onConfirm={() => handleDelete(deleteTarget)} onCancel={() => setDeleteTarget(null)} />}
      {showProfile  && <ProfileModal seller={seller} stats={{ total: properties.length, featured: properties.filter(p => p.featured).length, inquiries: requests.length }} onClose={() => setShowProfile(false)} />}
      <Toast toasts={toasts} remove={id => setToasts(p => p.filter(t => t.id !== id))} />
    <RealTimeChat />
    </>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// STYLES
// ═══════════════════════════════════════════════════════════════════════════════
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600;700&family=Geist+Mono:wght@400;500&display=swap');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
:root{
  --bg:#090909;--surf:#101010;--elev:#181818;--card:#121212;--hover:#1e1e1e;--sub:#141414;
  --b0:#1c1c1c;--b1:#242424;--b2:#303030;--b3:#444;
  --acc:#E8A645;--acc-b:rgba(232,166,69,.10);--acc-r:rgba(232,166,69,.2);
  --blue:#3B82F6;--blue-b:rgba(59,130,246,.09);
  --green:#22C55E;--green-b:rgba(34,197,94,.09);
  --red:#EF4444;--red-b:rgba(239,68,68,.09);
  --amber:#F59E0B;--amber-b:rgba(245,158,11,.09);
  --purple:#A855F7;--purple-b:rgba(168,85,247,.09);
  --cyan:#06B6D4;--cyan-b:rgba(6,182,212,.09);
  --orange:#F97316;--orange-b:rgba(249,115,22,.09);
  --t1:#F5F5F5;--t2:#909090;--t3:#555;--t4:#303030;
  --font:'Geist',-apple-system,BlinkMacSystemFont,sans-serif;
  --mono:'Geist Mono',monospace;
  --sbw:232px;--sbc:56px;--hh:52px;
  --ease:cubic-bezier(.16,1,.3,1);
}
html{font-size:14px;}
body{font-family:var(--font);background:var(--bg);color:var(--t1);line-height:1.5;-webkit-font-smoothing:antialiased;letter-spacing:-.01em;}
a{text-decoration:none;color:inherit;}
button{font-family:var(--font);}
::-webkit-scrollbar{width:4px;height:4px;}
::-webkit-scrollbar-track{background:transparent;}
::-webkit-scrollbar-thumb{background:var(--b2);border-radius:99px;}

/* layout */
.sd-shell{display:flex;min-height:100vh;}
.sd-collapsed .sd-sidebar{width:var(--sbc);}
.sd-collapsed .sd-main{margin-left:var(--sbc);}

/* sidebar */
.sd-sidebar{width:var(--sbw);min-height:100vh;background:var(--surf);border-right:1px solid var(--b0);display:flex;flex-direction:column;position:fixed;top:0;left:0;z-index:100;transition:width .3s var(--ease);overflow:hidden;}
.sd-sb-brand{height:var(--hh);display:flex;align-items:center;padding:0 12px;gap:9px;border-bottom:1px solid var(--b0);flex-shrink:0;}
.sd-sb-logo{width:28px;height:28px;background:var(--acc);border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:14px;flex-shrink:0;color:#000;}
.sd-sb-brand-name{font-size:13px;font-weight:600;letter-spacing:-.02em;white-space:nowrap;}
.sd-sb-brand-sub{font-size:9px;color:var(--t3);text-transform:uppercase;letter-spacing:.07em;}
.sd-sb-toggle{margin-left:auto;width:22px;height:22px;background:transparent;border:1px solid var(--b1);border-radius:4px;color:var(--t3);cursor:pointer;font-size:12px;display:flex;align-items:center;justify-content:center;transition:all .12s;flex-shrink:0;}
.sd-sb-toggle:hover{background:var(--elev);color:var(--t1);}
.sd-sb-nav{flex:1;padding:8px;overflow-y:auto;overflow-x:hidden;}
.sd-sb-item{width:100%;display:flex;align-items:center;gap:8px;padding:7px 8px;border-radius:6px;border:none;background:transparent;color:var(--t2);cursor:pointer;font-size:12.5px;text-align:left;transition:all .12s;white-space:nowrap;margin-bottom:2px;letter-spacing:-.01em;}
.sd-sb-item:hover{background:var(--elev);color:var(--t1);}
.sd-sb-item.active{background:var(--elev);color:var(--t1);font-weight:500;}
.sd-sb-item.active .sd-sb-icon{color:var(--acc);}
.sd-sb-icon{font-size:14px;flex-shrink:0;width:17px;text-align:center;}
.sd-sb-lbl{flex:1;overflow:hidden;white-space:nowrap;}
.sd-sb-badge{background:var(--red);color:#fff;font-size:9px;font-weight:700;padding:1px 5px;border-radius:99px;min-width:16px;text-align:center;flex-shrink:0;}
.sd-collapsed .sd-sb-lbl,.sd-collapsed .sd-sb-badge,.sd-collapsed .sd-sb-brand-text,.sd-collapsed .sd-sb-user{opacity:0;width:0;overflow:hidden;}
.sd-sb-foot{padding:8px;border-top:1px solid var(--b0);display:flex;flex-direction:column;gap:2px;}
.sd-sb-uname{font-size:11.5px;font-weight:500;color:var(--t1);}
.sd-sb-urole{font-size:9px;color:var(--t3);}
.sd-sb-logout{color:var(--red)!important;}
.sd-sb-logout:hover{background:var(--red-b)!important;}

/* avatar */
.sd-avatar{border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:700;font-family:var(--mono);flex-shrink:0;letter-spacing:0;}

/* main */
.sd-main{margin-left:var(--sbw);flex:1;min-height:100vh;display:flex;flex-direction:column;transition:margin-left .3s var(--ease);}

/* topbar */
.sd-topbar{height:var(--hh);display:flex;align-items:center;padding:0 20px;background:var(--surf);border-bottom:1px solid var(--b0);gap:12px;position:sticky;top:0;z-index:50;}
.sd-topbar-title{font-size:14px;font-weight:600;letter-spacing:-.02em;}
.sd-topbar-sub{font-size:11px;color:var(--t3);}
.sd-topbar-right{margin-left:auto;display:flex;align-items:center;gap:7px;}
.sd-topbar-btn{width:28px;height:28px;background:transparent;border:1px solid var(--b1);border-radius:5px;color:var(--t2);cursor:pointer;font-size:14px;display:flex;align-items:center;justify-content:center;transition:all .12s;}
.sd-topbar-btn:hover{background:var(--elev);color:var(--t1);}
.sd-topbar-avatar{width:28px;height:28px;background:var(--elev);border:1px solid var(--b2);border-radius:50%;cursor:pointer;font-size:11px;font-weight:700;color:var(--t2);display:flex;align-items:center;justify-content:center;transition:all .12s;}

.sd-body{flex:1;overflow-x:hidden;}
.sd-page{padding:20px;max-width:1600px;}

/* alerts */
.sd-alert-bar{display:flex;align-items:center;gap:10px;padding:10px 14px;margin-bottom:14px;background:rgba(239,68,68,.07);border:1px solid rgba(239,68,68,.2);border-radius:8px;font-size:13px;}
.sd-alert-link{margin-left:auto;background:none;border:none;cursor:pointer;font-family:var(--font);font-size:12px;font-weight:500;color:var(--acc);}
.sd-alert-link:hover{text-decoration:underline;}

/* stats */
.sd-stats-row{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px;margin-bottom:18px;}
.sd-stat{background:var(--card);border:1px solid var(--b0);border-radius:10px;padding:14px 16px;display:flex;align-items:center;gap:12px;transition:all .12s;}
.sd-stat.sd-stat-click{cursor:pointer;}
.sd-stat:hover{border-color:var(--b1);background:var(--elev);}
.sd-stat-blue{border-top:2px solid var(--blue);}
.sd-stat-gold{border-top:2px solid var(--acc);}
.sd-stat-red{border-top:2px solid var(--red);}
.sd-stat-amber{border-top:2px solid var(--amber);}
.sd-stat-purple{border-top:2px solid var(--purple);}
.sd-stat-green{border-top:2px solid var(--green);}
.sd-stat-cyan{border-top:2px solid var(--cyan);}
.sd-stat-icon{font-size:20px;flex-shrink:0;}
.sd-stat-val{font-size:20px;font-weight:700;letter-spacing:-.03em;line-height:1;font-variant-numeric:tabular-nums;}
.sd-stat-lbl{font-size:11px;color:var(--t2);margin-top:2px;}
.sd-stat-sub{font-size:10px;color:var(--t3);}

/* panels */
.sd-dash-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:14px;}
.sd-panel{background:var(--card);border:1px solid var(--b0);border-radius:10px;overflow:hidden;margin-bottom:14px;}
.sd-panel-full{grid-column:1/-1;}
.sd-sec-head{display:flex;align-items:center;justify-content:space-between;padding:13px 15px;border-bottom:1px solid var(--b0);}
.sd-sec-title{font-size:13px;font-weight:600;letter-spacing:-.01em;display:flex;align-items:center;gap:7px;}
.sd-sec-count{background:var(--elev);border:1px solid var(--b1);border-radius:99px;font-size:10px;font-weight:700;padding:1px 6px;color:var(--t2);}
.sd-section-hd{font-size:13px;font-weight:600;letter-spacing:-.01em;margin-bottom:12px;display:flex;align-items:center;gap:8px;}
.sd-section-cnt{background:var(--elev);border:1px solid var(--b0);border-radius:99px;font-size:10px;padding:1px 6px;color:var(--t2);}

/* inquiry mini rows */
.sd-inq-mini-row{display:flex;align-items:flex-start;gap:10px;padding:11px 15px;border-bottom:1px solid var(--b0);transition:background .12s;}
.sd-inq-mini-row:last-child{border-bottom:none;}
.sd-inq-mini-row:hover{background:var(--elev);}
.sd-inq-mini-body{flex:1;min-width:0;}
.sd-inq-mini-name{font-size:13px;font-weight:500;color:var(--t1);}
.sd-inq-mini-prop{font-size:11px;color:var(--t3);margin-top:2px;}
.sd-inq-mini-msg{font-size:11px;color:var(--t2);font-style:italic;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:260px;}
.sd-inq-mini-right{text-align:right;flex-shrink:0;}
.sd-inq-mini-visit{font-size:11px;color:var(--amber);}
.sd-inq-mini-age{font-size:10px;color:var(--t4);margin-top:2px;}

/* top prop rows */
.sd-top-prop-row{display:flex;align-items:center;gap:10px;padding:10px 15px;border-bottom:1px solid var(--b0);cursor:pointer;transition:background .12s;}
.sd-top-prop-row:last-child{border-bottom:none;}
.sd-top-prop-row:hover{background:var(--elev);}
.sd-top-rank{width:22px;height:22px;background:var(--elev);border:1px solid var(--b1);border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:var(--t3);flex-shrink:0;}
.sd-top-info{flex:1;min-width:0;}
.sd-top-name{font-size:13px;font-weight:500;color:var(--t1);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.sd-top-loc{font-size:10.5px;color:var(--t3);margin-top:1px;}
.sd-top-score{text-align:right;}
.sd-top-score-val{font-size:16px;font-weight:700;color:var(--acc);font-variant-numeric:tabular-nums;}
.sd-top-score-lbl{font-size:9px;color:var(--t3);text-transform:uppercase;letter-spacing:.05em;}

/* visit mini table */
.sd-visit-mini-table{padding:4px 0;}
.sd-visit-mini-row{display:flex;align-items:center;gap:12px;padding:10px 15px;border-bottom:1px solid var(--b0);transition:background .12s;}
.sd-visit-mini-row:last-child{border-bottom:none;}
.sd-visit-mini-row:hover{background:var(--elev);}
.sd-visit-cal-mini{width:38px;background:var(--elev);border:1px solid var(--b1);border-radius:7px;text-align:center;padding:5px 0;flex-shrink:0;}
.sd-visit-mini-info{flex:1;min-width:0;}
.sd-visit-mini-name{font-size:13px;font-weight:500;color:var(--t1);}
.sd-visit-mini-props{font-size:11px;color:var(--t3);margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.sd-visit-mini-meta{text-align:right;flex-shrink:0;display:flex;flex-direction:column;align-items:flex-end;gap:3px;}
.sd-visit-mini-phone{font-size:10px;color:var(--t3);font-family:var(--mono);}
.sd-cal-month{font-size:8px;font-weight:700;color:var(--acc);text-transform:uppercase;letter-spacing:.07em;}
.sd-cal-day{font-size:17px;font-weight:700;line-height:1.1;font-variant-numeric:tabular-nums;}
.sd-cal-year{font-size:8px;color:var(--t3);}

/* funnel */
.sd-funnel-row{display:flex;padding:16px;gap:4px;overflow-x:auto;}
.sd-funnel-cell{flex:1;min-width:70px;background:var(--elev);border:1px solid var(--b0);border-radius:8px;padding:12px 6px;text-align:center;transition:all .12s;}
.sd-funnel-cell.has-data{background:var(--acc-b);border-color:var(--acc-r);}
.sd-funnel-ico{font-size:16px;margin-bottom:4px;}
.sd-funnel-val{font-size:18px;font-weight:700;font-variant-numeric:tabular-nums;color:var(--t1);}
.sd-funnel-lbl{font-size:8px;color:var(--t3);text-transform:uppercase;letter-spacing:.05em;margin-top:3px;line-height:1.3;}

/* interest rows */
.sd-interest-mini-row{display:flex;align-items:center;gap:9px;padding:9px 15px;border-bottom:1px solid var(--b0);}
.sd-interest-mini-row:last-child{border-bottom:none;}
.sd-interest-mini-body{flex:1;min-width:0;font-size:12.5px;font-weight:500;color:var(--t1);}
.sd-interest-mini-prop{font-size:11px;color:var(--t3);margin-top:1px;}
.sd-interest-mini-age{font-size:10px;color:var(--t4);}

/* toolbar */
.sd-toolbar{display:flex;gap:7px;align-items:center;flex-wrap:wrap;margin-bottom:16px;}
.sd-toolbar-search{flex:1;min-width:180px;display:flex;align-items:center;gap:7px;background:var(--elev);border:1px solid var(--b0);border-radius:7px;padding:7px 10px;transition:all .12s;}
.sd-toolbar-search:focus-within{border-color:var(--b3);}
.sd-search-inp{background:none;border:none;outline:none;color:var(--t1);font-family:var(--font);font-size:12.5px;width:100%;letter-spacing:-.01em;}
.sd-search-inp::placeholder{color:var(--t3);}
.sd-clear-btn{background:none;border:none;color:var(--t3);cursor:pointer;font-size:16px;padding:0;line-height:1;}
.sd-select{background:var(--elev);border:1px solid var(--b0);border-radius:7px;padding:7px 26px 7px 10px;color:var(--t1);font-family:var(--font);font-size:12px;outline:none;cursor:pointer;appearance:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 10 10'%3E%3Cpath fill='%23555' d='M5 7L1 2h8z'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 7px center;transition:all .12s;}
.sd-select option{background:var(--card);}
.sd-view-toggle{display:flex;border:1px solid var(--b0);border-radius:7px;overflow:hidden;}
.sd-vt{width:30px;height:30px;background:transparent;border:none;cursor:pointer;font-size:14px;color:var(--t3);transition:all .12s;}
.sd-vt.active{background:var(--elev);color:var(--t1);}
.sd-toolbar-count{font-size:11px;color:var(--t3);white-space:nowrap;}

/* property cards */
.sd-listings-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:12px;}
.sd-prop-card{background:var(--card);border:1px solid var(--b0);border-radius:10px;overflow:hidden;transition:all .15s var(--ease);}
.sd-prop-card:hover{border-color:var(--b1);transform:translateY(-2px);box-shadow:0 8px 24px rgba(0,0,0,.4);}
.sd-prop-thumb{height:100px;background:var(--elev);display:flex;align-items:center;justify-content:center;font-size:34px;position:relative;}
.sd-prop-emoji{font-size:34px;}
.sd-prop-thumb-top{position:absolute;top:8px;left:8px;display:flex;gap:4px;}
.sd-featured-badge{background:rgba(232,166,69,.2);color:var(--acc);border:1px solid rgba(232,166,69,.3);font-size:9.5px;font-weight:600;padding:2px 6px;border-radius:3px;}
.sd-prop-alert-dot{position:absolute;top:8px;right:8px;background:var(--red);color:#fff;font-size:9px;font-weight:700;padding:2px 7px;border-radius:99px;}
.sd-prop-body{padding:12px 13px;}
.sd-prop-name{font-size:13.5px;font-weight:600;color:var(--t1);letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.sd-prop-loc{font-size:11px;color:var(--t3);margin-top:2px;}
.sd-prop-price{font-size:16px;font-weight:700;color:var(--t1);margin:8px 0;letter-spacing:-.02em;font-variant-numeric:tabular-nums;}
.sd-prop-chips{display:flex;gap:4px;flex-wrap:wrap;align-items:center;margin-bottom:10px;}
.sd-chip-sm{font-size:10px;color:var(--t2);background:var(--elev);border:1px solid var(--b0);border-radius:3px;padding:1px 5px;}
.sd-prop-metrics{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;}
.sd-metric{font-size:11px;color:var(--t3);background:var(--sub);border:1px solid var(--b0);border-radius:4px;padding:2px 6px;}
.sd-metric.active{color:var(--blue);background:var(--blue-b);border-color:rgba(59,130,246,.2);}
.sd-metric.active-amber{color:var(--amber);background:var(--amber-b);border-color:rgba(245,158,11,.2);}
.sd-prop-actions{display:flex;gap:5px;padding:10px 13px;border-top:1px solid var(--b0);}

/* listings table */
.sd-listings-table-wrap{background:var(--card);border:1px solid var(--b0);border-radius:10px;overflow:hidden;}
.sd-listings-table{width:100%;border-collapse:collapse;}
.sd-listings-table thead tr{background:var(--sub);}
.sd-listings-table th{padding:9px 12px;text-align:left;font-size:9.5px;font-weight:700;color:var(--t3);letter-spacing:.06em;text-transform:uppercase;border-bottom:1px solid var(--b0);}
.sd-listings-table td{padding:11px 12px;border-bottom:1px solid var(--b0);font-size:12px;color:var(--t2);}
.sd-listings-table tbody tr:last-child td{border-bottom:none;}
.sd-listings-table tbody tr:hover td{background:rgba(255,255,255,.015);}
.sd-td-name{color:var(--t1);font-weight:500;display:flex;align-items:center;gap:6px;}
.sd-td-val{font-weight:600;color:var(--t1);font-family:var(--mono);font-size:11.5px;font-variant-numeric:tabular-nums;}
.sd-td-mono{font-family:var(--mono);font-size:11px;color:var(--t3);}
.sd-td-muted{color:var(--t3);font-size:11px;}
.sd-td-active{color:var(--green);font-weight:600;}
.sd-td-actions{display:flex;gap:4px;}
.sd-act-btn{width:26px;height:26px;border:1px solid var(--b0);background:transparent;border-radius:4px;cursor:pointer;font-size:12px;display:flex;align-items:center;justify-content:center;transition:all .12s;color:var(--t3);}
.sd-act-btn:hover{background:var(--elev);color:var(--t1);}
.sd-act-edit:hover{background:var(--blue-b);color:var(--blue);border-color:rgba(59,130,246,.2);}
.sd-act-feat:hover{background:var(--amber-b);color:var(--amber);border-color:rgba(245,158,11,.2);}
.sd-act-delete:hover{background:var(--red-b);color:var(--red);border-color:rgba(239,68,68,.2);}

/* inquiry full page */
.sd-inquiry-full-list{display:flex;flex-direction:column;gap:10px;}
.sd-inq-full-card{background:var(--card);border:1px solid var(--b0);border-radius:10px;padding:15px;transition:all .12s;}
.sd-inq-full-card:hover{border-color:var(--b1);}
.sd-inq-full-head{display:flex;align-items:flex-start;gap:12px;margin-bottom:10px;}
.sd-inq-full-buyer{flex:1;min-width:0;}
.sd-inq-full-name{font-size:14px;font-weight:600;color:var(--t1);letter-spacing:-.01em;}
.sd-inq-full-contact{font-size:11px;color:var(--t3);margin-top:2px;}
.sd-inq-full-prop{flex:1;min-width:0;}
.sd-inq-full-prop-name{font-size:13px;font-weight:500;color:var(--t1);}
.sd-inq-full-prop-price{font-size:11px;color:var(--t3);margin-top:1px;}
.sd-inq-full-right{text-align:right;flex-shrink:0;}
.sd-inq-stage-badge{font-size:11px;font-weight:500;color:var(--t2);margin-bottom:4px;}
.sd-inq-visit-badge{font-size:11px;color:var(--amber);margin-bottom:3px;}
.sd-inq-visit-badge.urgent{color:var(--red);font-weight:600;}
.sd-inq-age{font-size:10px;color:var(--t4);}
.sd-inq-full-msg{font-size:12px;color:var(--t3);font-style:italic;border-left:2px solid var(--b1);padding-left:10px;margin-bottom:10px;}
.sd-inq-progress{display:flex;align-items:center;gap:8px;margin-bottom:8px;}
.sd-inq-progress-track{flex:1;height:3px;background:var(--elev);border-radius:99px;overflow:hidden;border:1px solid var(--b0);}
.sd-inq-progress-fill{height:100%;background:var(--acc);border-radius:99px;transition:width .6s var(--ease);}
.sd-inq-pct{font-size:10px;color:var(--t3);font-family:var(--mono);flex-shrink:0;}
.sd-inq-stage-row{display:flex;gap:4px;align-items:center;}
.sd-inq-stage-dot{width:22px;height:22px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:700;background:var(--elev);border:1px solid var(--b0);color:var(--t3);flex-shrink:0;transition:all .2s;}
.sd-inq-stage-dot.done{background:var(--green);border-color:var(--green);color:#000;}
.sd-inq-stage-dot.active{background:var(--acc);border-color:var(--acc);color:#000;}

/* visits page */
.sd-visits-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:12px;}
.sd-visit-card{background:var(--card);border:1px solid var(--b0);border-radius:10px;overflow:hidden;transition:all .15s;}
.sd-visit-card:hover{border-color:var(--b1);}
.sd-visit-card.today{border-color:rgba(239,68,68,.35);}
.sd-visit-card.tomorrow{border-color:rgba(245,158,11,.3);}
.sd-visit-card.soon{border-color:rgba(59,130,246,.2);}
.sd-vc-head{display:flex;align-items:flex-start;gap:12px;padding:14px;}
.sd-vc-cal{width:44px;background:var(--elev);border:1px solid var(--b0);border-radius:8px;text-align:center;padding:6px 0;flex-shrink:0;}
.sd-vc-info{flex:1;}
.sd-vc-name{font-size:14px;font-weight:600;color:var(--t1);}
.sd-vc-meta{font-size:11.5px;color:var(--t3);margin-top:3px;}
.sd-days-badge{flex-shrink:0;font-size:10.5px;font-weight:700;padding:3px 8px;border-radius:99px;background:var(--elev);border:1px solid var(--b1);color:var(--t2);}
.sd-days-badge.today{background:var(--red-b);border-color:rgba(239,68,68,.3);color:var(--red);}
.sd-days-badge.tomorrow{background:var(--amber-b);border-color:rgba(245,158,11,.3);color:var(--amber);}
.sd-days-badge.soon{background:var(--blue-b);border-color:rgba(59,130,246,.2);color:var(--blue);}
.sd-days-badge.past{background:var(--elev);border-color:var(--b0);color:var(--t3);}
.sd-vc-msg{font-size:11.5px;color:var(--t3);font-style:italic;padding:0 14px 10px;border-bottom:1px solid var(--b0);}
.sd-vc-props{padding:12px 14px;display:flex;flex-direction:column;gap:6px;}
.sd-vc-prop-chip{display:flex;align-items:flex-start;gap:8px;background:var(--elev);border:1px solid var(--b0);border-radius:6px;padding:8px 10px;}
.sd-vc-foot{padding:12px 14px;border-top:1px solid var(--b0);}
.sd-past-visits-wrap{background:var(--card);border:1px solid var(--b0);border-radius:10px;overflow:hidden;}
.sd-past-row{display:flex;align-items:center;gap:14px;padding:11px 15px;border-bottom:1px solid var(--b0);font-size:12px;color:var(--t2);opacity:.65;}
.sd-past-row:last-child{border-bottom:none;}
.sd-past-date{font-family:var(--mono);font-size:11px;color:var(--t3);flex-shrink:0;}
.sd-past-name{font-weight:500;color:var(--t1);}
.sd-past-phone{font-family:var(--mono);font-size:11px;color:var(--t3);}
.sd-past-props,.sd-past-msg{flex:1;font-size:11px;color:var(--t3);}

/* analytics */
.sd-analytics-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:14px;}
.sd-analytics-body{padding:16px;display:flex;flex-direction:column;gap:12px;}
.sd-bar-row{display:flex;align-items:center;gap:10px;}
.sd-bar-label{font-size:12px;color:var(--t2);width:130px;flex-shrink:0;}
.sd-bar-track{flex:1;height:6px;background:var(--elev);border-radius:99px;overflow:hidden;border:1px solid var(--b0);}
.sd-bar-fill{height:100%;border-radius:99px;transition:width .8s var(--ease);}
.sd-bar-val{font-size:11px;color:var(--t3);width:24px;font-family:var(--mono);flex-shrink:0;}
.sd-engagement-table-wrap{overflow:hidden;}
.sd-engagement-table{width:100%;border-collapse:collapse;}
.sd-engagement-table thead tr{background:var(--sub);}
.sd-engagement-table th{padding:9px 12px;text-align:left;font-size:9.5px;font-weight:700;color:var(--t3);letter-spacing:.06em;text-transform:uppercase;border-bottom:1px solid var(--b0);}
.sd-engagement-table td{padding:11px 12px;border-bottom:1px solid var(--b0);font-size:12px;color:var(--t2);}
.sd-engagement-table tbody tr:last-child td{border-bottom:none;}
.sd-engagement-table tbody tr:hover td{background:rgba(255,255,255,.015);}
.sd-score-cell{display:flex;align-items:center;gap:8px;}
.sd-score-bar{height:6px;background:var(--acc);border-radius:99px;transition:width .8s var(--ease);}
.sd-score-cell span{font-size:12px;font-weight:600;color:var(--t1);font-family:var(--mono);flex-shrink:0;}

/* modal */
.sd-overlay{position:fixed;inset:0;background:rgba(0,0,0,.78);backdrop-filter:blur(8px);z-index:200;display:flex;align-items:center;justify-content:center;padding:20px;animation:sdFade .15s ease;}
@keyframes sdFade{from{opacity:0}to{opacity:1}}
.sd-modal{background:var(--surf);border:1px solid var(--b1);border-radius:14px;width:100%;max-height:90vh;overflow-y:auto;box-shadow:0 28px 80px rgba(0,0,0,.75);animation:sdUp .2s var(--ease);}
@keyframes sdUp{from{transform:translateY(16px);opacity:0}to{transform:translateY(0);opacity:1}}
.sd-modal-sm{max-width:380px;}
.sd-modal-md{max-width:520px;}
.sd-modal-xl{max-width:720px;}
.sd-modal-head{display:flex;align-items:flex-start;justify-content:space-between;padding:16px 20px;border-bottom:1px solid var(--b0);}
.sd-modal-head-left{flex:1;min-width:0;}
.sd-modal-head-actions{display:flex;align-items:center;gap:6px;flex-shrink:0;margin-left:10px;}
.sd-modal-tag{font-size:10px;color:var(--t3);text-transform:uppercase;letter-spacing:.08em;margin-bottom:3px;}
.sd-modal-title{font-size:16px;font-weight:600;letter-spacing:-.02em;}
.sd-modal-sub{font-size:11.5px;color:var(--t3);margin-top:4px;display:flex;align-items:center;gap:5px;flex-wrap:wrap;}
.sd-close-btn{width:26px;height:26px;background:transparent;border:1px solid var(--b0);border-radius:5px;color:var(--t3);cursor:pointer;font-size:14px;display:flex;align-items:center;justify-content:center;transition:all .12s;flex-shrink:0;}
.sd-close-btn:hover{background:var(--red-b);border-color:rgba(239,68,68,.25);color:var(--red);}
.sd-modal-body{padding:18px 20px;display:flex;flex-direction:column;gap:14px;}
.sd-modal-foot{display:flex;align-items:center;justify-content:flex-end;gap:8px;padding:13px 20px;border-top:1px solid var(--b0);}
.sd-modal-tabs{display:flex;border-bottom:1px solid var(--b0);padding:0 20px;}
.sd-modal-tab{background:none;border:none;cursor:pointer;font-family:var(--font);font-size:12.5px;color:var(--t3);padding:10px 14px;border-bottom:2px solid transparent;transition:all .12s;letter-spacing:-.01em;margin-bottom:-1px;}
.sd-modal-tab:hover{color:var(--t2);}
.sd-modal-tab.active{color:var(--t1);border-bottom-color:var(--acc);font-weight:500;}
.sd-modal-2col{display:grid;grid-template-columns:1fr 1fr;gap:14px;}
.sd-msec{display:flex;flex-direction:column;gap:8px;}
.sd-msec-lbl{font-size:10px;font-weight:700;color:var(--t3);text-transform:uppercase;letter-spacing:.08em;}

/* spec grid */
.sd-spec-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;}
.sd-spec{background:var(--sub);border:1px solid var(--b0);border-radius:7px;padding:10px 7px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:3px;}
.sd-spec span:first-child{font-size:15px;}
.sd-spec strong{font-size:13px;font-weight:700;color:var(--t1);font-variant-numeric:tabular-nums;}
.sd-spec span:last-child{font-size:9px;color:var(--t3);text-transform:uppercase;letter-spacing:.05em;}
.sd-engage-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:7px;}
.sd-engage-item{background:var(--sub);border:1px solid var(--b0);border-radius:7px;padding:10px;text-align:center;}
.sd-engage-val{font-size:20px;font-weight:700;color:var(--t1);font-variant-numeric:tabular-nums;}
.sd-engage-lbl{font-size:10px;color:var(--t3);text-transform:uppercase;letter-spacing:.05em;margin-top:2px;}

/* chips */
.sd-chips{display:flex;flex-wrap:wrap;gap:5px;}
.sd-chip{font-size:11px;background:var(--elev);border:1px solid var(--b1);border-radius:4px;padding:2px 8px;color:var(--t2);}
.sd-overview-box{background:var(--elev);border:1px solid var(--b0);border-radius:7px;padding:10px 12px;font-size:12.5px;color:var(--t2);font-style:italic;line-height:1.5;}

/* inquiry list (modal) */
.sd-inquiry-list{display:flex;flex-direction:column;}
.sd-inquiry-row{display:flex;align-items:flex-start;gap:12px;padding:12px 0;border-bottom:1px solid var(--b0);}
.sd-inquiry-row:last-child{border-bottom:none;}
.sd-inq-body{flex:1;min-width:0;}
.sd-inq-name{font-size:13px;font-weight:500;color:var(--t1);}
.sd-inq-contact{font-size:11px;color:var(--t3);margin-top:2px;}
.sd-inq-msg{font-size:11px;color:var(--t2);font-style:italic;margin-top:4px;}
.sd-inq-right{text-align:right;flex-shrink:0;}
.sd-inq-stage{font-size:11px;color:var(--t2);margin-bottom:3px;}
.sd-inq-visit{font-size:11px;color:var(--amber);margin-bottom:2px;}
.sd-inq-age{font-size:10px;color:var(--t4);}
.sd-visit-cal{width:38px;background:var(--elev);border:1px solid var(--b0);border-radius:7px;text-align:center;padding:4px 0;flex-shrink:0;}

/* interest rows */
.sd-interest-row{display:flex;align-items:center;gap:9px;padding:8px 0;border-bottom:1px solid var(--b0);font-size:12.5px;color:var(--t1);}
.sd-interest-row:last-child{border-bottom:none;}
.sd-interest-age{margin-left:auto;font-size:10px;color:var(--t4);}

/* FORM */
.sd-form-section{background:var(--sub);border:1px solid var(--b0);border-radius:9px;padding:14px 16px;display:flex;flex-direction:column;gap:12px;}
.sd-form-section-title{font-size:11px;font-weight:700;color:var(--t3);text-transform:uppercase;letter-spacing:.08em;}
.sd-form-grid-2{display:grid;grid-template-columns:1fr 1fr;gap:12px;}
.sd-form-grid-3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;}
.sd-form-grid-4{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;}
.sd-fg{display:flex;flex-direction:column;gap:5px;}
.sd-fg-toggle{flex-direction:row;align-items:center;gap:10px;flex-wrap:wrap;}
.sd-flbl{font-size:11px;font-weight:600;color:var(--t2);letter-spacing:-.01em;}
.sd-finput,.sd-fselect,.sd-ftextarea{background:var(--elev);border:1px solid var(--b1);border-radius:7px;padding:8px 11px;color:var(--t1);font-family:var(--font);font-size:13px;outline:none;transition:all .12s;width:100%;letter-spacing:-.01em;}
.sd-finput:hover,.sd-fselect:hover,.sd-ftextarea:hover{border-color:var(--b2);}
.sd-finput:focus,.sd-fselect:focus,.sd-ftextarea:focus{border-color:var(--b3);background:var(--hover);box-shadow:0 0 0 3px rgba(255,255,255,.03);}
.sd-finput::placeholder,.sd-ftextarea::placeholder{color:var(--t3);}
.sd-finput.error{border-color:rgba(239,68,68,.5);}
.sd-fselect{appearance:none;cursor:pointer;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 10 10'%3E%3Cpath fill='%23555' d='M5 7L1 2h8z'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 9px center;padding-right:28px;}
.sd-fselect option{background:var(--card);}
.sd-ftextarea{resize:vertical;min-height:72px;line-height:1.5;}
.sd-fhint{font-size:10.5px;color:var(--t3);}
.sd-ferr{font-size:10.5px;color:var(--red);}

/* toggle */
.sd-toggle{width:36px;height:18px;background:var(--b2);border:1px solid var(--b2);border-radius:99px;position:relative;cursor:pointer;transition:all .2s;flex-shrink:0;padding:0;}
.sd-toggle.on{background:var(--acc);border-color:var(--acc);}
.sd-toggle-knob{position:absolute;top:2px;left:2px;width:12px;height:12px;background:var(--t3);border-radius:50%;transition:all .2s;}
.sd-toggle.on .sd-toggle-knob{left:20px;background:#000;}
.sd-toggle-lbl{font-size:12px;color:var(--t2);}

/* amenity picker */
.sd-amenity-picker{display:flex;flex-wrap:wrap;gap:6px;}
.sd-amenity-opt{background:var(--elev);border:1px solid var(--b1);border-radius:5px;padding:4px 10px;font-family:var(--font);font-size:12px;color:var(--t2);cursor:pointer;transition:all .12s;}
.sd-amenity-opt:hover{border-color:var(--b2);color:var(--t1);}
.sd-amenity-opt.selected{background:var(--acc-b);border-color:var(--acc-r);color:var(--acc);font-weight:500;}

/* confirm */
.sd-confirm{background:var(--surf);border:1px solid var(--b1);border-radius:14px;padding:28px 24px;max-width:380px;width:100%;text-align:center;animation:sdUp .2s var(--ease);box-shadow:0 28px 80px rgba(0,0,0,.75);}
.sd-confirm-ico{font-size:32px;margin-bottom:12px;}
.sd-confirm h3{font-size:16px;font-weight:600;letter-spacing:-.02em;margin-bottom:8px;}
.sd-confirm p{font-size:13px;color:var(--t2);line-height:1.6;margin-bottom:20px;}
.sd-confirm-actions{display:flex;gap:8px;justify-content:center;}

/* profile */
.sd-profile-hero{text-align:center;padding:8px 0 4px;}
.sd-profile-name{font-size:18px;font-weight:700;letter-spacing:-.02em;margin:10px 0 3px;}
.sd-profile-role{font-size:12px;color:var(--t3);}
.sd-profile-since{font-size:11px;color:var(--t4);margin-top:2px;}
.sd-profile-stats{display:flex;border:1px solid var(--b0);border-radius:9px;overflow:hidden;margin-top:16px;}
.sd-ps{flex:1;padding:12px;text-align:center;border-right:1px solid var(--b0);}
.sd-ps:last-child{border-right:none;}
.sd-ps-val{font-size:20px;font-weight:700;font-variant-numeric:tabular-nums;}
.sd-ps-lbl{font-size:10px;color:var(--t3);text-transform:uppercase;letter-spacing:.06em;margin-top:2px;}
.sd-info-row{display:flex;align-items:center;gap:8px;font-size:13px;color:var(--t2);padding:8px 0;border-bottom:1px solid var(--b0);}
.sd-info-row:last-child{border-bottom:none;}

/* buttons */
.sd-btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;padding:6px 12px;border-radius:6px;border:1px solid transparent;cursor:pointer;font-family:var(--font);font-size:12px;font-weight:500;transition:all .12s;white-space:nowrap;outline:none;letter-spacing:-.01em;}
.sd-btn:disabled{opacity:.4;cursor:not-allowed;}
.sd-btn-primary{background:var(--t1);color:#000;border-color:var(--t1);}
.sd-btn-primary:hover:not(:disabled){background:#ddd;}
.sd-btn-secondary{background:var(--elev);color:var(--t1);border-color:var(--b1);}
.sd-btn-secondary:hover:not(:disabled){background:var(--hover);border-color:var(--b2);}
.sd-btn-ghost{background:transparent;color:var(--t2);border-color:var(--b0);}
.sd-btn-ghost:hover{background:var(--elev);color:var(--t1);border-color:var(--b1);}
.sd-btn-danger{background:var(--red-b);color:var(--red);border-color:rgba(239,68,68,.2);}
.sd-btn-danger:hover{background:rgba(239,68,68,.14);}
.sd-btn-amber{background:var(--amber-b);color:var(--amber);border-color:rgba(245,158,11,.2);}
.sd-btn-sm{padding:5px 11px;font-size:11.5px;}
.sd-btn-xs{padding:3px 9px;font-size:11px;}

/* badges */
.sd-badge{display:inline-flex;align-items:center;padding:2px 7px;border-radius:4px;font-size:10.5px;font-weight:500;white-space:nowrap;border:1px solid transparent;}
.sd-badge-gold{background:var(--acc-b);color:var(--acc);border-color:var(--acc-r);}
.sd-badge-blue{background:var(--blue-b);color:var(--blue);border-color:rgba(59,130,246,.2);}
.sd-badge-green{background:var(--green-b);color:var(--green);border-color:rgba(34,197,94,.2);}
.sd-badge-red{background:var(--red-b);color:var(--red);border-color:rgba(239,68,68,.2);}
.sd-badge-amber{background:var(--amber-b);color:var(--amber);border-color:rgba(245,158,11,.2);}
.sd-badge-purple{background:var(--purple-b);color:var(--purple);border-color:rgba(168,85,247,.2);}
.sd-badge-cyan{background:var(--cyan-b);color:var(--cyan);border-color:rgba(6,182,212,.2);}
.sd-badge-orange{background:var(--orange-b);color:var(--orange);border-color:rgba(249,115,22,.2);}
.sd-badge-gray{background:rgba(255,255,255,.04);color:var(--t2);border-color:var(--b0);}

/* empty */
.sd-empty-sm{padding:24px 16px;text-align:center;color:var(--t4);font-size:12px;}
.sd-empty-full{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:60px 20px;gap:12px;color:var(--t4);font-size:13px;}

/* toast */
.sd-toast-stack{position:fixed;bottom:18px;right:18px;z-index:999;display:flex;flex-direction:column-reverse;gap:5px;}
.sd-toast{display:flex;align-items:center;gap:8px;padding:9px 13px;background:var(--elev);border:1px solid var(--b1);border-radius:7px;font-size:12.5px;box-shadow:0 10px 28px rgba(0,0,0,.6);min-width:220px;animation:sdToast .2s var(--ease);}
@keyframes sdToast{from{transform:translateX(12px);opacity:0}to{transform:translateX(0);opacity:1}}
.sd-toast-success{border-left:2px solid var(--green);}
.sd-toast-error{border-left:2px solid var(--red);}
.sd-toast-info{border-left:2px solid var(--blue);}
.sd-toast-ico{font-size:13px;flex-shrink:0;}
.sd-toast-txt{flex:1;}
.sd-toast button{margin-left:auto;background:none;border:none;color:var(--t3);cursor:pointer;font-size:16px;}

/* loading */
.sd-loading{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;background:var(--bg);gap:12px;color:var(--t3);font-size:13px;}
.sd-spinner{width:26px;height:26px;border:2px solid var(--b1);border-top-color:var(--t2);border-radius:50%;animation:sdSpin .7s linear infinite;}
@keyframes sdSpin{to{transform:rotate(360deg)}}

/* responsive */
@media(max-width:1024px){.sd-dash-grid{grid-template-columns:1fr;}.sd-modal-2col{grid-template-columns:1fr;}.sd-analytics-grid{grid-template-columns:1fr;}}
@media(max-width:768px){.sd-stats-row{grid-template-columns:1fr 1fr;}.sd-listings-grid{grid-template-columns:1fr 1fr;}.sd-page{padding:14px;}.sd-funnel-row{flex-wrap:wrap;}}
@media(max-width:480px){.sd-stats-row{grid-template-columns:1fr;}.sd-listings-grid{grid-template-columns:1fr;}.sd-form-grid-2,.sd-form-grid-3,.sd-form-grid-4{grid-template-columns:1fr;}}
`;