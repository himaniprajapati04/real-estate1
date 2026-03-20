import { useState, useEffect, useRef } from "react";
import axios from "axios";

/* ══════════════════════════════════════════════════════════════
   Profile.jsx — Persist Real Estate · Luxury Dark Gold Theme
   Sections: Overview · Edit Profile · Wishlist · Cart · Visits
══════════════════════════════════════════════════════════════ */

/* ─── helpers ─── */
function getInitials(name = "") {
  return name.trim().split(" ").filter(Boolean).map(w => w[0]).slice(0, 2).join("").toUpperCase() || "U";
}
function fmtPrice(p) {
  if (!p) return "N/A";
  if (p >= 10000000) return `₹${(p / 10000000).toFixed(1)} Cr`;
  if (p >= 100000)   return `₹${(p / 100000).toFixed(1)} L`;
  return `₹${Number(p).toLocaleString("en-IN")}`;
}
function fmtDate(d) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-IN", { day:"2-digit", month:"short", year:"numeric" });
}
function roleColor(role) {
  const map = { admin:"#e74c3c", agent:"#3498db", seller:"#9b59b6", buyer:"#C9A84C" };
  return map[(role||"").toLowerCase()] || "#C9A84C";
}

/* ─── image helper ─── */
const IMG = (name) =>
  name ? `http://localhost:5000/uploads/${name}` : "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=400&auto=format&fit=crop&q=60";

/* ══════════════════════════════════════════════════════════════
   MAIN COMPONENT
══════════════════════════════════════════════════════════════ */
export default function Profile() {
  const [user,      setUser]      = useState(null);
  const [tab,       setTab]       = useState("overview");
  const [wishlist,  setWishlist]  = useState([]);
  const [cart,      setCart]      = useState([]);
  const [visits,    setVisits]    = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [toast,     setToast]     = useState(null);   // { msg, type }
  const [avatarHov, setAvatarHov] = useState(false);

  /* Edit form state */
  const [form,    setForm]    = useState({ name:"", email:"", phone:"" });
  const [pwForm,  setPwForm]  = useState({ current:"", next:"", confirm:"" });
  const [saving,  setSaving]  = useState(false);
  const [pwSaving,setPwSaving]= useState(false);
  const [showPw,  setShowPw]  = useState({ current:false, next:false, confirm:false });
  const [editErr, setEditErr] = useState("");
  const [pwErr,   setPwErr]   = useState("");

  /* ── load user from localStorage ── */
  useEffect(() => {
    try {
      const stored = localStorage.getItem("user");
      if (!stored) { window.location.href = "/login"; return; }
      const u = JSON.parse(stored);
      setUser(u);
      setForm({ name: u.name || "", email: u.email || "", phone: u.phone || "" });
    } catch { window.location.href = "/login"; }
  }, []);

  /* ── fetch wishlist / cart / visits when user ready ── */
  useEffect(() => {
    if (!user) return;
    fetchAll();
  }, [user]);

  async function fetchAll() {
    setLoading(true);
    try {
      const [wRes, cRes, vRes] = await Promise.all([
  axios.get(`http://localhost:5000/api/wishlist/${user.id}`).catch(() => ({ data: [] })),
  axios.get(`http://localhost:5000/cart/${user.id}`).catch(() => ({ data: [] })),
  axios.get(`http://localhost:5000/api/client/my-requests/${user.id}`).catch(() => ({ data: [] })),
]);
      setWishlist(Array.isArray(wRes.data) ? wRes.data : []);
      setCart(Array.isArray(cRes.data) ? cRes.data : []);
      setVisits(Array.isArray(vRes.data) ? vRes.data : []);
    } catch { /* silent */ }
    setLoading(false);
  }

  /* ── toast helper ── */
  function showToast(msg, type = "success") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3200);
  }

  /* ── save profile ── */
  async function handleSaveProfile(e) {
    e.preventDefault();
    setEditErr("");
    if (!form.name.trim())  { setEditErr("Name is required"); return; }
    if (!form.email.trim()) { setEditErr("Email is required"); return; }
    setSaving(true);
    try {
      const res = await axios.put(`http://localhost:5000/users/${user.id}`, {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
      });
      if (res.data.success) {
        const updated = { ...user, name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim() };
        localStorage.setItem("user", JSON.stringify(updated));
        setUser(updated);
        showToast("Profile updated successfully!");
      } else {
        setEditErr(res.data.message || "Update failed");
      }
    } catch (err) {
      setEditErr(err.response?.data?.message || "Server error");
    }
    setSaving(false);
  }

  /* ── change password ── */
  async function handleChangePassword(e) {
    e.preventDefault();
    setPwErr("");
    if (!pwForm.current)              { setPwErr("Enter current password"); return; }
    if (pwForm.next.length < 6)       { setPwErr("New password must be 6+ characters"); return; }
    if (pwForm.next !== pwForm.confirm){ setPwErr("Passwords do not match"); return; }
    setPwSaving(true);
    try {
      const res = await axios.put(`http://localhost:5000/users/${user.id}/password`, {
        currentPassword: pwForm.current,
        newPassword: pwForm.next,
      });
      if (res.data.success) {
        setPwForm({ current:"", next:"", confirm:"" });
        showToast("Password changed successfully!");
      } else {
        setPwErr(res.data.message || "Failed to change password");
      }
    } catch (err) {
      setPwErr(err.response?.data?.message || "Server error");
    }
    setPwSaving(false);
  }

  /* ── remove from wishlist ── */
  async function removeWishlist(propertyId) {
    try {
      await axios.delete(`http://localhost:5000/wishlist`, { data: { user_id: user.id, property_id: propertyId } });
      setWishlist(w => w.filter(i => i.property_id !== propertyId && i.id !== propertyId));
      showToast("Removed from wishlist");
    } catch { showToast("Failed to remove", "error"); }
  }

  /* ── remove from cart ── */
  async function removeCart(propertyId) {
    try {
      await axios.delete(`http://localhost:5000/cart`, { data: { user_id: user.id, property_id: propertyId } });
      setCart(c => c.filter(i => i.property_id !== propertyId && i.id !== propertyId));
      showToast("Removed from cart");
    } catch { showToast("Failed to remove", "error"); }
  }

  /* ── logout ── */
  function handleLogout() {
    localStorage.removeItem("user");
    window.location.href = "/login";
  }

  if (!user) return null;

  const tabs = [
    { id:"overview", label:"Overview",     icon:"◈" },
    { id:"edit",     label:"Edit Profile", icon:"✎" },
    { id:"wishlist", label:"Wishlist",     icon:"♡", count: wishlist.length },
    { id:"cart",     label:"My Cart",      icon:"◻", count: cart.length },
    { id:"visits",   label:"Visit Requests",icon:"⊙", count: visits.length },
  ];

  return (
    <>
      <style>{CSS}</style>

      {/* Toast */}
      {toast && (
        <div className={`pf-toast pf-toast--${toast.type}`}>
          <span>{toast.type === "success" ? "✓" : "✕"}</span>
          {toast.msg}
        </div>
      )}

      <div className="pf-page">

        {/* ══ LEFT SIDEBAR ══ */}
        <aside className="pf-sidebar">

          {/* Avatar */}
          <div className="pf-avatar-wrap"
            onMouseEnter={() => setAvatarHov(true)}
            onMouseLeave={() => setAvatarHov(false)}>
            <div className="pf-avatar-ring">
              <div className="pf-avatar">
                {getInitials(user.name)}
              </div>
            </div>
            {avatarHov && <div className="pf-avatar-overlay">Change Photo</div>}
          </div>

          {/* User info */}
          <div className="pf-sidebar-name">{user.name}</div>
          <div className="pf-sidebar-email">{user.email}</div>
          <div className="pf-sidebar-badge" style={{ background: roleColor(user.role) }}>
            {(user.role || "member").toUpperCase()}
          </div>
          <div className="pf-sidebar-since">Member since {fmtDate(user.created_at)}</div>

          {/* Divider */}
          <div className="pf-sidebar-sep" />

          {/* Stats */}
          <div className="pf-sidebar-stats">
            {[
              { val: wishlist.length, lbl: "Wishlist" },
              { val: cart.length,     lbl: "Cart" },
              { val: visits.length,   lbl: "Visits" },
            ].map(s => (
              <div className="pf-sidebar-stat" key={s.lbl}>
                <div className="pf-sidebar-stat-val">{s.val}</div>
                <div className="pf-sidebar-stat-lbl">{s.lbl}</div>
              </div>
            ))}
          </div>

          <div className="pf-sidebar-sep" />

          {/* Nav */}
          <nav className="pf-sidebar-nav">
            {tabs.map(t => (
              <button
                key={t.id}
                className={`pf-sidebar-nav-item${tab === t.id ? " active" : ""}`}
                onClick={() => setTab(t.id)}
              >
                <span className="pf-nav-icon">{t.icon}</span>
                <span className="pf-nav-label">{t.label}</span>
                {t.count > 0 && <span className="pf-nav-badge">{t.count}</span>}
              </button>
            ))}
          </nav>

          <div className="pf-sidebar-sep" />

          {/* Logout */}
          <button className="pf-logout-btn" onClick={handleLogout}>
            <span>⇥</span> Sign Out
          </button>
        </aside>

        {/* ══ MAIN CONTENT ══ */}
        <main className="pf-main">

          {/* Page header */}
          <div className="pf-main-header">
            <div>
              <div className="pf-main-title">
                {tabs.find(t => t.id === tab)?.label}
              </div>
              <div className="pf-main-breadcrumb">
                Home &rsaquo; Profile &rsaquo; {tabs.find(t => t.id === tab)?.label}
              </div>
            </div>
            <div className="pf-main-header-right">
              <div className="pf-header-date">{new Date().toLocaleDateString("en-IN", { weekday:"short", day:"2-digit", month:"long", year:"numeric" })}</div>
            </div>
          </div>

          {/* ─── OVERVIEW ─── */}
          {tab === "overview" && (
            <div className="pf-section pf-anim">
              {/* Welcome banner */}
              <div className="pf-welcome-banner">
                <div className="pf-welcome-bg" />
                <div className="pf-welcome-content">
                  <div className="pf-welcome-tag">Welcome back</div>
                  <div className="pf-welcome-name">Hello, {user.name.split(" ")[0]} 👋</div>
                  <div className="pf-welcome-sub">Here's a summary of your activity on Persist Real Estate.</div>
                </div>
                <div className="pf-welcome-deco">
                  <div className="pf-welcome-circle c1" />
                  <div className="pf-welcome-circle c2" />
                </div>
              </div>

              {/* Stats grid */}
              <div className="pf-stats-grid">
                {[
                  { icon:"♡", val: wishlist.length, lbl:"Saved Properties",  sub:"In your wishlist",    color:"#C9A84C" },
                  { icon:"◻", val: cart.length,     lbl:"Cart Items",         sub:"Ready to enquire",   color:"#5dade2" },
                  { icon:"⊙", val: visits.length,   lbl:"Visit Requests",     sub:"Scheduled visits",   color:"#58d68d" },
                  { icon:"✎", val: "Active",         lbl:"Account Status",     sub:"Verified member",    color:"#af7ac5" },
                ].map((s, i) => (
                  <div className="pf-stat-card" key={i} style={{ "--accent": s.color }}>
                    <div className="pf-stat-icon" style={{ color: s.color }}>{s.icon}</div>
                    <div className="pf-stat-val">{s.val}</div>
                    <div className="pf-stat-lbl">{s.lbl}</div>
                    <div className="pf-stat-sub">{s.sub}</div>
                    <div className="pf-stat-bar" style={{ background: s.color }} />
                  </div>
                ))}
              </div>

              {/* Profile summary card */}
              <div className="pf-info-grid">
                <div className="pf-info-card">
                  <div className="pf-info-card-title">Account Information</div>
                  {[
                    { lbl:"Full Name",    val: user.name },
                    { lbl:"Email",        val: user.email },
                    { lbl:"Phone",        val: user.phone || "Not provided" },
                    { lbl:"Role",         val: (user.role || "buyer").charAt(0).toUpperCase() + (user.role||"buyer").slice(1) },
                    { lbl:"Member Since", val: fmtDate(user.created_at) },
                  ].map(r => (
                    <div className="pf-info-row" key={r.lbl}>
                      <div className="pf-info-lbl">{r.lbl}</div>
                      <div className="pf-info-val">{r.val}</div>
                    </div>
                  ))}
                  <button className="pf-edit-link" onClick={() => setTab("edit")}>
                    Edit Profile →
                  </button>
                </div>

                {/* Recent wishlist preview */}
                <div className="pf-info-card">
                  <div className="pf-info-card-title">Recent Wishlist</div>
                  {loading ? (
                    <div className="pf-loading">Loading…</div>
                  ) : wishlist.length === 0 ? (
                    <div className="pf-empty-small">No saved properties yet.</div>
                  ) : (
                    wishlist.slice(0, 3).map((item, i) => (
                      <div className="pf-mini-prop" key={i}>
                        <img className="pf-mini-img" src={IMG(item.image)} alt={item.title} onError={e => e.target.src = IMG()} />
                        <div className="pf-mini-info">
                          <div className="pf-mini-title">{item.title || "Property"}</div>
                          <div className="pf-mini-price">{fmtPrice(item.price)}</div>
                          <div className="pf-mini-loc">📍 {item.location}</div>
                        </div>
                      </div>
                    ))
                  )}
                  {wishlist.length > 3 && (
                    <button className="pf-edit-link" onClick={() => setTab("wishlist")}>
                      View all {wishlist.length} →
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ─── EDIT PROFILE ─── */}
          {tab === "edit" && (
            <div className="pf-section pf-anim">
              <div className="pf-form-grid">

                {/* Profile form */}
                <div className="pf-form-card">
                  <div className="pf-form-card-title">
                    <span className="pf-form-card-icon">✎</span>
                    Personal Information
                  </div>

                  {editErr && <div className="pf-form-error">⚠ {editErr}</div>}

                  <form onSubmit={handleSaveProfile} noValidate>
                    {[
                      { id:"name",  label:"Full Name",      type:"text",  val:form.name,  ph:"Your full name",       key:"name" },
                      { id:"email", label:"Email Address",   type:"email", val:form.email, ph:"you@example.com",      key:"email" },
                      { id:"phone", label:"Phone Number",    type:"tel",   val:form.phone, ph:"+91 00000 00000",      key:"phone" },
                    ].map(f => (
                      <div className="pf-field" key={f.id}>
                        <label className="pf-label" htmlFor={f.id}>{f.label}</label>
                        <div className="pf-input-wrap">
                          <input
                            id={f.id}
                            type={f.type}
                            className="pf-input"
                            placeholder={f.ph}
                            value={f.val}
                            onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                          />
                        </div>
                      </div>
                    ))}

                    {/* Non-editable role */}
                    <div className="pf-field">
                      <label className="pf-label">Role</label>
                      <div className="pf-input-wrap pf-input-wrap--disabled">
                        <input className="pf-input" value={(user.role||"buyer").toUpperCase()} readOnly />
                      </div>
                      <div className="pf-field-hint">Role cannot be changed. Contact admin if needed.</div>
                    </div>

                    <button type="submit" className="pf-btn-primary" disabled={saving}>
                      {saving ? <span className="pf-spinner" /> : "Save Changes"}
                    </button>
                  </form>
                </div>

                {/* Change password form */}
                <div className="pf-form-card">
                  <div className="pf-form-card-title">
                    <span className="pf-form-card-icon">⬡</span>
                    Change Password
                  </div>

                  {pwErr && <div className="pf-form-error">⚠ {pwErr}</div>}

                  <form onSubmit={handleChangePassword} noValidate>
                    {[
                      { id:"cur",  label:"Current Password", key:"current", val:pwForm.current },
                      { id:"nxt",  label:"New Password",     key:"next",    val:pwForm.next },
                      { id:"cnf",  label:"Confirm Password", key:"confirm", val:pwForm.confirm },
                    ].map(f => (
                      <div className="pf-field" key={f.id}>
                        <label className="pf-label" htmlFor={f.id}>{f.label}</label>
                        <div className="pf-input-wrap pf-input-wrap--pw">
                          <input
                            id={f.id}
                            type={showPw[f.key] ? "text" : "password"}
                            className="pf-input"
                            placeholder="••••••••"
                            value={f.val}
                            onChange={e => setPwForm(p => ({ ...p, [f.key]: e.target.value }))}
                          />
                          <button type="button" className="pf-eye"
                            onClick={() => setShowPw(p => ({ ...p, [f.key]: !p[f.key] }))}>
                            {showPw[f.key] ? "🙈" : "👁"}
                          </button>
                        </div>
                      </div>
                    ))}

                    {/* Password strength */}
                    {pwForm.next && (
                      <div className="pf-pw-strength">
                        <div className="pf-pw-strength-label">
                          Strength: <strong>{pwStrength(pwForm.next).label}</strong>
                        </div>
                        <div className="pf-pw-bar-wrap">
                          {[0,1,2,3].map(i => (
                            <div key={i} className="pf-pw-bar-seg"
                              style={{ background: i < pwStrength(pwForm.next).score ? pwStrength(pwForm.next).color : "rgba(255,255,255,0.08)" }} />
                          ))}
                        </div>
                      </div>
                    )}

                    <button type="submit" className="pf-btn-primary" disabled={pwSaving}>
                      {pwSaving ? <span className="pf-spinner" /> : "Update Password"}
                    </button>
                  </form>

                  {/* Danger zone */}
                  <div className="pf-danger-zone">
                    <div className="pf-danger-title">Danger Zone</div>
                    <div className="pf-danger-sub">Once you delete your account, there is no going back.</div>
                    <button className="pf-btn-danger" onClick={() => showToast("Please contact admin to delete your account", "error")}>
                      Delete Account
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ─── WISHLIST ─── */}
          {tab === "wishlist" && (
            <div className="pf-section pf-anim">
              {loading ? <LoadingGrid /> : wishlist.length === 0 ? (
                <EmptyState icon="♡" title="Your wishlist is empty" sub="Browse properties and save your favourites." cta="Browse Properties" href="/" />
              ) : (
                <div className="pf-prop-grid">
                  {wishlist.map((item, i) => (
                    <PropertyCard
                      key={i}
                      item={item}
                      onRemove={() => removeWishlist(item.property_id || item.id)}
                      removeLabel="♡ Remove"
                      badge={item.purpose}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ─── CART ─── */}
          {tab === "cart" && (
            <div className="pf-section pf-anim">
              {loading ? <LoadingGrid /> : cart.length === 0 ? (
                <EmptyState icon="◻" title="Your cart is empty" sub="Add properties to cart to request a visit." cta="Browse Properties" href="/" />
              ) : (
                <>
                  <div className="pf-prop-grid">
                    {cart.map((item, i) => (
                      <PropertyCard
                        key={i}
                        item={item}
                        onRemove={() => removeCart(item.property_id || item.id)}
                        removeLabel="✕ Remove"
                        badge={item.purpose}
                        showEnquire
                      />
                    ))}
                  </div>
                  <div className="pf-cart-footer">
                    <div className="pf-cart-total">
                      <span>{cart.length} Propert{cart.length === 1 ? "y" : "ies"} in Cart</span>
                    </div>
                    <a href="/visit-request" className="pf-btn-primary pf-btn-primary--link">
                      Request Visit →
                    </a>
                  </div>
                </>
              )}
            </div>
          )}

          {/* ─── VISIT REQUESTS ─── */}
          {tab === "visits" && (
            <div className="pf-section pf-anim">
              {loading ? <LoadingGrid /> : visits.length === 0 ? (
                <EmptyState icon="⊙" title="No visit requests" sub="You haven't scheduled any property visits yet." cta="Browse Properties" href="/" />
              ) : (
                <div className="pf-visits-list">
                  {visits.map((v, i) => (
                    <div className="pf-visit-card" key={i}>
                      <div className="pf-visit-left">
                        <div className="pf-visit-num">#{String(i + 1).padStart(2, "0")}</div>
                        <div className="pf-visit-date-block">
                          <div className="pf-visit-date-day">
                            {v.visit_date ? new Date(v.visit_date).toLocaleDateString("en-IN", { day:"2-digit" }) : "—"}
                          </div>
                          <div className="pf-visit-date-mon">
                            {v.visit_date ? new Date(v.visit_date).toLocaleDateString("en-IN", { month:"short" }) : ""}
                          </div>
                        </div>
                      </div>
                      <div className="pf-visit-body">
                        <div className="pf-visit-title">Visit Request</div>
                        <div className="pf-visit-meta">
                          <span>👤 {v.name || user.name}</span>
                          <span>📞 {v.phone || user.phone || "N/A"}</span>
                          <span>📅 {fmtDate(v.visit_date)}</span>
                          <span>🕐 {fmtDate(v.created_at)}</span>
                        </div>
                        {v.message && <div className="pf-visit-msg">"{v.message}"</div>}
                        <div className="pf-visit-props">
                          Properties: <strong>{v.property_ids || v.property_id || "N/A"}</strong>
                        </div>
                      </div>
                      <div className="pf-visit-status">
                        <div className={`pf-status-pill pf-status--${(v.status||"pending").toLowerCase()}`}>
                          {v.status || "Pending"}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

        </main>
      </div>
    </>
  );
}

/* ══ SUB-COMPONENTS ══ */

function PropertyCard({ item, onRemove, removeLabel, badge, showEnquire }) {
  return (
    <div className="pf-prop-card">
      <div className="pf-prop-img-wrap">
        <img
          className="pf-prop-img"
          src={IMG(item.image)}
          alt={item.title}
          onError={e => e.target.src = IMG()}
        />
        {badge && <div className={`pf-prop-badge pf-prop-badge--${badge}`}>{badge?.toUpperCase()}</div>}
        <button className="pf-prop-remove" onClick={onRemove} title="Remove">
          {removeLabel || "✕"}
        </button>
      </div>
      <div className="pf-prop-body">
        <div className="pf-prop-type">{item.type || "Property"}</div>
        <div className="pf-prop-title">{item.title || "Untitled Property"}</div>
        <div className="pf-prop-loc">📍 {item.location || "Location N/A"}</div>
        <div className="pf-prop-price">{fmtPrice(item.price)}</div>
        <div className="pf-prop-footer">
          <a href={`/property/${item.property_id || item.id}`} className="pf-prop-view">View Details →</a>
          {showEnquire && (
            <a href="/visit-request" className="pf-prop-enquire">Enquire</a>
          )}
        </div>
      </div>
    </div>
  );
}

function EmptyState({ icon, title, sub, cta, href }) {
  return (
    <div className="pf-empty">
      <div className="pf-empty-icon">{icon}</div>
      <div className="pf-empty-title">{title}</div>
      <div className="pf-empty-sub">{sub}</div>
      <a href={href} className="pf-btn-primary pf-btn-primary--link">{cta}</a>
    </div>
  );
}

function LoadingGrid() {
  return (
    <div className="pf-prop-grid">
      {[1,2,3].map(i => (
        <div className="pf-prop-card pf-skeleton" key={i}>
          <div className="pf-prop-img-wrap pf-skel-img" />
          <div className="pf-prop-body">
            <div className="pf-skel-line" style={{ width:"60%" }} />
            <div className="pf-skel-line" style={{ width:"90%", height:18, marginTop:8 }} />
            <div className="pf-skel-line" style={{ width:"45%", marginTop:6 }} />
            <div className="pf-skel-line" style={{ width:"35%", marginTop:10, height:20 }} />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ── password strength ── */
function pwStrength(pw) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  const labels = ["Weak","Fair","Good","Strong"];
  const colors = ["#e74c3c","#e67e22","#f1c40f","#58d68d"];
  return { score, label: labels[score-1] || "Weak", color: colors[score-1] || "#e74c3c" };
}

/* ══════════════════════════════════════════════════════════════
   CSS
══════════════════════════════════════════════════════════════ */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;1,400&family=DM+Sans:wght@300;400;500;600&display=swap');

*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

:root {
  --gold: #C9A84C;
  --gold-light: #E8CB7D;
  --dark: #0D0D0D;
  --dark2: #111111;
  --dark3: #161616;
  --dark4: #1C1C1C;
  --text: #F5F0E8;
  --muted: #A09880;
  --border: rgba(201,168,76,0.18);
  --sidebar-w: 280px;
}

/* ── PAGE LAYOUT ── */
.pf-page {
  display: flex;
  min-height: 100vh;
  background: var(--dark);
  font-family: 'DM Sans', sans-serif;
  padding-top: 130px; /* header + ticker */
}

/* ── SIDEBAR ── */
.pf-sidebar {
  width: var(--sidebar-w);
  flex-shrink: 0;
  background: var(--dark2);
  border-right: 1px solid var(--border);
  position: sticky;
  top: 130px;
  height: calc(100vh - 130px);
  overflow-y: auto;
  padding: 32px 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  scrollbar-width: thin;
  scrollbar-color: var(--border) transparent;
}

/* Avatar */
.pf-avatar-wrap {
  position: relative;
  margin-bottom: 16px;
  cursor: pointer;
}
.pf-avatar-ring {
  width: 90px; height: 90px;
  border-radius: 50%;
  border: 2px solid var(--gold);
  padding: 3px;
  background: linear-gradient(135deg, rgba(201,168,76,0.15), transparent);
  animation: pf-ring-spin 8s linear infinite;
}
@keyframes pf-ring-spin {
  from { box-shadow: 0 0 0 0 rgba(201,168,76,0.3); }
  50%  { box-shadow: 0 0 16px 4px rgba(201,168,76,0.2); }
  to   { box-shadow: 0 0 0 0 rgba(201,168,76,0.3); }
}
.pf-avatar {
  width: 100%; height: 100%;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--gold), #8B6914);
  display: flex; align-items: center; justify-content: center;
  font-family: 'Cormorant Garamond', serif;
  font-size: 30px; font-weight: 600; color: #080808;
  text-transform: uppercase;
}
.pf-avatar-overlay {
  position: absolute; inset: 0;
  border-radius: 50%;
  background: rgba(0,0,0,0.6);
  display: flex; align-items: center; justify-content: center;
  font-size: 11px; color: var(--gold); letter-spacing: 0.08em;
  text-transform: uppercase;
  animation: pf-fade-in 0.2s ease;
}
@keyframes pf-fade-in { from{opacity:0} to{opacity:1} }

.pf-sidebar-name {
  font-family: 'Cormorant Garamond', serif;
  font-size: 20px; font-weight: 500; color: var(--text);
  letter-spacing: 0.04em; text-align: center;
  margin-bottom: 4px;
}
.pf-sidebar-email {
  font-size: 11px; color: var(--muted); letter-spacing: 0.04em;
  text-align: center; word-break: break-all;
  margin-bottom: 10px;
}
.pf-sidebar-badge {
  font-size: 9px; font-weight: 600; letter-spacing: 0.22em;
  padding: 4px 12px; color: #080808;
  margin-bottom: 6px;
}
.pf-sidebar-since {
  font-size: 10px; color: #5a5040; letter-spacing: 0.06em;
  margin-bottom: 0;
}

.pf-sidebar-sep {
  width: 100%; height: 1px;
  background: var(--border);
  margin: 20px 0;
}

/* Sidebar stats */
.pf-sidebar-stats {
  display: flex; gap: 0;
  width: 100%;
  border: 1px solid var(--border);
}
.pf-sidebar-stat {
  flex: 1; padding: 12px 8px;
  text-align: center;
  border-right: 1px solid var(--border);
}
.pf-sidebar-stat:last-child { border-right: none; }
.pf-sidebar-stat-val {
  font-family: 'Cormorant Garamond', serif;
  font-size: 22px; color: var(--gold); font-weight: 400;
}
.pf-sidebar-stat-lbl {
  font-size: 8px; color: var(--muted);
  letter-spacing: 0.14em; text-transform: uppercase; margin-top: 2px;
}

/* Sidebar nav */
.pf-sidebar-nav {
  width: 100%;
  display: flex; flex-direction: column; gap: 4px;
}
.pf-sidebar-nav-item {
  width: 100%; display: flex; align-items: center; gap: 12px;
  padding: 11px 14px;
  background: none; border: none; cursor: pointer;
  font-family: 'DM Sans', sans-serif;
  font-size: 12px; font-weight: 400;
  letter-spacing: 0.1em; text-transform: uppercase;
  color: var(--muted); text-align: left;
  transition: all 0.25s ease;
  border-left: 2px solid transparent;
}
.pf-sidebar-nav-item:hover {
  color: var(--text);
  background: rgba(201,168,76,0.05);
}
.pf-sidebar-nav-item.active {
  color: var(--gold);
  background: rgba(201,168,76,0.08);
  border-left-color: var(--gold);
}
.pf-nav-icon { font-size: 14px; width: 18px; text-align: center; flex-shrink: 0; }
.pf-nav-label { flex: 1; }
.pf-nav-badge {
  background: var(--gold); color: #080808;
  font-size: 9px; font-weight: 700;
  padding: 2px 6px; border-radius: 20px;
  min-width: 20px; text-align: center;
}

/* Logout */
.pf-logout-btn {
  width: 100%; display: flex; align-items: center; justify-content: center; gap: 8px;
  padding: 11px 14px;
  background: rgba(192,57,43,0.08);
  border: 1px solid rgba(192,57,43,0.2);
  color: #e05252;
  font-family: 'DM Sans', sans-serif;
  font-size: 12px; font-weight: 400; letter-spacing: 0.12em; text-transform: uppercase;
  cursor: pointer; transition: all 0.25s ease;
}
.pf-logout-btn:hover {
  background: rgba(192,57,43,0.18);
  border-color: rgba(192,57,43,0.5);
}

/* ── MAIN ── */
.pf-main {
  flex: 1;
  padding: 40px 48px;
  min-width: 0;
  overflow-x: hidden;
}

.pf-main-header {
  display: flex; align-items: flex-start; justify-content: space-between;
  margin-bottom: 36px;
  padding-bottom: 24px;
  border-bottom: 1px solid var(--border);
}
.pf-main-title {
  font-family: 'Cormorant Garamond', serif;
  font-size: 34px; font-weight: 400; color: var(--text);
  letter-spacing: 0.04em;
}
.pf-main-breadcrumb {
  font-size: 11px; color: var(--muted); letter-spacing: 0.1em;
  text-transform: uppercase; margin-top: 4px;
}
.pf-main-header-right { text-align: right; }
.pf-header-date {
  font-size: 11px; color: var(--muted); letter-spacing: 0.08em;
  margin-top: 8px;
}

/* ── SECTION ANIMATION ── */
.pf-section { }
.pf-anim { animation: pf-slide-in 0.4s cubic-bezier(0.22,1,0.36,1) both; }
@keyframes pf-slide-in {
  from { opacity:0; transform:translateY(18px); }
  to   { opacity:1; transform:translateY(0); }
}

/* ── WELCOME BANNER ── */
.pf-welcome-banner {
  position: relative; overflow: hidden;
  background: var(--dark3);
  border: 1px solid var(--border);
  padding: 36px 40px;
  margin-bottom: 28px;
}
.pf-welcome-bg {
  position: absolute; inset: 0;
  background: linear-gradient(135deg, rgba(201,168,76,0.08) 0%, transparent 60%);
}
.pf-welcome-content { position: relative; z-index: 2; }
.pf-welcome-tag {
  font-size: 9px; letter-spacing: 0.28em; text-transform: uppercase;
  color: var(--gold); margin-bottom: 10px;
  display: flex; align-items: center; gap: 10px;
}
.pf-welcome-tag::before { content:''; width:28px; height:1px; background:var(--gold); display:inline-block; }
.pf-welcome-name {
  font-family: 'Cormorant Garamond', serif;
  font-size: 32px; color: var(--text); font-weight: 400;
  letter-spacing: 0.02em; margin-bottom: 8px;
}
.pf-welcome-sub { font-size: 13px; color: var(--muted); }
.pf-welcome-deco { position: absolute; right: 40px; top: 50%; transform: translateY(-50%); }
.pf-welcome-circle {
  position: absolute; border-radius: 50%;
  border: 1px solid rgba(201,168,76,0.2);
}
.pf-welcome-circle.c1 { width:100px; height:100px; top:-50px; right:-30px; }
.pf-welcome-circle.c2 { width:160px; height:160px; top:-80px; right:-60px; }

/* ── STATS GRID ── */
.pf-stats-grid {
  display: grid; grid-template-columns: repeat(4, 1fr);
  gap: 16px; margin-bottom: 28px;
}
.pf-stat-card {
  background: var(--dark3);
  border: 1px solid var(--border);
  padding: 24px 20px 20px;
  position: relative; overflow: hidden;
  transition: transform 0.25s ease, border-color 0.25s ease;
}
.pf-stat-card:hover {
  transform: translateY(-3px);
  border-color: var(--accent, var(--gold));
}
.pf-stat-icon { font-size: 22px; margin-bottom: 12px; display: block; }
.pf-stat-val {
  font-family: 'Cormorant Garamond', serif;
  font-size: 38px; font-weight: 400; color: var(--text);
  line-height: 1; margin-bottom: 6px;
}
.pf-stat-lbl {
  font-size: 11px; font-weight: 500; letter-spacing: 0.1em;
  text-transform: uppercase; color: var(--muted);
  margin-bottom: 4px;
}
.pf-stat-sub { font-size: 10px; color: #5a5040; }
.pf-stat-bar {
  position: absolute; bottom: 0; left: 0;
  width: 100%; height: 2px; opacity: 0.7;
}

/* ── INFO GRID ── */
.pf-info-grid {
  display: grid; grid-template-columns: 1fr 1fr; gap: 20px;
}
.pf-info-card {
  background: var(--dark3);
  border: 1px solid var(--border);
  padding: 28px;
}
.pf-info-card-title {
  font-family: 'Cormorant Garamond', serif;
  font-size: 18px; color: var(--text); font-weight: 500;
  letter-spacing: 0.04em;
  padding-bottom: 14px; margin-bottom: 18px;
  border-bottom: 1px solid var(--border);
}
.pf-info-row {
  display: flex; justify-content: space-between; align-items: center;
  padding: 10px 0; border-bottom: 1px solid rgba(201,168,76,0.07);
}
.pf-info-row:last-of-type { border-bottom: none; }
.pf-info-lbl { font-size: 11px; color: var(--muted); letter-spacing: 0.06em; text-transform: uppercase; }
.pf-info-val { font-size: 13px; color: var(--text); font-weight: 400; text-align: right; max-width: 60%; word-break: break-all; }
.pf-edit-link {
  display: inline-block; margin-top: 18px;
  font-size: 12px; color: var(--gold); letter-spacing: 0.08em;
  text-transform: uppercase; text-decoration: none;
  background: none; border: none; cursor: pointer;
  transition: color 0.2s; padding: 0;
}
.pf-edit-link:hover { color: var(--gold-light); }

/* Mini property in overview */
.pf-mini-prop {
  display: flex; gap: 12px; align-items: center;
  padding: 10px 0; border-bottom: 1px solid rgba(201,168,76,0.07);
}
.pf-mini-prop:last-of-type { border-bottom: none; }
.pf-mini-img {
  width: 56px; height: 44px;
  object-fit: cover; flex-shrink: 0;
  border: 1px solid var(--border);
}
.pf-mini-title { font-size: 13px; color: var(--text); font-weight: 400; }
.pf-mini-price { font-size: 12px; color: var(--gold); margin-top: 2px; }
.pf-mini-loc { font-size: 10px; color: var(--muted); margin-top: 2px; }
.pf-empty-small { font-size: 13px; color: var(--muted); padding: 16px 0; }

/* ── FORM CARDS ── */
.pf-form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
.pf-form-card {
  background: var(--dark3);
  border: 1px solid var(--border);
  padding: 32px;
}
.pf-form-card-title {
  font-family: 'Cormorant Garamond', serif;
  font-size: 20px; color: var(--text); font-weight: 500;
  letter-spacing: 0.04em;
  padding-bottom: 16px; margin-bottom: 24px;
  border-bottom: 1px solid var(--border);
  display: flex; align-items: center; gap: 10px;
}
.pf-form-card-icon { color: var(--gold); font-size: 18px; }
.pf-form-error {
  background: rgba(220,38,38,0.08);
  border: 1px solid rgba(220,38,38,0.3);
  color: #fca5a5;
  font-size: 12px; padding: 10px 14px;
  margin-bottom: 18px; letter-spacing: 0.04em;
}

/* Fields */
.pf-field { margin-bottom: 20px; }
.pf-label {
  display: block; font-size: 9px; font-weight: 600;
  letter-spacing: 0.24em; text-transform: uppercase;
  color: var(--muted); margin-bottom: 8px;
}
.pf-input-wrap {
  display: flex; align-items: center;
  background: #0D0D0D;
  border: 1px solid rgba(201,168,76,0.22);
  transition: border-color 0.25s ease;
}
.pf-input-wrap:focus-within {
  border-color: var(--gold);
  box-shadow: 0 0 0 3px rgba(201,168,76,0.08);
}
.pf-input-wrap--disabled { opacity: 0.5; cursor: not-allowed; }
.pf-input-wrap--pw { }
.pf-input {
  flex: 1; background: transparent; border: none; outline: none;
  padding: 12px 14px;
  color: var(--text); font-family: 'DM Sans', sans-serif;
  font-size: 14px; letter-spacing: 0.02em;
  width: 100%;
}
.pf-input::placeholder { color: rgba(112,104,88,0.6); }
.pf-input:read-only { cursor: not-allowed; }
.pf-eye {
  background: none; border: none; padding: 0 14px;
  color: var(--muted); font-size: 15px; cursor: pointer;
  transition: color 0.2s;
}
.pf-eye:hover { color: var(--gold); }
.pf-field-hint {
  font-size: 10px; color: #5a5040; margin-top: 5px;
  letter-spacing: 0.04em;
}

/* Password strength */
.pf-pw-strength { margin-bottom: 16px; }
.pf-pw-strength-label { font-size: 11px; color: var(--muted); margin-bottom: 6px; }
.pf-pw-strength-label strong { color: var(--text); }
.pf-pw-bar-wrap { display: flex; gap: 4px; }
.pf-pw-bar-seg { flex: 1; height: 3px; transition: background 0.3s ease; }

/* Buttons */
.pf-btn-primary {
  width: 100%; padding: 14px;
  background: var(--gold); color: #080808;
  border: none; cursor: pointer;
  font-family: 'DM Sans', sans-serif;
  font-size: 11px; font-weight: 600;
  letter-spacing: 0.2em; text-transform: uppercase;
  text-align: center; text-decoration: none;
  display: flex; align-items: center; justify-content: center;
  transition: background 0.3s ease, transform 0.2s ease;
  margin-top: 8px;
}
.pf-btn-primary:hover { background: var(--gold-light); transform: translateY(-1px); }
.pf-btn-primary:disabled { opacity: 0.6; cursor: not-allowed; transform: none; }
.pf-btn-primary--link { display: inline-flex; width: auto; padding: 12px 28px; }

/* Danger zone */
.pf-danger-zone {
  margin-top: 32px;
  padding-top: 24px;
  border-top: 1px solid rgba(192,57,43,0.2);
}
.pf-danger-title {
  font-size: 11px; font-weight: 600; letter-spacing: 0.14em;
  text-transform: uppercase; color: #e05252; margin-bottom: 6px;
}
.pf-danger-sub { font-size: 12px; color: var(--muted); margin-bottom: 14px; }
.pf-btn-danger {
  padding: 10px 20px;
  background: transparent;
  border: 1px solid rgba(192,57,43,0.4);
  color: #e05252;
  font-family: 'DM Sans', sans-serif;
  font-size: 11px; font-weight: 500; letter-spacing: 0.12em; text-transform: uppercase;
  cursor: pointer; transition: all 0.25s ease;
}
.pf-btn-danger:hover { background: rgba(192,57,43,0.12); border-color: rgba(192,57,43,0.7); }

/* ── PROPERTY GRID ── */
.pf-prop-grid {
  display: grid; grid-template-columns: repeat(3, 1fr);
  gap: 20px;
}
.pf-prop-card {
  background: var(--dark3);
  border: 1px solid var(--border);
  overflow: hidden;
  transition: transform 0.25s ease, border-color 0.25s ease;
}
.pf-prop-card:hover { transform: translateY(-4px); border-color: rgba(201,168,76,0.4); }
.pf-prop-img-wrap { position: relative; aspect-ratio: 4/3; overflow: hidden; }
.pf-prop-img { width:100%; height:100%; object-fit:cover; display:block; transition: transform 0.4s ease; }
.pf-prop-card:hover .pf-prop-img { transform: scale(1.04); }

.pf-prop-badge {
  position: absolute; top: 12px; left: 12px;
  font-size: 8px; font-weight: 600; letter-spacing: 0.14em;
  padding: 3px 8px; text-transform: uppercase;
}
.pf-prop-badge--buy  { background: var(--gold); color: #080808; }
.pf-prop-badge--rent { background: #3498db; color: #fff; }

.pf-prop-remove {
  position: absolute; top: 10px; right: 10px;
  background: rgba(0,0,0,0.7); border: 1px solid rgba(255,255,255,0.15);
  color: #fca5a5; padding: 4px 8px;
  font-size: 10px; letter-spacing: 0.06em;
  cursor: pointer; transition: all 0.2s ease;
  font-family: 'DM Sans', sans-serif;
}
.pf-prop-remove:hover { background: rgba(192,57,43,0.7); color: #fff; }

.pf-prop-body { padding: 18px; }
.pf-prop-type {
  font-size: 9px; letter-spacing: 0.2em; text-transform: uppercase;
  color: var(--gold); margin-bottom: 6px;
}
.pf-prop-title {
  font-family: 'Cormorant Garamond', serif;
  font-size: 17px; color: var(--text); font-weight: 500;
  margin-bottom: 6px; line-height: 1.3;
}
.pf-prop-loc { font-size: 11px; color: var(--muted); margin-bottom: 10px; }
.pf-prop-price {
  font-family: 'Cormorant Garamond', serif;
  font-size: 20px; color: var(--gold); font-weight: 400;
  margin-bottom: 14px;
}
.pf-prop-footer { display: flex; gap: 10px; align-items: center; justify-content: space-between; }
.pf-prop-view {
  font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase;
  color: var(--gold); text-decoration: none;
  transition: color 0.2s;
}
.pf-prop-view:hover { color: var(--gold-light); }
.pf-prop-enquire {
  font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase;
  color: #080808; background: var(--gold);
  padding: 5px 12px; text-decoration: none;
  transition: background 0.2s;
}
.pf-prop-enquire:hover { background: var(--gold-light); }

/* Cart footer */
.pf-cart-footer {
  display: flex; align-items: center; justify-content: space-between;
  margin-top: 28px; padding: 20px 24px;
  background: var(--dark3); border: 1px solid var(--border);
}
.pf-cart-total { font-size: 13px; color: var(--muted); letter-spacing: 0.06em; }

/* ── VISIT REQUESTS ── */
.pf-visits-list { display: flex; flex-direction: column; gap: 16px; }
.pf-visit-card {
  background: var(--dark3);
  border: 1px solid var(--border);
  display: flex; align-items: flex-start; gap: 0;
  overflow: hidden;
  transition: border-color 0.25s;
}
.pf-visit-card:hover { border-color: rgba(201,168,76,0.4); }

.pf-visit-left {
  display: flex; flex-direction: column; align-items: center;
  justify-content: center; gap: 8px;
  padding: 24px 20px;
  background: rgba(201,168,76,0.05);
  border-right: 1px solid var(--border);
  min-width: 90px;
}
.pf-visit-num {
  font-size: 9px; letter-spacing: 0.18em; color: var(--muted);
  text-transform: uppercase;
}
.pf-visit-date-block { text-align: center; }
.pf-visit-date-day {
  font-family: 'Cormorant Garamond', serif;
  font-size: 36px; color: var(--gold); font-weight: 400; line-height: 1;
}
.pf-visit-date-mon {
  font-size: 10px; color: var(--muted);
  letter-spacing: 0.14em; text-transform: uppercase;
}

.pf-visit-body { flex: 1; padding: 22px 24px; }
.pf-visit-title {
  font-family: 'Cormorant Garamond', serif;
  font-size: 18px; color: var(--text); font-weight: 500;
  margin-bottom: 10px;
}
.pf-visit-meta {
  display: flex; flex-wrap: wrap; gap: 14px;
  font-size: 11px; color: var(--muted);
  margin-bottom: 10px;
}
.pf-visit-msg {
  font-size: 12px; color: var(--muted);
  font-style: italic; margin-bottom: 8px;
  padding-left: 12px; border-left: 2px solid var(--gold);
}
.pf-visit-props { font-size: 11px; color: var(--muted); }
.pf-visit-props strong { color: var(--text); }

.pf-visit-status {
  display: flex; align-items: center; justify-content: center;
  padding: 22px 20px;
  border-left: 1px solid var(--border);
  min-width: 120px;
}
.pf-status-pill {
  font-size: 9px; font-weight: 600; letter-spacing: 0.16em;
  text-transform: uppercase; padding: 6px 12px;
  border: 1px solid;
}
.pf-status--pending   { color: #f39c12; border-color: rgba(243,156,18,0.3); background: rgba(243,156,18,0.08); }
.pf-status--confirmed { color: #58d68d; border-color: rgba(88,214,141,0.3); background: rgba(88,214,141,0.08); }
.pf-status--cancelled { color: #e05252; border-color: rgba(224,82,82,0.3); background: rgba(224,82,82,0.08); }
.pf-status--completed { color: #5dade2; border-color: rgba(93,173,226,0.3); background: rgba(93,173,226,0.08); }
.pf-status--client_request { color: #f39c12; border-color: rgba(243,156,18,0.3); background: rgba(243,156,18,0.08); }
.pf-status--admin_assigns  { color: #af7ac5; border-color: rgba(175,122,197,0.3); background: rgba(175,122,197,0.08); }
.pf-status--client_confirms{ color: #58d68d; border-color: rgba(88,214,141,0.3); background: rgba(88,214,141,0.08); }

/* ── EMPTY STATE ── */
.pf-empty {
  display: flex; flex-direction: column; align-items: center;
  justify-content: center; padding: 80px 40px;
  background: var(--dark3); border: 1px solid var(--border);
  text-align: center;
}
.pf-empty-icon {
  font-size: 48px; color: rgba(201,168,76,0.25);
  margin-bottom: 20px;
}
.pf-empty-title {
  font-family: 'Cormorant Garamond', serif;
  font-size: 24px; color: var(--text); font-weight: 400;
  margin-bottom: 10px;
}
.pf-empty-sub { font-size: 13px; color: var(--muted); margin-bottom: 28px; }

/* ── SKELETON LOADER ── */
.pf-skeleton { pointer-events: none; }
.pf-skel-img { height: 180px !important; background: var(--dark4) !important; }
.pf-skel-line {
  height: 12px; border-radius: 2px;
  background: linear-gradient(90deg, var(--dark4) 25%, #222 50%, var(--dark4) 75%);
  background-size: 200% 100%;
  animation: pf-shimmer 1.4s ease infinite;
  margin-bottom: 8px;
}
@keyframes pf-shimmer {
  from { background-position: 200% 0; }
  to   { background-position: -200% 0; }
}

/* ── SPINNER ── */
.pf-spinner {
  width: 16px; height: 16px;
  border: 2px solid rgba(8,8,8,0.3);
  border-top-color: #080808;
  border-radius: 50%;
  animation: pf-spin 0.7s linear infinite;
  display: inline-block;
}
@keyframes pf-spin { to { transform:rotate(360deg); } }

/* ── LOADING ── */
.pf-loading { font-size: 13px; color: var(--muted); padding: 20px 0; }

/* ── TOAST ── */
.pf-toast {
  position: fixed; bottom: 30px; right: 30px;
  z-index: 9999;
  display: flex; align-items: center; gap: 10px;
  padding: 14px 22px;
  background: var(--dark3);
  border: 1px solid var(--border);
  box-shadow: 0 20px 60px rgba(0,0,0,0.6);
  font-family: 'DM Sans', sans-serif;
  font-size: 13px; color: var(--text);
  letter-spacing: 0.04em;
  animation: pf-toast-in 0.35s cubic-bezier(0.22,1,0.36,1) both;
  max-width: 340px;
}
.pf-toast--success { border-left: 3px solid var(--gold); }
.pf-toast--error   { border-left: 3px solid #e05252; }
.pf-toast--success span { color: var(--gold); font-size: 16px; }
.pf-toast--error   span { color: #e05252; font-size: 16px; }
@keyframes pf-toast-in {
  from { opacity:0; transform:translateX(20px); }
  to   { opacity:1; transform:translateX(0); }
}

/* ── RESPONSIVE ── */
@media (max-width: 1200px) {
  .pf-stats-grid { grid-template-columns: repeat(2, 1fr); }
  .pf-prop-grid  { grid-template-columns: repeat(2, 1fr); }
  .pf-form-grid  { grid-template-columns: 1fr; }
  .pf-info-grid  { grid-template-columns: 1fr; }
}

@media (max-width: 900px) {
  .pf-page { flex-direction: column; padding-top: 120px; }
  .pf-sidebar {
    width: 100%; position: static; height: auto;
    flex-direction: row; flex-wrap: wrap;
    padding: 20px;
  }
  .pf-sidebar-nav { flex-direction: row; flex-wrap: wrap; width: 100%; }
  .pf-main { padding: 24px 20px; }
}

@media (max-width: 600px) {
  .pf-prop-grid { grid-template-columns: 1fr; }
  .pf-stats-grid { grid-template-columns: repeat(2, 1fr); }
  .pf-visit-card { flex-direction: column; }
  .pf-visit-left { flex-direction: row; border-right: none; border-bottom: 1px solid var(--border); width:100%; }
  .pf-visit-status { border-left: none; border-top: 1px solid var(--border); width:100%; }
}
`;