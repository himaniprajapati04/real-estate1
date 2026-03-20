import { useState, useEffect, useRef } from "react";
import axios from "axios";

/* ══════════════════════════════════════════════════════════════
   Settings.jsx — Persist Real Estate · Luxury Dark Gold Theme
   Sections:
     1. Account         — name / email / phone
     2. Security        — change password + active sessions
     3. Notifications   — email & push toggles
     4. Appearance      — theme, language, currency
     5. Privacy         — data & visibility controls
     6. Danger Zone     — logout all / delete account
══════════════════════════════════════════════════════════════ */

/* ── helpers ── */
function getInitials(name = "") {
  return name.trim().split(" ").filter(Boolean).map(w => w[0]).slice(0, 2).join("").toUpperCase() || "U";
}
function fmtDate(d) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}
function pwStrength(pw) {
  let s = 0;
  if (pw.length >= 8)         s++;
  if (/[A-Z]/.test(pw))       s++;
  if (/[0-9]/.test(pw))       s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  const labels = ["Weak", "Fair", "Good", "Strong"];
  const colors = ["#e74c3c", "#e67e22", "#f1c40f", "#58d68d"];
  return { score: s, label: labels[s - 1] || "Weak", color: colors[s - 1] || "#e74c3c" };
}

/* ══ MAIN ══ */
export default function Settings() {
  const [user,       setUser]       = useState(null);
  const [tab,        setTab]        = useState("account");
  const [toast,      setToast]      = useState(null);
  const [confirm,    setConfirm]    = useState(null);   // { msg, onYes }

  /* ── account form ── */
  const [acForm,   setAcForm]   = useState({ name: "", email: "", phone: "" });
  const [acSaving, setAcSaving] = useState(false);
  const [acErr,    setAcErr]    = useState("");

  /* ── password form ── */
  const [pwForm,   setPwForm]   = useState({ current: "", next: "", confirm: "" });
  const [pwSaving, setPwSaving] = useState(false);
  const [pwErr,    setPwErr]    = useState("");
  const [showPw,   setShowPw]   = useState({ current: false, next: false, confirm: false });

  /* ── notifications ── */
  const [notif, setNotif] = useState({
    emailNewProperty:  true,
    emailPriceAlert:   true,
    emailVisitReminder:true,
    emailNewsletter:   false,
    emailPromotions:   false,
    pushAll:           true,
    pushVisitUpdates:  true,
    pushMessages:      true,
  });

  /* ── appearance ── */
  const [appearance, setAppearance] = useState({
    theme:    "dark",
    language: "en",
    currency: "INR",
    density:  "comfortable",
  });

  /* ── privacy ── */
  const [privacy, setPrivacy] = useState({
    showProfile:      true,
    showWishlist:     false,
    showPhone:        false,
    analyticsOptIn:   true,
    marketingEmails:  false,
  });

  /* ── sessions (mock) ── */
  const sessions = [
    { id: 1, device: "Chrome on Windows", location: "Ahmedabad, IN", time: "Now (current)", current: true },
    { id: 2, device: "Safari on iPhone",  location: "Surat, IN",     time: "2 days ago",    current: false },
    { id: 3, device: "Firefox on Mac",    location: "Mumbai, IN",    time: "5 days ago",    current: false },
  ];

  /* ── on mount ── */
  useEffect(() => {
    try {
      const stored = localStorage.getItem("user");
      if (!stored) { window.location.href = "/login"; return; }
      const u = JSON.parse(stored);
      setUser(u);
      setAcForm({ name: u.name || "", email: u.email || "", phone: u.phone || "" });

      /* load saved settings */
      const savedNotif = JSON.parse(localStorage.getItem("settings_notif") || "null");
      const savedApp   = JSON.parse(localStorage.getItem("settings_appearance") || "null");
      const savedPriv  = JSON.parse(localStorage.getItem("settings_privacy") || "null");
      if (savedNotif) setNotif(n => ({ ...n, ...savedNotif }));
      if (savedApp)   setAppearance(a => ({ ...a, ...savedApp }));
      if (savedPriv)  setPrivacy(p => ({ ...p, ...savedPriv }));
    } catch { window.location.href = "/login"; }
  }, []);

  /* ── toast ── */
  function showToast(msg, type = "success") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }

  /* ── save account ── */
  async function handleSaveAccount(e) {
    e.preventDefault();
    setAcErr("");
    if (!acForm.name.trim())  { setAcErr("Name is required"); return; }
    if (!acForm.email.trim()) { setAcErr("Email is required"); return; }
    setAcSaving(true);
    try {
      const res = await axios.put(`http://localhost:5000/users/${user.id}`, {
        name: acForm.name.trim(), email: acForm.email.trim(), phone: acForm.phone.trim(),
      });
      if (res.data.success) {
        const updated = { ...user, name: acForm.name.trim(), email: acForm.email.trim(), phone: acForm.phone.trim() };
        localStorage.setItem("user", JSON.stringify(updated));
        setUser(updated);
        showToast("Account updated successfully!");
      } else { setAcErr(res.data.message || "Update failed"); }
    } catch (err) { setAcErr(err.response?.data?.message || "Server error"); }
    setAcSaving(false);
  }

  /* ── change password ── */
  async function handleChangePassword(e) {
    e.preventDefault();
    setPwErr("");
    if (!pwForm.current)               { setPwErr("Enter current password"); return; }
    if (pwForm.next.length < 6)        { setPwErr("New password must be 6+ characters"); return; }
    if (pwForm.next !== pwForm.confirm) { setPwErr("Passwords do not match"); return; }
    setPwSaving(true);
    try {
      const res = await axios.put(`http://localhost:5000/users/${user.id}/password`, {
        currentPassword: pwForm.current, newPassword: pwForm.next,
      });
      if (res.data.success) {
        setPwForm({ current: "", next: "", confirm: "" });
        showToast("Password changed successfully!");
      } else { setPwErr(res.data.message || "Failed to change password"); }
    } catch (err) { setPwErr(err.response?.data?.message || "Server error"); }
    setPwSaving(false);
  }

  /* ── save notifications ── */
  function handleSaveNotif() {
    localStorage.setItem("settings_notif", JSON.stringify(notif));
    showToast("Notification preferences saved!");
  }

  /* ── save appearance ── */
  function handleSaveAppearance() {
    localStorage.setItem("settings_appearance", JSON.stringify(appearance));
    showToast("Appearance settings saved!");
  }

  /* ── save privacy ── */
  function handleSavePrivacy() {
    localStorage.setItem("settings_privacy", JSON.stringify(privacy));
    showToast("Privacy settings saved!");
  }

  /* ── logout all ── */
  function handleLogoutAll() {
    setConfirm({
      msg: "Sign out from all devices? You will be logged out everywhere.",
      onYes: () => {
        localStorage.removeItem("user");
        window.location.href = "/login";
      },
    });
  }

  /* ── delete account ── */
  function handleDeleteAccount() {
    setConfirm({
      msg: "Permanently delete your account? This action cannot be undone.",
      onYes: () => showToast("Please contact admin@persistrealestate.com to delete your account.", "error"),
    });
  }

  if (!user) return null;

  const TABS = [
    { id: "account",       icon: "◈", label: "Account" },
    { id: "security",      icon: "⬡", label: "Security" },
    { id: "notifications", icon: "◎", label: "Notifications" },
    { id: "appearance",    icon: "◫", label: "Appearance" },
    { id: "privacy",       icon: "◉", label: "Privacy" },
    { id: "danger",        icon: "⚠", label: "Danger Zone" },
  ];

  return (
    <>
      <style>{CSS}</style>

      {/* Toast */}
      {toast && (
        <div className={`st-toast st-toast--${toast.type}`}>
          <span className="st-toast-icon">{toast.type === "success" ? "✓" : "✕"}</span>
          {toast.msg}
        </div>
      )}

      {/* Confirm modal */}
      {confirm && (
        <div className="st-modal-overlay" onClick={() => setConfirm(null)}>
          <div className="st-modal" onClick={e => e.stopPropagation()}>
            <div className="st-modal-icon">⚠</div>
            <div className="st-modal-msg">{confirm.msg}</div>
            <div className="st-modal-actions">
              <button className="st-modal-cancel" onClick={() => setConfirm(null)}>Cancel</button>
              <button className="st-modal-confirm" onClick={() => { confirm.onYes(); setConfirm(null); }}>
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="st-page">

        {/* ══ HEADER BANNER ══ */}
        <div className="st-hero">
          <div className="st-hero-bg" />
          <div className="st-hero-content">
            <div className="st-hero-avatar">{getInitials(user.name)}</div>
            <div>
              <div className="st-hero-tag">Settings</div>
              <div className="st-hero-name">{user.name}</div>
              <div className="st-hero-meta">
                <span>{user.email}</span>
                <span className="st-hero-dot">·</span>
                <span className="st-hero-role">{(user.role || "buyer").toUpperCase()}</span>
                <span className="st-hero-dot">·</span>
                <span>Member since {fmtDate(user.created_at)}</span>
              </div>
            </div>
          </div>
          <div className="st-hero-deco">
            <div className="st-hero-ring r1" />
            <div className="st-hero-ring r2" />
            <div className="st-hero-ring r3" />
          </div>
        </div>

        <div className="st-body">

          {/* ══ TAB BAR ══ */}
          <div className="st-tabs">
            {TABS.map(t => (
              <button
                key={t.id}
                className={`st-tab${tab === t.id ? " active" : ""}${t.id === "danger" ? " danger" : ""}`}
                onClick={() => setTab(t.id)}
              >
                <span className="st-tab-icon">{t.icon}</span>
                <span>{t.label}</span>
              </button>
            ))}
          </div>

          {/* ══ CONTENT ══ */}
          <div className="st-content">

            {/* ─── ACCOUNT ─── */}
            {tab === "account" && (
              <div className="st-anim">
                <SectionTitle icon="◈" title="Account Information" sub="Update your personal details and contact information." />

                {acErr && <ErrorBanner msg={acErr} />}

                <div className="st-card">
                  <form onSubmit={handleSaveAccount} noValidate>
                    <div className="st-form-grid">
                      <Field label="Full Name" id="ac-name" type="text" value={acForm.name}
                        placeholder="Your full name"
                        onChange={v => setAcForm(p => ({ ...p, name: v }))} />
                      <Field label="Email Address" id="ac-email" type="email" value={acForm.email}
                        placeholder="you@example.com"
                        onChange={v => setAcForm(p => ({ ...p, email: v }))} />
                      <Field label="Phone Number" id="ac-phone" type="tel" value={acForm.phone}
                        placeholder="+91 00000 00000"
                        onChange={v => setAcForm(p => ({ ...p, phone: v }))} />
                      <div className="st-field">
                        <label className="st-label">Role</label>
                        <div className="st-input-wrap st-input-disabled">
                          <input className="st-input" value={(user.role || "buyer").toUpperCase()} readOnly />
                        </div>
                        <div className="st-hint">Role is assigned by admin and cannot be changed.</div>
                      </div>
                    </div>
                    <div className="st-form-footer">
                      <button type="submit" className="st-btn-primary" disabled={acSaving}>
                        {acSaving ? <Spinner /> : "Save Changes"}
                      </button>
                    </div>
                  </form>
                </div>

                {/* Account summary */}
                <div className="st-card st-card--flat">
                  <div className="st-card-title">Account Summary</div>
                  <div className="st-summary-grid">
                    {[
                      { lbl: "User ID",     val: `#${user.id}` },
                      { lbl: "Role",        val: (user.role || "buyer").charAt(0).toUpperCase() + (user.role || "buyer").slice(1) },
                      { lbl: "Joined",      val: fmtDate(user.created_at) },
                      { lbl: "Status",      val: "Active" },
                      { lbl: "Email",       val: user.email },
                      { lbl: "Phone",       val: user.phone || "Not set" },
                    ].map(r => (
                      <div className="st-summary-row" key={r.lbl}>
                        <div className="st-summary-lbl">{r.lbl}</div>
                        <div className="st-summary-val">{r.val}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ─── SECURITY ─── */}
            {tab === "security" && (
              <div className="st-anim">
                <SectionTitle icon="⬡" title="Security Settings" sub="Keep your account secure with a strong password." />

                {pwErr && <ErrorBanner msg={pwErr} />}

                <div className="st-two-col">
                  {/* Change password */}
                  <div className="st-card">
                    <div className="st-card-title">Change Password</div>
                    <form onSubmit={handleChangePassword} noValidate>
                      {[
                        { id: "pw-cur",  label: "Current Password", key: "current", val: pwForm.current },
                        { id: "pw-nxt",  label: "New Password",     key: "next",    val: pwForm.next },
                        { id: "pw-cnf",  label: "Confirm Password", key: "confirm", val: pwForm.confirm },
                      ].map(f => (
                        <div className="st-field" key={f.id}>
                          <label className="st-label" htmlFor={f.id}>{f.label}</label>
                          <div className="st-input-wrap">
                            <input
                              id={f.id}
                              type={showPw[f.key] ? "text" : "password"}
                              className="st-input"
                              placeholder="••••••••"
                              value={f.val}
                              onChange={e => setPwForm(p => ({ ...p, [f.key]: e.target.value }))}
                            />
                            <button type="button" className="st-eye"
                              onClick={() => setShowPw(p => ({ ...p, [f.key]: !p[f.key] }))}>
                              {showPw[f.key] ? "🙈" : "👁"}
                            </button>
                          </div>
                        </div>
                      ))}

                      {/* Strength meter */}
                      {pwForm.next && (() => {
                        const s = pwStrength(pwForm.next);
                        return (
                          <div className="st-strength">
                            <div className="st-strength-label">
                              Strength: <strong style={{ color: s.color }}>{s.label}</strong>
                            </div>
                            <div className="st-strength-bars">
                              {[0, 1, 2, 3].map(i => (
                                <div key={i} className="st-strength-seg"
                                  style={{ background: i < s.score ? s.color : "rgba(255,255,255,0.08)" }} />
                              ))}
                            </div>
                            <div className="st-strength-tips">
                              {["8+ characters", "Uppercase letter", "Number", "Special character"].map((tip, i) => (
                                <span key={i} className={`st-strength-tip${i < s.score ? " met" : ""}`}>
                                  {i < s.score ? "✓" : "○"} {tip}
                                </span>
                              ))}
                            </div>
                          </div>
                        );
                      })()}

                      <button type="submit" className="st-btn-primary" disabled={pwSaving}>
                        {pwSaving ? <Spinner /> : "Update Password"}
                      </button>
                    </form>
                  </div>

                  {/* Active sessions */}
                  <div className="st-card">
                    <div className="st-card-title">Active Sessions</div>
                    <div className="st-card-sub">These are all devices currently logged into your account.</div>
                    <div className="st-sessions">
                      {sessions.map(s => (
                        <div className="st-session" key={s.id}>
                          <div className="st-session-icon">{s.device.includes("iPhone") ? "📱" : s.device.includes("Mac") ? "💻" : "🖥"}</div>
                          <div className="st-session-info">
                            <div className="st-session-device">{s.device}</div>
                            <div className="st-session-meta">{s.location} · {s.time}</div>
                          </div>
                          {s.current
                            ? <div className="st-session-current">Current</div>
                            : <button className="st-session-revoke" onClick={() => showToast("Session revoked")}>Revoke</button>
                          }
                        </div>
                      ))}
                    </div>
                    <button className="st-btn-outline" onClick={handleLogoutAll} style={{ marginTop: 20 }}>
                      Sign Out All Devices
                    </button>
                  </div>
                </div>

                {/* 2FA notice */}
                <div className="st-card st-card--info">
                  <div className="st-info-row">
                    <div>
                      <div className="st-card-title">Two-Factor Authentication</div>
                      <div className="st-card-sub">Add an extra layer of security to your account.</div>
                    </div>
                    <div className="st-badge st-badge--soon">Coming Soon</div>
                  </div>
                </div>
              </div>
            )}

            {/* ─── NOTIFICATIONS ─── */}
            {tab === "notifications" && (
              <div className="st-anim">
                <SectionTitle icon="◎" title="Notification Preferences" sub="Choose how and when you want to be notified." />

                <div className="st-two-col">
                  {/* Email notifications */}
                  <div className="st-card">
                    <div className="st-card-title">✉ Email Notifications</div>
                    {[
                      { key: "emailNewProperty",   label: "New Property Listings",   sub: "Get notified when new properties match your search" },
                      { key: "emailPriceAlert",    label: "Price Change Alerts",     sub: "Alert when a saved property's price changes" },
                      { key: "emailVisitReminder", label: "Visit Reminders",         sub: "Reminder 24h before your scheduled visit" },
                      { key: "emailNewsletter",    label: "Weekly Newsletter",       sub: "Market insights and real estate news" },
                      { key: "emailPromotions",    label: "Promotions & Offers",     sub: "Exclusive deals and special offers" },
                    ].map(n => (
                      <Toggle key={n.key} label={n.label} sub={n.sub}
                        value={notif[n.key]}
                        onChange={v => setNotif(p => ({ ...p, [n.key]: v }))} />
                    ))}
                  </div>

                  {/* Push notifications */}
                  <div className="st-card">
                    <div className="st-card-title">🔔 Push Notifications</div>
                    {[
                      { key: "pushAll",          label: "All Notifications",  sub: "Master toggle for all push notifications" },
                      { key: "pushVisitUpdates", label: "Visit Status Updates",sub: "Updates when your visit request is processed" },
                      { key: "pushMessages",     label: "Agent Messages",     sub: "When an agent sends you a message" },
                    ].map(n => (
                      <Toggle key={n.key} label={n.label} sub={n.sub}
                        value={notif[n.key]}
                        onChange={v => setNotif(p => ({ ...p, [n.key]: v }))} />
                    ))}

                    {/* Frequency */}
                    <div className="st-field" style={{ marginTop: 24 }}>
                      <label className="st-label">Email Digest Frequency</label>
                      <div className="st-input-wrap">
                        <select className="st-input st-select">
                          <option>Immediately</option>
                          <option>Daily Digest</option>
                          <option>Weekly Digest</option>
                          <option>Never</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="st-form-footer">
                  <button className="st-btn-primary" onClick={handleSaveNotif}>
                    Save Notification Settings
                  </button>
                </div>
              </div>
            )}

            {/* ─── APPEARANCE ─── */}
            {tab === "appearance" && (
              <div className="st-anim">
                <SectionTitle icon="◫" title="Appearance" sub="Personalise how Persist Real Estate looks for you." />

                <div className="st-two-col">
                  <div className="st-card">
                    <div className="st-card-title">Theme</div>
                    <div className="st-theme-grid">
                      {[
                        { val: "dark",  label: "Dark",  desc: "Midnight luxury" },
                        { val: "light", label: "Light", desc: "Clean & bright" },
                        { val: "auto",  label: "Auto",  desc: "Match system" },
                      ].map(t => (
                        <button
                          key={t.val}
                          className={`st-theme-card${appearance.theme === t.val ? " active" : ""}`}
                          onClick={() => setAppearance(p => ({ ...p, theme: t.val }))}
                        >
                          <div className={`st-theme-preview st-theme-preview--${t.val}`}>
                            <div className="st-tp-header" />
                            <div className="st-tp-body">
                              <div className="st-tp-line" />
                              <div className="st-tp-line short" />
                            </div>
                          </div>
                          <div className="st-theme-label">{t.label}</div>
                          <div className="st-theme-desc">{t.desc}</div>
                          {appearance.theme === t.val && <div className="st-theme-check">✓</div>}
                        </button>
                      ))}
                    </div>

                    <div className="st-field" style={{ marginTop: 28 }}>
                      <label className="st-label">Interface Density</label>
                      <div className="st-density-row">
                        {["compact", "comfortable", "spacious"].map(d => (
                          <button
                            key={d}
                            className={`st-density-btn${appearance.density === d ? " active" : ""}`}
                            onClick={() => setAppearance(p => ({ ...p, density: d }))}
                          >
                            {d.charAt(0).toUpperCase() + d.slice(1)}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="st-card">
                    <div className="st-card-title">Language & Region</div>

                    <div className="st-field">
                      <label className="st-label">Language</label>
                      <div className="st-input-wrap">
                        <select className="st-input st-select"
                          value={appearance.language}
                          onChange={e => setAppearance(p => ({ ...p, language: e.target.value }))}>
                          <option value="en">English</option>
                          <option value="hi">हिन्दी (Hindi)</option>
                          <option value="gu">ગુજરાતી (Gujarati)</option>
                          <option value="mr">मराठी (Marathi)</option>
                        </select>
                      </div>
                    </div>

                    <div className="st-field">
                      <label className="st-label">Currency Display</label>
                      <div className="st-input-wrap">
                        <select className="st-input st-select"
                          value={appearance.currency}
                          onChange={e => setAppearance(p => ({ ...p, currency: e.target.value }))}>
                          <option value="INR">₹ Indian Rupee (INR)</option>
                          <option value="USD">$ US Dollar (USD)</option>
                          <option value="EUR">€ Euro (EUR)</option>
                          <option value="GBP">£ British Pound (GBP)</option>
                        </select>
                      </div>
                    </div>

                    <div className="st-field">
                      <label className="st-label">Date Format</label>
                      <div className="st-input-wrap">
                        <select className="st-input st-select">
                          <option>DD/MM/YYYY</option>
                          <option>MM/DD/YYYY</option>
                          <option>YYYY-MM-DD</option>
                        </select>
                      </div>
                    </div>

                    <div className="st-field">
                      <label className="st-label">Time Zone</label>
                      <div className="st-input-wrap">
                        <select className="st-input st-select">
                          <option>Asia/Kolkata (IST +5:30)</option>
                          <option>UTC</option>
                          <option>America/New_York (EST)</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="st-form-footer">
                  <button className="st-btn-primary" onClick={handleSaveAppearance}>
                    Save Appearance Settings
                  </button>
                </div>
              </div>
            )}

            {/* ─── PRIVACY ─── */}
            {tab === "privacy" && (
              <div className="st-anim">
                <SectionTitle icon="◉" title="Privacy & Data" sub="Control who can see your information and how your data is used." />

                <div className="st-two-col">
                  <div className="st-card">
                    <div className="st-card-title">Profile Visibility</div>
                    {[
                      { key: "showProfile",  label: "Public Profile",    sub: "Allow others to view your profile page" },
                      { key: "showWishlist", label: "Public Wishlist",   sub: "Allow others to see your saved properties" },
                      { key: "showPhone",    label: "Show Phone Number", sub: "Display your phone number to agents" },
                    ].map(n => (
                      <Toggle key={n.key} label={n.label} sub={n.sub}
                        value={privacy[n.key]}
                        onChange={v => setPrivacy(p => ({ ...p, [n.key]: v }))} />
                    ))}
                  </div>

                  <div className="st-card">
                    <div className="st-card-title">Data & Analytics</div>
                    {[
                      { key: "analyticsOptIn",  label: "Usage Analytics",     sub: "Help us improve by sharing anonymous usage data" },
                      { key: "marketingEmails", label: "Personalised Ads",    sub: "Receive tailored property recommendations via email" },
                    ].map(n => (
                      <Toggle key={n.key} label={n.label} sub={n.sub}
                        value={privacy[n.key]}
                        onChange={v => setPrivacy(p => ({ ...p, [n.key]: v }))} />
                    ))}

                    {/* Data actions */}
                    <div className="st-data-actions">
                      <button className="st-btn-outline" onClick={() => showToast("Your data export will be emailed to you within 24 hours.")}>
                        ⬇ Download My Data
                      </button>
                      <button className="st-btn-outline" onClick={() => showToast("All cookies cleared.", "error")}>
                        ✕ Clear All Cookies
                      </button>
                    </div>
                  </div>
                </div>

                {/* Cookie policy notice */}
                <div className="st-card st-card--info">
                  <div className="st-info-row">
                    <div>
                      <div className="st-card-title">Cookie Policy</div>
                      <div className="st-card-sub">
                        We use essential cookies to operate the site and optional cookies to personalise your experience.
                        Essential cookies cannot be disabled.
                      </div>
                    </div>
                    <a href="/privacy-policy" className="st-link-btn">Read Policy →</a>
                  </div>
                  <div className="st-cookie-types">
                    {[
                      { name: "Essential",     status: "Always On", color: "#58d68d" },
                      { name: "Analytics",     status: "Optional",  color: "#f1c40f" },
                      { name: "Marketing",     status: "Optional",  color: "#f1c40f" },
                      { name: "Preferences",   status: "Optional",  color: "#f1c40f" },
                    ].map(c => (
                      <div className="st-cookie-type" key={c.name}>
                        <div className="st-cookie-dot" style={{ background: c.color }} />
                        <div className="st-cookie-name">{c.name}</div>
                        <div className="st-cookie-status" style={{ color: c.color }}>{c.status}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="st-form-footer">
                  <button className="st-btn-primary" onClick={handleSavePrivacy}>
                    Save Privacy Settings
                  </button>
                </div>
              </div>
            )}

            {/* ─── DANGER ZONE ─── */}
            {tab === "danger" && (
              <div className="st-anim">
                <SectionTitle icon="⚠" title="Danger Zone" sub="These actions are permanent and cannot be undone." danger />

                <div className="st-danger-list">

                  <div className="st-danger-card">
                    <div className="st-danger-left">
                      <div className="st-danger-icon">⇥</div>
                      <div>
                        <div className="st-danger-title">Sign Out Everywhere</div>
                        <div className="st-danger-sub">
                          Sign out from all devices and sessions. You will need to log in again on every device.
                        </div>
                      </div>
                    </div>
                    <button className="st-btn-warn" onClick={handleLogoutAll}>
                      Sign Out All
                    </button>
                  </div>

                  <div className="st-danger-card">
                    <div className="st-danger-left">
                      <div className="st-danger-icon">◫</div>
                      <div>
                        <div className="st-danger-title">Clear All Activity</div>
                        <div className="st-danger-sub">
                          Remove all your wishlist items, cart items, and visit history from local storage.
                        </div>
                      </div>
                    </div>
                    <button className="st-btn-warn" onClick={() => setConfirm({
                      msg: "Clear all saved activity? Wishlist, cart, and local preferences will be removed.",
                      onYes: () => {
                        ["wishlist", "cart", "settings_notif", "settings_appearance", "settings_privacy"].forEach(k => localStorage.removeItem(k));
                        showToast("All activity cleared.");
                      }
                    })}>
                      Clear Activity
                    </button>
                  </div>

                  <div className="st-danger-card st-danger-card--red">
                    <div className="st-danger-left">
                      <div className="st-danger-icon" style={{ color: "#e05252" }}>✕</div>
                      <div>
                        <div className="st-danger-title" style={{ color: "#e05252" }}>Delete Account</div>
                        <div className="st-danger-sub">
                          Permanently delete your account and all associated data.
                          This action <strong>cannot be reversed.</strong>
                        </div>
                      </div>
                    </div>
                    <button className="st-btn-danger" onClick={handleDeleteAccount}>
                      Delete Account
                    </button>
                  </div>

                </div>

                {/* Warning notice */}
                <div className="st-card st-card--warn">
                  <div className="st-warn-content">
                    <div className="st-warn-icon">⚠</div>
                    <div>
                      <div className="st-card-title">Before you proceed</div>
                      <div className="st-card-sub">
                        If you have active visit requests or enquiries, please resolve them before deleting your account.
                        Contact us at <strong>support@persistrealestate.com</strong> if you need assistance.
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

          </div>{/* /st-content */}
        </div>{/* /st-body */}
      </div>{/* /st-page */}
    </>
  );
}

/* ══ SUB-COMPONENTS ══ */

function SectionTitle({ icon, title, sub, danger }) {
  return (
    <div className={`st-section-title${danger ? " st-section-title--danger" : ""}`}>
      <div className="st-section-icon">{icon}</div>
      <div>
        <div className="st-section-name">{title}</div>
        <div className="st-section-sub">{sub}</div>
      </div>
    </div>
  );
}

function Field({ label, id, type, value, placeholder, onChange }) {
  return (
    <div className="st-field">
      <label className="st-label" htmlFor={id}>{label}</label>
      <div className="st-input-wrap">
        <input
          id={id} type={type} className="st-input"
          placeholder={placeholder} value={value}
          onChange={e => onChange(e.target.value)}
        />
      </div>
    </div>
  );
}

function Toggle({ label, sub, value, onChange }) {
  return (
    <div className="st-toggle-row">
      <div className="st-toggle-info">
        <div className="st-toggle-label">{label}</div>
        <div className="st-toggle-sub">{sub}</div>
      </div>
      <button
        className={`st-toggle${value ? " on" : ""}`}
        onClick={() => onChange(!value)}
        role="switch"
        aria-checked={value}
      >
        <div className="st-toggle-knob" />
      </button>
    </div>
  );
}

function ErrorBanner({ msg }) {
  return (
    <div className="st-error">
      <span>⚠</span> {msg}
    </div>
  );
}

function Spinner() {
  return <span className="st-spinner" />;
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
  --red: #e05252;
}

/* ── PAGE ── */
.st-page {
  min-height: 100vh;
  background: var(--dark);
  font-family: 'DM Sans', sans-serif;
  padding-top: 130px;
}

/* ── HERO BANNER ── */
.st-hero {
  position: relative; overflow: hidden;
  background: var(--dark2);
  border-bottom: 1px solid var(--border);
  padding: 40px 60px;
  display: flex; align-items: center;
}
.st-hero-bg {
  position: absolute; inset: 0;
  background: linear-gradient(135deg, rgba(201,168,76,0.07) 0%, transparent 55%);
  pointer-events: none;
}
.st-hero-content {
  position: relative; z-index: 2;
  display: flex; align-items: center; gap: 28px;
}
.st-hero-avatar {
  width: 72px; height: 72px; border-radius: 50%;
  background: linear-gradient(135deg, var(--gold), #8B6914);
  display: flex; align-items: center; justify-content: center;
  font-family: 'Cormorant Garamond', serif;
  font-size: 26px; font-weight: 600; color: #080808;
  border: 2px solid var(--gold);
  flex-shrink: 0;
}
.st-hero-tag {
  font-size: 9px; letter-spacing: 0.28em; text-transform: uppercase;
  color: var(--gold); margin-bottom: 8px;
  display: flex; align-items: center; gap: 10px;
}
.st-hero-tag::before { content:''; width:24px; height:1px; background:var(--gold); display:inline-block; }
.st-hero-name {
  font-family: 'Cormorant Garamond', serif;
  font-size: 28px; color: var(--text); font-weight: 400;
  letter-spacing: 0.02em; margin-bottom: 8px;
}
.st-hero-meta {
  display: flex; align-items: center; gap: 8px;
  flex-wrap: wrap;
  font-size: 11px; color: var(--muted); letter-spacing: 0.04em;
}
.st-hero-dot { color: var(--border); }
.st-hero-role {
  color: var(--gold); font-weight: 500; letter-spacing: 0.12em;
}
.st-hero-deco {
  position: absolute; right: 40px; top: 50%;
  transform: translateY(-50%);
  pointer-events: none;
}
.st-hero-ring {
  position: absolute; border-radius: 50%;
  border: 1px solid rgba(201,168,76,0.12);
}
.st-hero-ring.r1 { width: 80px;  height: 80px;  top: -40px; right: -20px; }
.st-hero-ring.r2 { width: 140px; height: 140px; top: -70px; right: -50px; }
.st-hero-ring.r3 { width: 200px; height: 200px; top: -100px; right: -80px; }

/* ── BODY ── */
.st-body { max-width: 1200px; margin: 0 auto; padding: 40px 60px 80px; }

/* ── TAB BAR ── */
.st-tabs {
  display: flex; gap: 0;
  border: 1px solid var(--border);
  margin-bottom: 36px;
  overflow-x: auto;
  scrollbar-width: none;
}
.st-tabs::-webkit-scrollbar { display: none; }
.st-tab {
  flex: 1; min-width: 110px;
  display: flex; align-items: center; justify-content: center; gap: 7px;
  padding: 14px 16px;
  background: none; border: none; border-right: 1px solid var(--border);
  cursor: pointer;
  font-family: 'DM Sans', sans-serif;
  font-size: 11px; font-weight: 400; letter-spacing: 0.1em; text-transform: uppercase;
  color: var(--muted);
  transition: all 0.25s ease;
  white-space: nowrap;
}
.st-tab:last-child { border-right: none; }
.st-tab:hover { color: var(--text); background: rgba(201,168,76,0.04); }
.st-tab.active {
  color: var(--gold);
  background: rgba(201,168,76,0.08);
  box-shadow: inset 0 -2px 0 var(--gold);
}
.st-tab.danger { }
.st-tab.danger:hover { color: var(--red); }
.st-tab.danger.active { color: var(--red); box-shadow: inset 0 -2px 0 var(--red); background: rgba(224,82,82,0.06); }
.st-tab-icon { font-size: 13px; }

/* ── CONTENT ── */
.st-content { }
.st-anim { animation: st-in 0.35s cubic-bezier(0.22,1,0.36,1) both; }
@keyframes st-in {
  from { opacity:0; transform:translateY(14px); }
  to   { opacity:1; transform:translateY(0); }
}

/* ── SECTION TITLE ── */
.st-section-title {
  display: flex; align-items: flex-start; gap: 16px;
  margin-bottom: 28px;
  padding-bottom: 24px;
  border-bottom: 1px solid var(--border);
}
.st-section-title--danger .st-section-icon { color: var(--red); }
.st-section-icon {
  font-size: 22px; color: var(--gold);
  margin-top: 2px; flex-shrink: 0;
}
.st-section-name {
  font-family: 'Cormorant Garamond', serif;
  font-size: 26px; color: var(--text); font-weight: 400;
  letter-spacing: 0.02em; margin-bottom: 4px;
}
.st-section-sub { font-size: 12px; color: var(--muted); letter-spacing: 0.04em; }

/* ── CARDS ── */
.st-card {
  background: var(--dark2);
  border: 1px solid var(--border);
  padding: 28px 32px;
  margin-bottom: 20px;
}
.st-card--flat { background: var(--dark3); }
.st-card--info {
  background: rgba(201,168,76,0.04);
  border-color: rgba(201,168,76,0.25);
}
.st-card--warn {
  background: rgba(224,82,82,0.04);
  border-color: rgba(224,82,82,0.2);
}
.st-card-title {
  font-family: 'Cormorant Garamond', serif;
  font-size: 18px; color: var(--text); font-weight: 500;
  letter-spacing: 0.04em;
  margin-bottom: 6px;
}
.st-card-sub { font-size: 12px; color: var(--muted); line-height: 1.7; margin-bottom: 0; }

/* ── TWO COL ── */
.st-two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px; }

/* ── FORM ── */
.st-form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
.st-form-footer { display: flex; justify-content: flex-start; margin-top: 8px; }

.st-field { margin-bottom: 20px; }
.st-label {
  display: block; font-size: 9px; font-weight: 600;
  letter-spacing: 0.24em; text-transform: uppercase;
  color: var(--muted); margin-bottom: 8px;
}
.st-input-wrap {
  display: flex; align-items: center;
  background: var(--dark);
  border: 1px solid rgba(201,168,76,0.22);
  transition: border-color 0.25s, box-shadow 0.25s;
}
.st-input-wrap:focus-within {
  border-color: var(--gold);
  box-shadow: 0 0 0 3px rgba(201,168,76,0.08);
}
.st-input-disabled { opacity: 0.45; cursor: not-allowed; }
.st-input {
  flex: 1; background: transparent; border: none; outline: none;
  padding: 12px 14px; color: var(--text);
  font-family: 'DM Sans', sans-serif; font-size: 14px;
  width: 100%;
}
.st-input::placeholder { color: rgba(112,104,88,0.6); }
.st-input:read-only { cursor: not-allowed; }
.st-select {
  appearance: none; cursor: pointer;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%23A09880' stroke-width='1.5' fill='none'/%3E%3C/svg%3E");
  background-repeat: no-repeat; background-position: right 14px center;
  padding-right: 36px;
}
.st-select option { background: var(--dark2); color: var(--text); }
.st-hint { font-size: 10px; color: #5a5040; margin-top: 5px; letter-spacing: 0.04em; }
.st-eye {
  background: none; border: none; padding: 0 14px;
  color: var(--muted); font-size: 15px; cursor: pointer;
  transition: color 0.2s;
}
.st-eye:hover { color: var(--gold); }

/* ── ACCOUNT SUMMARY ── */
.st-summary-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0; }
.st-summary-row {
  display: flex; justify-content: space-between; align-items: center;
  padding: 11px 0; border-bottom: 1px solid rgba(201,168,76,0.07);
}
.st-summary-row:last-child, .st-summary-row:nth-last-child(2) { border-bottom: none; }
.st-summary-lbl { font-size: 10px; color: var(--muted); letter-spacing: 0.08em; text-transform: uppercase; }
.st-summary-val { font-size: 13px; color: var(--text); text-align: right; word-break: break-all; }

/* ── PASSWORD STRENGTH ── */
.st-strength { margin-bottom: 16px; }
.st-strength-label { font-size: 11px; color: var(--muted); margin-bottom: 6px; }
.st-strength-bars { display: flex; gap: 4px; margin-bottom: 10px; }
.st-strength-seg { flex: 1; height: 3px; transition: background 0.3s; }
.st-strength-tips { display: flex; flex-wrap: wrap; gap: 6px; }
.st-strength-tip {
  font-size: 9px; letter-spacing: 0.06em; padding: 3px 8px;
  border: 1px solid rgba(255,255,255,0.08); color: var(--muted);
}
.st-strength-tip.met { border-color: rgba(88,214,141,0.3); color: #58d68d; }

/* ── SESSIONS ── */
.st-sessions { display: flex; flex-direction: column; gap: 0; }
.st-session {
  display: flex; align-items: center; gap: 14px;
  padding: 14px 0; border-bottom: 1px solid rgba(201,168,76,0.07);
}
.st-session:last-child { border-bottom: none; }
.st-session-icon { font-size: 20px; flex-shrink: 0; }
.st-session-info { flex: 1; }
.st-session-device { font-size: 13px; color: var(--text); font-weight: 400; }
.st-session-meta { font-size: 10px; color: var(--muted); margin-top: 2px; letter-spacing: 0.04em; }
.st-session-current {
  font-size: 9px; letter-spacing: 0.12em; text-transform: uppercase;
  color: #58d68d; border: 1px solid rgba(88,214,141,0.3);
  padding: 4px 8px; flex-shrink: 0;
}
.st-session-revoke {
  font-size: 9px; letter-spacing: 0.1em; text-transform: uppercase;
  color: var(--red); border: 1px solid rgba(224,82,82,0.3);
  padding: 4px 10px; background: none; cursor: pointer; flex-shrink: 0;
  transition: all 0.2s;
}
.st-session-revoke:hover { background: rgba(224,82,82,0.1); }

/* ── BADGE ── */
.st-badge { font-size: 9px; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; padding: 5px 12px; flex-shrink: 0; }
.st-badge--soon { color: var(--muted); border: 1px solid var(--border); }

/* ── INFO ROW ── */
.st-info-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 20px; margin-bottom: 16px; }
.st-link-btn {
  font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase;
  color: var(--gold); text-decoration: none; white-space: nowrap;
  transition: color 0.2s; flex-shrink: 0;
  background: none; border: none; cursor: pointer; padding: 0;
}
.st-link-btn:hover { color: var(--gold-light); }

/* ── COOKIES ── */
.st-cookie-types { display: flex; gap: 20px; flex-wrap: wrap; margin-top: 16px; }
.st-cookie-type { display: flex; align-items: center; gap: 8px; }
.st-cookie-dot { width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; }
.st-cookie-name { font-size: 11px; color: var(--muted); letter-spacing: 0.06em; }
.st-cookie-status { font-size: 10px; font-weight: 600; letter-spacing: 0.08em; }

/* ── TOGGLES ── */
.st-toggle-row {
  display: flex; align-items: center; justify-content: space-between;
  padding: 14px 0; border-bottom: 1px solid rgba(201,168,76,0.07);
}
.st-toggle-row:last-of-type { border-bottom: none; }
.st-toggle-info { flex: 1; padding-right: 20px; }
.st-toggle-label { font-size: 13px; color: var(--text); font-weight: 400; }
.st-toggle-sub { font-size: 11px; color: var(--muted); margin-top: 2px; }
.st-toggle {
  width: 44px; height: 24px; border-radius: 12px;
  background: rgba(255,255,255,0.08);
  border: 1px solid rgba(255,255,255,0.12);
  cursor: pointer; position: relative;
  transition: background 0.3s ease, border-color 0.3s ease;
  flex-shrink: 0;
}
.st-toggle.on { background: var(--gold); border-color: var(--gold); }
.st-toggle-knob {
  position: absolute; top: 3px; left: 3px;
  width: 16px; height: 16px; border-radius: 50%;
  background: rgba(255,255,255,0.4);
  transition: transform 0.3s cubic-bezier(0.34,1.56,0.64,1), background 0.3s;
}
.st-toggle.on .st-toggle-knob { transform: translateX(20px); background: #080808; }

/* ── THEME PICKER ── */
.st-theme-grid { display: flex; gap: 12px; }
.st-theme-card {
  flex: 1; border: 1px solid var(--border);
  background: var(--dark3); cursor: pointer; padding: 0;
  position: relative; overflow: hidden;
  transition: border-color 0.25s, transform 0.2s;
}
.st-theme-card:hover { transform: translateY(-2px); border-color: rgba(201,168,76,0.4); }
.st-theme-card.active { border-color: var(--gold); }
.st-theme-preview {
  height: 70px; position: relative; overflow: hidden;
}
.st-theme-preview--dark  { background: #0D0D0D; }
.st-theme-preview--light { background: #f5f5f0; }
.st-theme-preview--auto  { background: linear-gradient(90deg,#0D0D0D 50%,#f5f5f0 50%); }
.st-tp-header { height: 10px; background: rgba(201,168,76,0.3); margin: 8px 8px 6px; }
.st-tp-body { padding: 0 8px; display: flex; flex-direction: column; gap: 4px; }
.st-tp-line { height: 5px; background: rgba(201,168,76,0.15); border-radius: 2px; }
.st-tp-line.short { width: 60%; }
.st-theme-label {
  font-size: 11px; font-weight: 500; color: var(--text);
  letter-spacing: 0.08em; text-transform: uppercase;
  text-align: center; padding: 8px 0 2px;
}
.st-theme-desc { font-size: 9px; color: var(--muted); text-align: center; padding-bottom: 10px; }
.st-theme-check {
  position: absolute; top: 6px; right: 6px;
  width: 18px; height: 18px; border-radius: 50%;
  background: var(--gold); color: #080808;
  font-size: 10px; font-weight: 700;
  display: flex; align-items: center; justify-content: center;
}

/* ── DENSITY ── */
.st-density-row { display: flex; gap: 0; border: 1px solid var(--border); }
.st-density-btn {
  flex: 1; padding: 10px;
  background: none; border: none; border-right: 1px solid var(--border);
  cursor: pointer;
  font-family: 'DM Sans', sans-serif;
  font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase;
  color: var(--muted); transition: all 0.2s;
}
.st-density-btn:last-child { border-right: none; }
.st-density-btn:hover { color: var(--text); background: rgba(201,168,76,0.05); }
.st-density-btn.active { color: var(--gold); background: rgba(201,168,76,0.1); }

/* ── DATA ACTIONS ── */
.st-data-actions { display: flex; gap: 12px; margin-top: 24px; flex-wrap: wrap; }

/* ── DANGER LIST ── */
.st-danger-list { display: flex; flex-direction: column; gap: 16px; margin-bottom: 20px; }
.st-danger-card {
  background: var(--dark2);
  border: 1px solid var(--border);
  padding: 24px 28px;
  display: flex; align-items: center; gap: 20px;
  transition: border-color 0.25s;
}
.st-danger-card:hover { border-color: rgba(201,168,76,0.3); }
.st-danger-card--red { border-color: rgba(224,82,82,0.2); }
.st-danger-card--red:hover { border-color: rgba(224,82,82,0.5); }
.st-danger-left { display: flex; align-items: flex-start; gap: 16px; flex: 1; }
.st-danger-icon { font-size: 22px; color: var(--gold); flex-shrink: 0; margin-top: 2px; }
.st-danger-title { font-size: 14px; color: var(--text); font-weight: 500; margin-bottom: 4px; }
.st-danger-sub { font-size: 12px; color: var(--muted); line-height: 1.6; }
.st-danger-sub strong { color: var(--text); }

/* ── WARN CONTENT ── */
.st-warn-content { display: flex; align-items: flex-start; gap: 16px; }
.st-warn-icon { font-size: 20px; color: var(--red); flex-shrink: 0; }

/* ── BUTTONS ── */
.st-btn-primary {
  padding: 12px 28px; background: var(--gold);
  color: #080808; border: none; cursor: pointer;
  font-family: 'DM Sans', sans-serif;
  font-size: 11px; font-weight: 600; letter-spacing: 0.2em; text-transform: uppercase;
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  transition: background 0.3s, transform 0.2s;
  text-decoration: none;
}
.st-btn-primary:hover { background: var(--gold-light); transform: translateY(-1px); }
.st-btn-primary:disabled { opacity: 0.6; cursor: not-allowed; transform: none; }

.st-btn-outline {
  padding: 10px 20px;
  background: transparent; border: 1px solid var(--border);
  color: var(--muted);
  font-family: 'DM Sans', sans-serif;
  font-size: 11px; font-weight: 400; letter-spacing: 0.12em; text-transform: uppercase;
  cursor: pointer; transition: all 0.25s ease;
}
.st-btn-outline:hover { border-color: var(--gold); color: var(--gold); }

.st-btn-warn {
  padding: 10px 20px; flex-shrink: 0;
  background: rgba(243,156,18,0.08);
  border: 1px solid rgba(243,156,18,0.3);
  color: #f39c12;
  font-family: 'DM Sans', sans-serif;
  font-size: 11px; font-weight: 500; letter-spacing: 0.12em; text-transform: uppercase;
  cursor: pointer; transition: all 0.25s ease; white-space: nowrap;
}
.st-btn-warn:hover { background: rgba(243,156,18,0.18); border-color: rgba(243,156,18,0.6); }

.st-btn-danger {
  padding: 10px 20px; flex-shrink: 0;
  background: rgba(224,82,82,0.08);
  border: 1px solid rgba(224,82,82,0.35);
  color: var(--red);
  font-family: 'DM Sans', sans-serif;
  font-size: 11px; font-weight: 500; letter-spacing: 0.12em; text-transform: uppercase;
  cursor: pointer; transition: all 0.25s ease; white-space: nowrap;
}
.st-btn-danger:hover { background: rgba(224,82,82,0.2); border-color: rgba(224,82,82,0.7); }

/* ── ERROR ── */
.st-error {
  display: flex; align-items: center; gap: 10px;
  padding: 12px 16px; margin-bottom: 20px;
  background: rgba(220,38,38,0.08);
  border: 1px solid rgba(220,38,38,0.3);
  color: #fca5a5; font-size: 12px; letter-spacing: 0.04em;
}

/* ── SPINNER ── */
.st-spinner {
  width: 15px; height: 15px;
  border: 2px solid rgba(8,8,8,0.3);
  border-top-color: #080808;
  border-radius: 50%;
  animation: st-spin 0.7s linear infinite;
  display: inline-block;
}
@keyframes st-spin { to { transform:rotate(360deg); } }

/* ── TOAST ── */
.st-toast {
  position: fixed; bottom: 28px; right: 28px; z-index: 9999;
  display: flex; align-items: center; gap: 10px;
  padding: 14px 22px;
  background: var(--dark2); border: 1px solid var(--border);
  box-shadow: 0 20px 60px rgba(0,0,0,0.6);
  font-family: 'DM Sans', sans-serif;
  font-size: 13px; color: var(--text); letter-spacing: 0.04em;
  max-width: 360px;
  animation: st-toast-in 0.3s cubic-bezier(0.22,1,0.36,1) both;
}
.st-toast--success { border-left: 3px solid var(--gold); }
.st-toast--error   { border-left: 3px solid var(--red); }
.st-toast-icon { font-size: 15px; }
.st-toast--success .st-toast-icon { color: var(--gold); }
.st-toast--error   .st-toast-icon { color: var(--red); }
@keyframes st-toast-in {
  from { opacity:0; transform:translateX(20px); }
  to   { opacity:1; transform:translateX(0); }
}

/* ── CONFIRM MODAL ── */
.st-modal-overlay {
  position: fixed; inset: 0; z-index: 9998;
  background: rgba(0,0,0,0.75);
  display: flex; align-items: center; justify-content: center;
  animation: st-fade 0.2s ease;
}
@keyframes st-fade { from{opacity:0} to{opacity:1} }
.st-modal {
  background: var(--dark2);
  border: 1px solid var(--border);
  padding: 40px;
  max-width: 420px; width: 90%;
  text-align: center;
  animation: st-modal-in 0.3s cubic-bezier(0.22,1,0.36,1) both;
  box-shadow: 0 40px 100px rgba(0,0,0,0.8);
}
@keyframes st-modal-in {
  from { opacity:0; transform:scale(0.92); }
  to   { opacity:1; transform:scale(1); }
}
.st-modal-icon { font-size: 32px; color: var(--red); margin-bottom: 16px; }
.st-modal-msg {
  font-size: 14px; color: var(--text); line-height: 1.7;
  margin-bottom: 28px; letter-spacing: 0.02em;
}
.st-modal-actions { display: flex; gap: 12px; justify-content: center; }
.st-modal-cancel {
  padding: 11px 28px;
  background: none; border: 1px solid var(--border);
  color: var(--muted); cursor: pointer;
  font-family: 'DM Sans', sans-serif;
  font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase;
  transition: all 0.2s;
}
.st-modal-cancel:hover { border-color: var(--gold); color: var(--gold); }
.st-modal-confirm {
  padding: 11px 28px;
  background: var(--red); border: 1px solid var(--red);
  color: #fff; cursor: pointer;
  font-family: 'DM Sans', sans-serif;
  font-size: 11px; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase;
  transition: all 0.2s;
}
.st-modal-confirm:hover { background: #c0392b; border-color: #c0392b; }

/* ── RESPONSIVE ── */
@media (max-width: 960px) {
  .st-body { padding: 28px 24px 60px; }
  .st-hero { padding: 28px 24px; }
  .st-two-col { grid-template-columns: 1fr; }
  .st-form-grid { grid-template-columns: 1fr; }
  .st-summary-grid { grid-template-columns: 1fr; }
}
@media (max-width: 640px) {
  .st-tabs { }
  .st-tab { min-width: 80px; font-size: 9px; padding: 12px 10px; }
  .st-theme-grid { flex-direction: column; }
  .st-danger-card { flex-direction: column; align-items: flex-start; }
  .st-info-row { flex-direction: column; }
  .st-hero-content { flex-direction: column; text-align: center; }
  .st-hero-tag { justify-content: center; }
  .st-hero-meta { justify-content: center; }
}
`;