import { useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import axios from "axios";

export default function Login() {
  const navigate  = useNavigate();
  const location  = useLocation();

  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [show,     setShow]     = useState(false);
  const [error,    setError]    = useState("");
  const [loading,  setLoading]  = useState(false);
  const [focused,  setFocused]  = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(email)) { setError("Please enter a valid email address"); return; }
    if (password.length < 6)       { setError("Password must be at least 6 characters"); return; }

    setLoading(true);
    try {
      const res = await axios.post("http://localhost:5000/login", { email, password });

      if (res.data.success) {
        const user = res.data.user;

        // Save user to localStorage so Header shows user menu
        localStorage.setItem("user", JSON.stringify(user));

        // Handle pending cart item
        try {
          const pendingItem = JSON.parse(localStorage.getItem("pendingCartItem"));
          if (pendingItem) {
            const cart = JSON.parse(localStorage.getItem("cart")) || [];
            cart.push(pendingItem);
            localStorage.setItem("cart", JSON.stringify(cart));
            localStorage.removeItem("pendingCartItem");
          }
        } catch (_) {}

        // Role-based redirect
        const role = (user.role || "").toLowerCase().trim();

        if (role === "admin") {
          window.location.href = "/admin";
        } else if (role === "agent") {
          window.location.href = "/agent";
        } else if (role === "seller") {
          window.location.href = "/seller";
        } else {
          // buyer or any other role → home page
          window.location.href = "/";
        }

      } else {
        setError(res.data.message || "Invalid email or password");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Server error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <style>{CSS}</style>

      <section className="lx-page">

        {/* ── Left panel ── */}
        <div className="lx-left">
          <div className="lx-left-bg" />
          <div className="lx-left-overlay" />
          <div className="lx-frame lx-frame-tl" />
          <div className="lx-frame lx-frame-br" />

          <div className="lx-left-content">
            <div className="lx-left-body">
              <div className="lx-tag">Premium Real Estate</div>
              <h1 className="lx-left-h1">
                Find Your<br /><em>Dream</em><br />Property
              </h1>
              <p className="lx-left-desc">
                Access exclusive listings, curated collections, and personalised
                property alerts — all in one luxury platform.
              </p>
              <div className="lx-stats-row">
                {[["2,400+","Listings"],["₹18K Cr","Transacted"],["98%","Satisfaction"]].map(([v,l]) => (
                  <div key={l} className="lx-stat">
                    <div className="lx-stat-val">{v}</div>
                    <div className="lx-stat-lbl">{l}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ── Right panel ── */}
        <div className="lx-right">
          <div className="lx-noise" />
          <div className="lx-corner-tr" />
          <div className="lx-corner-bl" />

          <div className="lx-card">
            <div className="lx-card-bar" />

            <div className="lx-card-head">
              <div className="lx-tag" style={{ marginBottom: "10px" }}>Secure Access</div>
              <h2 className="lx-card-h2">Welcome Back</h2>
              <p className="lx-card-sub">Sign in to explore your saved properties</p>
            </div>

            {error && (
              <div className="lx-error">
                <span className="lx-error-icon">⚠</span>
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="lx-form" noValidate>

              {/* Email */}
              <div className={`lx-field ${focused === "email" ? "active" : ""}`}>
                <label className="lx-label">Email Address</label>
                <div className="lx-input-wrap">
                  <span className="lx-input-icon">✉</span>
                  <input
                    type="email"
                    className="lx-input"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onFocus={() => setFocused("email")}
                    onBlur={() => setFocused("")}
                    required
                    autoComplete="email"
                  />
                </div>
                <div className="lx-field-line" />
              </div>

              {/* Password */}
              <div className={`lx-field ${focused === "password" ? "active" : ""}`}>
                <label className="lx-label">Password</label>
                <div className="lx-input-wrap">
                  <span className="lx-input-icon">⬡</span>
                  <input
                    type={show ? "text" : "password"}
                    className="lx-input"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onFocus={() => setFocused("password")}
                    onBlur={() => setFocused("")}
                    required
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    className="lx-eye"
                    onClick={() => setShow(!show)}
                    tabIndex={-1}
                    aria-label="Toggle password visibility"
                  >
                    {show ? "🙈" : "👁"}
                  </button>
                </div>
                <div className="lx-field-line" />
              </div>

              {/* Options */}
              <div className="lx-options">
                <label className="lx-remember">
                  <input type="checkbox" className="lx-checkbox" />
                  <span className="lx-checkbox-custom" />
                  <span className="lx-remember-text">Remember me</span>
                </label>
                <Link to="/forgot-password" className="lx-forgot">Forgot password?</Link>
              </div>

              {/* Submit */}
              <button
                type="submit"
                className={`lx-submit ${loading ? "loading" : ""}`}
                disabled={loading}
              >
                {loading ? (
                  <span className="lx-spinner" />
                ) : (
                  <>
                    <span>Sign In</span>
                    <span className="lx-submit-arrow">→</span>
                  </>
                )}
              </button>

            </form>

            <div className="lx-divider">
              <span className="lx-divider-line" />
              <span className="lx-divider-text">or continue with</span>
              <span className="lx-divider-line" />
            </div>

            <p className="lx-footer-text">
              Don't have an account?{" "}
              <Link to="/signup" className="lx-link">Create Account</Link>
            </p>

          </div>
        </div>
      </section>
    </>
  );
}

/* ══════════════════════════════════════════════
   INLINE CSS
══════════════════════════════════════════════ */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;1,300;1,400&family=DM+Sans:wght@300;400;500;600&display=swap');

.lx-page {
  min-height: 100vh;
  display: grid;
  grid-template-columns: 1fr 1fr;
  background: #080808;
  font-family: 'DM Sans', sans-serif;
  overflow: hidden;
}

/* ── LEFT ── */
.lx-left {
  position: relative; overflow: hidden;
  display: flex; flex-direction: column;
  justify-content: space-between;
  padding: 44px 52px 52px;
}
.lx-left-bg {
  position: absolute; inset: 0;
  background-image: url('https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=900&auto=format&fit=crop&q=80');
  background-size: cover; background-position: center;
  filter: brightness(0.35); z-index: 0;
}
.lx-left-overlay {
  position: absolute; inset: 0;
  background: linear-gradient(135deg, rgba(8,8,8,0.75) 0%, rgba(8,8,8,0.40) 50%, rgba(201,168,76,0.06) 100%);
  z-index: 1;
}
.lx-frame { position: absolute; z-index: 2; pointer-events: none; }
.lx-frame-tl { top:32px; left:32px; width:64px; height:64px; border-top:1px solid rgba(201,168,76,0.55); border-left:1px solid rgba(201,168,76,0.55); }
.lx-frame-br { bottom:32px; right:32px; width:64px; height:64px; border-bottom:1px solid rgba(201,168,76,0.55); border-right:1px solid rgba(201,168,76,0.55); }
.lx-left-content { position:relative; z-index:3; display:flex; flex-direction:column; justify-content:space-between; height:100%; }
.lx-left-body { margin-top: auto; padding-top: 60px; }

.lx-tag {
  display: inline-flex; align-items: center; gap: 10px;
  font-size: 9px; font-weight: 500; letter-spacing: 0.30em;
  text-transform: uppercase; color: #C9A84C; margin-bottom: 18px;
}
.lx-tag::before { content:''; width:28px; height:1px; background:#C9A84C; display:inline-block; flex-shrink:0; }

.lx-left-h1 {
  font-family: 'Cormorant Garamond', serif;
  font-size: clamp(42px, 5vw, 64px); font-weight: 400;
  line-height: 1.05; letter-spacing: 0.02em; color: #F5F0E8; margin-bottom: 22px;
}
.lx-left-h1 em { font-style: italic; color: #C9A84C; }

.lx-left-desc { font-size:13px; color:rgba(160,152,128,0.85); line-height:1.85; max-width:340px; margin-bottom:40px; }

.lx-stats-row { display:flex; gap:0; border:1px solid rgba(201,168,76,0.22); overflow:hidden; }
.lx-stat { flex:1; padding:18px 16px; border-right:1px solid rgba(201,168,76,0.22); transition:background 0.3s ease; }
.lx-stat:last-child { border-right:none; }
.lx-stat:hover { background:rgba(201,168,76,0.07); }
.lx-stat-val { font-family:'Cormorant Garamond',serif; font-size:22px; font-weight:400; color:#C9A84C; line-height:1; margin-bottom:4px; }
.lx-stat-lbl { font-size:8px; letter-spacing:0.22em; text-transform:uppercase; color:#706858; }

/* ── RIGHT ── */
.lx-right {
  position: relative; background: #0D0D0D;
  display: flex; align-items: center; justify-content: center;
  padding: 48px 40px; overflow: hidden;
}
.lx-noise {
  position:absolute; inset:0; pointer-events:none; z-index:0; opacity:0.03;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
  background-size: 160px;
}
.lx-corner-tr { position:absolute; top:32px; right:32px; width:80px; height:80px; border-top:1px solid rgba(201,168,76,0.18); border-right:1px solid rgba(201,168,76,0.18); pointer-events:none; }
.lx-corner-bl { position:absolute; bottom:32px; left:32px; width:80px; height:80px; border-bottom:1px solid rgba(201,168,76,0.18); border-left:1px solid rgba(201,168,76,0.18); pointer-events:none; }

/* ── CARD ── */
.lx-card {
  position:relative; z-index:1; width:100%; max-width:420px;
  background:#111111; border:1px solid rgba(201,168,76,0.22);
  padding:0 0 36px;
  box-shadow: 0 32px 80px rgba(0,0,0,0.7), 0 0 0 1px rgba(201,168,76,0.06);
  animation: cardIn 0.6s cubic-bezier(0.22,1,0.36,1) both;
}
@keyframes cardIn {
  from { opacity:0; transform:translateY(28px) scale(0.97); }
  to   { opacity:1; transform:translateY(0) scale(1); }
}

.lx-card-bar {
  width:100%; height:3px;
  background: linear-gradient(90deg,#C9A84C,#E8CB7D,#C9A84C);
  background-size:200% 100%;
  animation: shimmerBar 3s ease infinite;
}
@keyframes shimmerBar { 0%{background-position:0% 50%} 50%{background-position:100% 50%} 100%{background-position:0% 50%} }

.lx-card-head { padding:32px 36px 0; margin-bottom:24px; }
.lx-card-h2 { font-family:'Cormorant Garamond',serif; font-size:32px; font-weight:400; color:#F5F0E8; letter-spacing:0.02em; margin-bottom:6px; }
.lx-card-sub { font-size:13px; color:#706858; letter-spacing:0.04em; }

/* ── ERROR ── */
.lx-error {
  display:flex; align-items:center; gap:10px;
  margin:0 36px 20px; padding:12px 16px;
  background:rgba(220,38,38,0.08); border:1px solid rgba(220,38,38,0.3);
  color:#fca5a5; font-size:12px; letter-spacing:0.04em;
  animation: errIn 0.3s ease;
}
@keyframes errIn { from{opacity:0;transform:translateY(-6px)} to{opacity:1;transform:translateY(0)} }
.lx-error-icon { font-size:14px; flex-shrink:0; }

/* ── FORM ── */
.lx-form { padding:0 36px; display:flex; flex-direction:column; gap:22px; }

.lx-field { position:relative; }
.lx-label { display:block; font-size:9px; font-weight:600; letter-spacing:0.24em; text-transform:uppercase; color:#706858; margin-bottom:10px; transition:color 0.25s ease; }
.lx-field.active .lx-label { color:#C9A84C; }

.lx-input-wrap { display:flex; align-items:center; background:#0D0D0D; border:1px solid rgba(201,168,76,0.22); transition:border-color 0.3s ease, box-shadow 0.3s ease; }
.lx-field.active .lx-input-wrap { border-color:#C9A84C; box-shadow:0 0 0 3px rgba(201,168,76,0.08); }

.lx-input-icon { padding:0 12px 0 16px; color:#706858; font-size:14px; flex-shrink:0; transition:color 0.3s ease; }
.lx-field.active .lx-input-icon { color:#C9A84C; }

.lx-input { flex:1; background:transparent; border:none; outline:none; padding:13px 12px 13px 0; color:#F5F0E8; font-family:'DM Sans',sans-serif; font-size:14px; letter-spacing:0.02em; }
.lx-input::placeholder { color:rgba(112,104,88,0.6); }

.lx-eye { background:transparent; border:none; padding:0 14px; color:#706858; font-size:15px; cursor:pointer; transition:color 0.25s ease; flex-shrink:0; }
.lx-eye:hover { color:#C9A84C; }

.lx-field-line { height:1px; background:#C9A84C; transform:scaleX(0); transform-origin:left; transition:transform 0.4s ease; }
.lx-field.active .lx-field-line { transform:scaleX(1); }

/* Options */
.lx-options { display:flex; align-items:center; justify-content:space-between; }
.lx-remember { display:flex; align-items:center; gap:8px; cursor:pointer; }
.lx-checkbox { display:none; }
.lx-checkbox-custom { width:14px; height:14px; border:1px solid rgba(201,168,76,0.35); background:transparent; display:inline-block; position:relative; transition:border-color 0.25s,background 0.25s; }
.lx-checkbox:checked + .lx-checkbox-custom { background:#C9A84C; border-color:#C9A84C; }
.lx-checkbox:checked + .lx-checkbox-custom::after { content:'✓'; position:absolute; top:50%; left:50%; transform:translate(-50%,-50%); color:#080808; font-size:9px; font-weight:700; }
.lx-remember-text { font-size:11px; color:#706858; letter-spacing:0.06em; }
.lx-forgot { font-size:11px; color:#C9A84C; text-decoration:none; letter-spacing:0.08em; transition:color 0.25s ease; }
.lx-forgot:hover { color:#E8CB7D; }

/* Submit */
.lx-submit {
  width:100%; padding:15px; background:#C9A84C; color:#080808; border:none;
  font-family:'DM Sans',sans-serif; font-size:11px; font-weight:600;
  letter-spacing:0.22em; text-transform:uppercase; cursor:pointer;
  display:flex; align-items:center; justify-content:center; gap:10px;
  position:relative; overflow:hidden;
  transition:background 0.3s ease, transform 0.2s ease, box-shadow 0.3s ease;
  margin-top:4px;
}
.lx-submit::before {
  content:''; position:absolute; inset:0;
  background:linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.14) 50%, transparent 60%);
  transform:translateX(-100%); transition:transform 0.55s ease;
}
.lx-submit:hover::before { transform:translateX(100%); }
.lx-submit:hover { background:#E8CB7D; transform:translateY(-2px); box-shadow:0 10px 28px rgba(201,168,76,0.35); }
.lx-submit:active { transform:translateY(0); }
.lx-submit:disabled { opacity:0.7; cursor:not-allowed; transform:none; }
.lx-submit-arrow { font-size:16px; transition:transform 0.25s ease; }
.lx-submit:hover .lx-submit-arrow { transform:translateX(4px); }

.lx-spinner { width:18px; height:18px; border:2px solid rgba(8,8,8,0.3); border-top-color:#080808; border-radius:50%; animation:spin 0.7s linear infinite; display:inline-block; }
@keyframes spin { to { transform:rotate(360deg); } }

/* Divider */
.lx-divider { display:flex; align-items:center; gap:14px; padding:28px 36px 0; }
.lx-divider-line { flex:1; height:1px; background:rgba(201,168,76,0.18); }
.lx-divider-text { font-size:9px; letter-spacing:0.20em; text-transform:uppercase; color:#706858; white-space:nowrap; }

/* Footer */
.lx-footer-text { text-align:center; margin-top:26px; font-size:12px; color:#706858; letter-spacing:0.04em; }
.lx-link { color:#C9A84C; font-weight:500; text-decoration:none; margin-left:4px; transition:color 0.25s ease; }
.lx-link:hover { color:#E8CB7D; }

/* Responsive */
@media (max-width: 860px) {
  .lx-page { grid-template-columns:1fr; }
  .lx-left { display:none; }
  .lx-right { min-height:100vh; padding:32px 20px; }
  .lx-card { max-width:100%; }
}
@media (max-width: 440px) {
  .lx-card-head, .lx-form, .lx-divider { padding-left:22px; padding-right:22px; }
  .lx-error { margin-left:22px; margin-right:22px; }
}
`;