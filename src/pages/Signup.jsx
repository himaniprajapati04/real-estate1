import { useState, useRef, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";

/* ══════════════════════════════════════════════════════
   Signup.jsx — Persist Luxury · 3-Step OTP Verification
   Step 1 → Fill details
   Step 2 → Enter OTP sent to email
   Step 3 → Success celebration
══════════════════════════════════════════════════════ */
export default function Signup() {
  const navigate = useNavigate();

  /* ── Form state ── */
  const [name,     setName]     = useState("");
  const [email,    setEmail]    = useState("");
  const [phone,    setPhone]    = useState("");
  const [role,     setRole]     = useState("");
  const [password, setPassword] = useState("");
  const [confirm,  setConfirm]  = useState("");
  const [show,     setShow]     = useState(false);
  const [showCfm,  setShowCfm]  = useState(false);

  /* ── OTP state ── */
  const [otp,       setOtp]       = useState(["", "", "", "", "", ""]);
  const otpRefs                   = useRef([]);

  /* ── UI state ── */
  const [step,     setStep]     = useState(1);   // 1 = form, 2 = OTP, 3 = success
  const [error,    setError]    = useState("");
  const [loading,  setLoading]  = useState(false);
  const [focused,  setFocused]  = useState("");
  const [resendCD, setResendCD] = useState(0);   // countdown for resend
  const [pwStrength, setPwStrength] = useState(0); // 0-4

  /* ── Password strength ── */
  useEffect(() => {
    if (!password) { setPwStrength(0); return; }
    let score = 0;
    if (password.length >= 6)  score++;
    if (password.length >= 10) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    setPwStrength(Math.min(score, 4));
  }, [password]);

  /* ── Resend countdown ── */
  useEffect(() => {
    if (resendCD <= 0) return;
    const t = setTimeout(() => setResendCD(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [resendCD]);

  /* ══════════════════════════════
     STEP 1 → Validate & send OTP
  ══════════════════════════════ */
  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError("");

    if (name.trim().length < 3)         { setError("Name must be at least 3 characters"); return; }
    const emailPat = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPat.test(email))           { setError("Please enter a valid email address"); return; }
    const phonePat = /^[0-9]{10}$/;
    if (!phonePat.test(phone))           { setError("Phone number must be exactly 10 digits"); return; }
    if (!role)                           { setError("Please select your role"); return; }
    if (password.length < 6)            { setError("Password must be at least 6 characters"); return; }
    if (password !== confirm)           { setError("Passwords do not match"); return; }

    setLoading(true);
    try {
      const res = await axios.post("http://localhost:5000/send-otp", { email, name });
      if (res.data.success) {
        setStep(2);
        setResendCD(30);
      } else {
        setError(res.data.message || "Could not send OTP. Try again.");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Server error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  /* ══════════════════════════════
     STEP 2 → Verify OTP & signup
  ══════════════════════════════ */
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError("");
    const otpCode = otp.join("");
    if (otpCode.length < 6) { setError("Please enter the complete 6-digit OTP"); return; }

    setLoading(true);
    try {
      const res = await axios.post("http://localhost:5000/signup", {
        name, email, phone, role, password, otp: otpCode,
      });
      if (res.data.success || res.data.message) {
        setStep(3);
      } else {
        setError(res.data.message || "Invalid OTP. Please try again.");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Signup failed. Email may already exist.");
    } finally {
      setLoading(false);
    }
  };

  /* ── Resend OTP ── */
  const handleResend = async () => {
    if (resendCD > 0) return;
    setError("");
    setOtp(["","","","","",""]);
    try {
      await axios.post("http://localhost:5000/send-otp", { email, name });
      setResendCD(30);
    } catch {
      setError("Could not resend OTP.");
    }
  };

  /* ── OTP input handler ── */
  const handleOtpChange = (i, val) => {
    const v = val.replace(/\D/g, "").slice(-1);
    const next = [...otp];
    next[i] = v;
    setOtp(next);
    if (v && i < 5) otpRefs.current[i + 1]?.focus();
  };

  const handleOtpKey = (i, e) => {
    if (e.key === "Backspace" && !otp[i] && i > 0) otpRefs.current[i - 1]?.focus();
  };

  const handleOtpPaste = (e) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (pasted.length === 6) {
      setOtp(pasted.split(""));
      otpRefs.current[5]?.focus();
    }
  };

  /* ══════════════════════════════════════════════════════
     RENDER
  ══════════════════════════════════════════════════════ */
  return (
    <>
      <style>{CSS}</style>

      <section className="sg-page">

        {/* ── LEFT PANEL ── */}
        <div className="sg-left">
          <div className="sg-left-bg" />
          <div className="sg-left-overlay" />
          <div className="sg-frame sg-frame-tl" />
          <div className="sg-frame sg-frame-br" />

          <div className="sg-left-content">
            {/* Logo */}
            
            {/* Step indicator on left */}
            <div className="sg-left-steps">
              {[
                ["01", "Your Details",    "Name, email & contact info"],
                ["02", "Verify Email",    "Enter the OTP we send you"],
                ["03", "Start Exploring", "Access premium properties"],
              ].map(([num, title, desc], i) => (
                <div key={num} className={`sg-left-step ${step > i ? "done" : step === i + 1 ? "current" : ""}`}>
                  <div className="sg-left-step-num">{step > i + 1 ? "✓" : num}</div>
                  <div>
                    <div className="sg-left-step-title">{title}</div>
                    <div className="sg-left-step-desc">{desc}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Bottom quote */}
            <div className="sg-left-quote">
              <div className="sg-quote-mark">"</div>
              <p>The best investment on earth is earth.</p>
              <span>— Louis Glickman</span>
            </div>
          </div>
        </div>

        {/* ── RIGHT PANEL ── */}
        <div className="sg-right">
          <div className="sg-noise" />
          <div className="sg-corner-tr" />
          <div className="sg-corner-bl" />

          <div className="sg-card" key={step}>

            {/* Gold shimmer bar */}
            <div className="sg-bar" />

            {/* ════════ STEP 1 — DETAILS FORM ════════ */}
            {step === 1 && (
              <>
                <div className="sg-card-head">
                  <div className="sg-tag">New Account</div>
                  <h2 className="sg-card-h2">Create Account</h2>
                  <p className="sg-card-sub">Join thousands of property seekers</p>
                </div>

                {error && <div className="sg-error"><span>⚠</span> {error}</div>}

                <form onSubmit={handleSendOtp} className="sg-form" noValidate>

                  {/* Two column row: Name + Phone */}
                  <div className="sg-row">
                    <Field label="Full Name" icon="◈" focused={focused === "name"}>
                      <input
                        className="sg-input" type="text" placeholder="John Doe"
                        value={name} onChange={e => setName(e.target.value)}
                        onFocus={() => setFocused("name")} onBlur={() => setFocused("")}
                        required autoComplete="name"
                      />
                    </Field>
                    <Field label="Phone Number" icon="◉" focused={focused === "phone"}>
                      <input
                        className="sg-input" type="tel" placeholder="10-digit number"
                        value={phone} onChange={e => setPhone(e.target.value)}
                        onFocus={() => setFocused("phone")} onBlur={() => setFocused("")}
                        required maxLength={10}
                      />
                    </Field>
                  </div>

                  {/* Email */}
                  <Field label="Email Address" icon="✉" focused={focused === "email"}>
                    <input
                      className="sg-input" type="email" placeholder="you@example.com"
                      value={email} onChange={e => setEmail(e.target.value)}
                      onFocus={() => setFocused("email")} onBlur={() => setFocused("")}
                      required autoComplete="email"
                    />
                  </Field>

                  {/* Role selector */}
                  <div className="sg-field">
                    <label className="sg-label">I am a</label>
                    <div className="sg-roles">
                      {["Buyer","Seller","Agent","Renter"].map(r => (
                        <button
                          key={r} type="button"
                          className={`sg-role-btn ${role === r.toLowerCase() ? "active" : ""}`}
                          onClick={() => setRole(r.toLowerCase())}
                        >
                          <span className="sg-role-icon">
                            {r === "Buyer"  ? "🏠" : r === "Seller" ? "🏷" : r === "Agent" ? "🤝" : "🔑"}
                          </span>
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Password */}
                  <Field label="Password" icon="⬡" focused={focused === "password"} extra={
                    <button type="button" className="sg-eye" onClick={() => setShow(!show)}>{show ? "🙈" : "👁"}</button>
                  }>
                    <input
                      className="sg-input" type={show ? "text" : "password"} placeholder="Min. 6 characters"
                      value={password} onChange={e => setPassword(e.target.value)}
                      onFocus={() => setFocused("password")} onBlur={() => setFocused("")}
                      required autoComplete="new-password"
                    />
                  </Field>

                  {/* Password strength bar */}
                  {password && (
                    <div className="sg-strength-wrap">
                      <div className="sg-strength-bar">
                        {[1,2,3,4].map(n => (
                          <div key={n} className={`sg-strength-seg ${pwStrength >= n ? `str-${pwStrength}` : ""}`} />
                        ))}
                      </div>
                      <span className="sg-strength-label">
                        {["","Weak","Fair","Good","Strong"][pwStrength]}
                      </span>
                    </div>
                  )}

                  {/* Confirm password */}
                  <Field label="Confirm Password" icon="⬡" focused={focused === "confirm"} extra={
                    <button type="button" className="sg-eye" onClick={() => setShowCfm(!showCfm)}>{showCfm ? "🙈" : "👁"}</button>
                  }>
                    <input
                      className="sg-input" type={showCfm ? "text" : "password"} placeholder="Repeat password"
                      value={confirm} onChange={e => setConfirm(e.target.value)}
                      onFocus={() => setFocused("confirm")} onBlur={() => setFocused("")}
                      required autoComplete="new-password"
                    />
                  </Field>

                  <SubmitBtn loading={loading} label="Send Verification Code" icon="→" />

                </form>

                <p className="sg-footer-text">
                  Already have an account? <Link to="/login" className="sg-link">Sign In</Link>
                </p>
              </>
            )}

            {/* ════════ STEP 2 — OTP VERIFICATION ════════ */}
            {step === 2 && (
              <>
                <div className="sg-card-head">
                  <div className="sg-tag">Email Verification</div>
                  <h2 className="sg-card-h2">Check Your Inbox</h2>
                  <p className="sg-card-sub">
                    We sent a 6-digit code to<br />
                    <strong style={{ color: "#C9A84C" }}>{email}</strong>
                  </p>
                </div>

                {/* Email illustration */}
                <div className="sg-otp-illustration">
                  <div className="sg-envelope">
                    <div className="sg-envelope-body">
                      <div className="sg-envelope-flap" />
                      <div className="sg-envelope-lines">
                        <span /><span /><span />
                      </div>
                    </div>
                    <div className="sg-envelope-ping" />
                  </div>
                </div>

                {error && <div className="sg-error"><span>⚠</span> {error}</div>}

                <form onSubmit={handleVerifyOtp} className="sg-form" noValidate>

                  <div className="sg-otp-label">Enter verification code</div>

                  {/* OTP boxes */}
                  <div className="sg-otp-row" onPaste={handleOtpPaste}>
                    {otp.map((digit, i) => (
                      <input
                        key={i}
                        ref={el => otpRefs.current[i] = el}
                        className={`sg-otp-box ${digit ? "filled" : ""}`}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={e => handleOtpChange(i, e.target.value)}
                        onKeyDown={e => handleOtpKey(i, e)}
                        autoFocus={i === 0}
                      />
                    ))}
                  </div>

                  {/* OTP progress dots */}
                  <div className="sg-otp-progress">
                    {otp.map((d, i) => (
                      <div key={i} className={`sg-otp-dot ${d ? "filled" : ""}`} />
                    ))}
                  </div>

                  <SubmitBtn loading={loading} label="Verify & Create Account" icon="✓" />

                  {/* Resend */}
                  <div className="sg-resend-row">
                    <span className="sg-resend-text">Didn't receive the code?</span>
                    <button
                      type="button"
                      className={`sg-resend-btn ${resendCD > 0 ? "disabled" : ""}`}
                      onClick={handleResend}
                      disabled={resendCD > 0}
                    >
                      {resendCD > 0 ? `Resend in ${resendCD}s` : "Resend OTP"}
                    </button>
                  </div>

                </form>

                {/* Back */}
                <button type="button" className="sg-back-btn" onClick={() => { setStep(1); setError(""); }}>
                  ← Edit Details
                </button>
              </>
            )}

            {/* ════════ STEP 3 — SUCCESS ════════ */}
            {step === 3 && (
              <div className="sg-success">
                {/* Animated checkmark */}
                <div className="sg-check-ring">
                  <svg viewBox="0 0 52 52" className="sg-check-svg">
                    <circle className="sg-check-circle" cx="26" cy="26" r="25" fill="none" />
                    <path  className="sg-check-tick"   fill="none" d="M14 27 l8 8 l16-16" />
                  </svg>
                </div>

                <div className="sg-tag" style={{ justifyContent: "center", marginTop: "24px" }}>
                  Account Created
                </div>
                <h2 className="sg-card-h2" style={{ textAlign: "center", marginBottom: "10px" }}>
                  Welcome, {name.split(" ")[0]}!
                </h2>
                <p className="sg-card-sub" style={{ textAlign: "center", marginBottom: "32px" }}>
                  Your account has been verified and is ready to use.
                  Start exploring premium properties.
                </p>

                {/* Confetti dots decoration */}
                <div className="sg-confetti" aria-hidden="true">
                  {[...Array(12)].map((_, i) => (
                    <div key={i} className={`sg-confetti-dot c${i % 4}`}
                      style={{ left: `${(i * 8.3)}%`, animationDelay: `${i * 0.08}s` }} />
                  ))}
                </div>

                <button
                  className="sg-submit"
                  onClick={() => navigate("/login")}
                  style={{ margin: "0 36px" }}
                >
                  <span>Go to Login</span>
                  <span className="sg-submit-arrow">→</span>
                </button>

                <p className="sg-footer-text" style={{ marginTop: "20px" }}>
                  <Link to="/" className="sg-link">← Back to Home</Link>
                </p>
              </div>
            )}

          </div>
        </div>
      </section>
    </>
  );
}

/* ════════════════════════════════════════════
   SUB-COMPONENTS
════════════════════════════════════════════ */
function Field({ label, icon, focused, children, extra }) {
  return (
    <div className={`sg-field ${focused ? "active" : ""}`}>
      <label className="sg-label">{label}</label>
      <div className="sg-input-wrap">
        <span className="sg-input-icon">{icon}</span>
        {children}
        {extra}
      </div>
      <div className="sg-field-line" />
    </div>
  );
}

function SubmitBtn({ loading, label, icon }) {
  return (
    <button type="submit" className={`sg-submit ${loading ? "loading" : ""}`} disabled={loading}>
      {loading ? <span className="sg-spinner" /> : (
        <><span>{label}</span><span className="sg-submit-arrow">{icon}</span></>
      )}
    </button>
  );
}

/* ════════════════════════════════════════════
   INLINE CSS
════════════════════════════════════════════ */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;1,300;1,400&family=DM+Sans:wght@300;400;500;600&display=swap');

/* ── Page ── */
.sg-page {
  min-height: 100vh;
  display: grid;
  grid-template-columns: 1fr 1.1fr;
  background: #080808;
  font-family: 'DM Sans', sans-serif;
  overflow: hidden;
}

/* ── LEFT ── */
.sg-left {
  position: relative;
  display: flex;
  flex-direction: column;
  padding: 44px 52px 52px;
  overflow: hidden;
}
.sg-left-bg {
  position: absolute; inset: 0;
  background-image: url('https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=900&auto=format&fit=crop&q=80');
  background-size: cover; background-position: center;
  filter: brightness(0.28); z-index: 0;
}
.sg-left-overlay {
  position: absolute; inset: 0;
  background: linear-gradient(140deg, rgba(8,8,8,0.82) 0%, rgba(8,8,8,0.45) 60%, rgba(201,168,76,0.05) 100%);
  z-index: 1;
}
.sg-frame { position: absolute; z-index: 2; pointer-events: none; }
.sg-frame-tl { top:28px; left:28px; width:60px; height:60px; border-top:1px solid rgba(201,168,76,0.5); border-left:1px solid rgba(201,168,76,0.5); }
.sg-frame-br { bottom:28px; right:28px; width:60px; height:60px; border-bottom:1px solid rgba(201,168,76,0.5); border-right:1px solid rgba(201,168,76,0.5); }

.sg-left-content {
  position: relative; z-index: 3;
  display: flex; flex-direction: column;
  height: 100%; gap: 0;
}

/* Logo */
.sg-logo { display:flex; align-items:center; gap:14px; }
.sg-logo-gem { width:32px;height:32px;border:1px solid #C9A84C;display:grid;place-items:center;position:relative; }
.sg-logo-gem-inner { position:absolute;inset:5px;border:1px solid rgba(201,168,76,0.3); }
.sg-logo-dot { width:8px;height:8px;background:#C9A84C;transform:rotate(45deg);position:relative;z-index:1; }
.sg-logo-text { font-family:'Cormorant Garamond',serif;font-size:19px;font-weight:500;color:#F5F0E8;letter-spacing:0.16em;text-transform:uppercase; }
.sg-logo-text em { font-style:italic;color:#C9A84C; }

/* Steps on left */
.sg-left-steps {
  display: flex;
  flex-direction: column;
  gap: 0;
  margin-top: auto;
  padding-top: 48px;
}
.sg-left-step {
  display: flex;
  align-items: flex-start;
  gap: 18px;
  padding: 20px 0;
  border-bottom: 1px solid rgba(201,168,76,0.1);
  opacity: 0.35;
  transition: opacity 0.4s ease;
}
.sg-left-step:last-child { border-bottom: none; }
.sg-left-step.current { opacity: 1; }
.sg-left-step.done    { opacity: 0.65; }

.sg-left-step-num {
  width: 36px; height: 36px;
  border: 1px solid rgba(201,168,76,0.4);
  display: flex; align-items: center; justify-content: center;
  font-family: 'Cormorant Garamond', serif;
  font-size: 14px; color: #C9A84C;
  flex-shrink: 0;
  transition: background 0.3s ease;
}
.sg-left-step.current .sg-left-step-num {
  background: #C9A84C; color: #080808;
  border-color: #C9A84C;
  box-shadow: 0 0 20px rgba(201,168,76,0.3);
}
.sg-left-step.done .sg-left-step-num { background: rgba(201,168,76,0.15); }

.sg-left-step-title { font-size:14px;font-weight:500;color:#F5F0E8;margin-bottom:3px; }
.sg-left-step-desc  { font-size:11px;color:#706858;letter-spacing:0.04em; }

/* Bottom quote */
.sg-left-quote {
  margin-top: 44px;
  border-left: 2px solid #C9A84C;
  padding-left: 20px;
}
.sg-quote-mark {
  font-family: 'Cormorant Garamond', serif;
  font-size: 52px; color: #C9A84C; line-height: 0.8;
  margin-bottom: 8px;
}
.sg-left-quote p  { font-family:'Cormorant Garamond',serif;font-size:16px;font-style:italic;color:#A09880;line-height:1.6; }
.sg-left-quote span { font-size:10px;color:#706858;letter-spacing:0.16em;text-transform:uppercase;margin-top:6px;display:block; }

/* ── RIGHT ── */
.sg-right {
  position: relative;
  background: #0D0D0D;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 36px;
  overflow: hidden;
}
.sg-noise { position:absolute;inset:0;pointer-events:none;z-index:0;opacity:0.03; background-image:url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E"); background-size:160px; }
.sg-corner-tr { position:absolute;top:28px;right:28px;width:70px;height:70px;border-top:1px solid rgba(201,168,76,0.15);border-right:1px solid rgba(201,168,76,0.15);pointer-events:none; }
.sg-corner-bl { position:absolute;bottom:28px;left:28px;width:70px;height:70px;border-bottom:1px solid rgba(201,168,76,0.15);border-left:1px solid rgba(201,168,76,0.15);pointer-events:none; }

/* ── CARD ── */
.sg-card {
  position: relative; z-index: 1;
  width: 100%; max-width: 500px;
  background: #111111;
  border: 1px solid rgba(201,168,76,0.22);
  padding-bottom: 36px;
  box-shadow: 0 32px 80px rgba(0,0,0,0.7);
  animation: sgCardIn 0.5s cubic-bezier(0.22,1,0.36,1) both;
}
@keyframes sgCardIn {
  from { opacity:0; transform:translateY(22px) scale(0.97); }
  to   { opacity:1; transform:translateY(0) scale(1); }
}

/* Gold shimmer top bar */
.sg-bar {
  width:100%; height:3px;
  background: linear-gradient(90deg, #9E7A30, #C9A84C, #E8CB7D, #C9A84C, #9E7A30);
  background-size: 300% 100%;
  animation: barShimmer 3s ease infinite;
}
@keyframes barShimmer {
  0%  { background-position:0% 50%; }
  50% { background-position:100% 50%; }
  100%{ background-position:0% 50%; }
}

.sg-card-head { padding:28px 36px 0; margin-bottom:20px; }

.sg-tag {
  display:inline-flex; align-items:center; gap:10px;
  font-size:9px; font-weight:500; letter-spacing:0.30em; text-transform:uppercase;
  color:#C9A84C; margin-bottom:10px;
}
.sg-tag::before { content:''; width:22px; height:1px; background:#C9A84C; display:inline-block; flex-shrink:0; }

.sg-card-h2 { font-family:'Cormorant Garamond',serif; font-size:28px; font-weight:400; color:#F5F0E8; letter-spacing:0.02em; margin-bottom:5px; }
.sg-card-sub { font-size:12px; color:#706858; letter-spacing:0.04em; line-height:1.6; }

/* Error */
.sg-error {
  display:flex; align-items:center; gap:10px;
  margin:0 36px 16px; padding:11px 16px;
  background:rgba(220,38,38,0.08); border:1px solid rgba(220,38,38,0.28);
  color:#fca5a5; font-size:12px; letter-spacing:0.04em;
  animation:errIn 0.3s ease;
}
@keyframes errIn { from{opacity:0;transform:translateY(-5px)} to{opacity:1;transform:translateY(0)} }

/* Form */
.sg-form { padding:0 36px; display:flex; flex-direction:column; gap:16px; }

/* Two-column row */
.sg-row { display:grid; grid-template-columns:1fr 1fr; gap:16px; }

/* Field */
.sg-field { position:relative; }
.sg-label { display:block; font-size:9px; font-weight:600; letter-spacing:0.24em; text-transform:uppercase; color:#706858; margin-bottom:8px; transition:color 0.25s ease; }
.sg-field.active .sg-label { color:#C9A84C; }

.sg-input-wrap {
  display:flex; align-items:center;
  background:#0D0D0D; border:1px solid rgba(201,168,76,0.22);
  transition:border-color 0.3s ease, box-shadow 0.3s ease;
}
.sg-field.active .sg-input-wrap { border-color:#C9A84C; box-shadow:0 0 0 3px rgba(201,168,76,0.07); }
.sg-input-icon { padding:0 10px 0 14px; color:#706858; font-size:13px; flex-shrink:0; transition:color 0.3s; }
.sg-field.active .sg-input-icon { color:#C9A84C; }
.sg-input { flex:1; background:transparent; border:none; outline:none; padding:11px 10px 11px 0; color:#F5F0E8; font-family:'DM Sans',sans-serif; font-size:13px; }
.sg-input::placeholder { color:rgba(112,104,88,0.6); }
.sg-eye { background:transparent; border:none; padding:0 12px; color:#706858; font-size:14px; cursor:pointer; transition:color 0.25s; }
.sg-eye:hover { color:#C9A84C; }
.sg-field-line { height:1px; background:#C9A84C; transform:scaleX(0); transform-origin:left; transition:transform 0.4s ease; }
.sg-field.active .sg-field-line { transform:scaleX(1); }

/* Role buttons grid */
.sg-roles { display:grid; grid-template-columns:repeat(4,1fr); gap:8px; }
.sg-role-btn {
  display:flex; flex-direction:column; align-items:center; gap:5px;
  padding:10px 6px; background:transparent;
  border:1px solid rgba(201,168,76,0.22); color:#706858;
  font-family:'DM Sans',sans-serif; font-size:10px; letter-spacing:0.1em;
  text-transform:uppercase; cursor:pointer;
  transition:all 0.25s ease;
}
.sg-role-btn:hover { border-color:#C9A84C; color:#C9A84C; background:rgba(201,168,76,0.06); transform:translateY(-2px); }
.sg-role-btn.active { background:#C9A84C; color:#080808; border-color:#C9A84C; box-shadow:0 4px 16px rgba(201,168,76,0.3); }
.sg-role-icon { font-size:16px; }

/* Password strength */
.sg-strength-wrap { display:flex; align-items:center; gap:10px; margin-top:-6px; }
.sg-strength-bar  { display:flex; gap:4px; flex:1; }
.sg-strength-seg  { flex:1; height:3px; background:rgba(201,168,76,0.12); border-radius:2px; transition:background 0.4s ease; }
.sg-strength-seg.str-1 { background:#ef4444; }
.sg-strength-seg.str-2 { background:#f97316; }
.sg-strength-seg.str-3 { background:#eab308; }
.sg-strength-seg.str-4 { background:#22c55e; }
.sg-strength-label { font-size:9px; letter-spacing:0.16em; text-transform:uppercase; color:#706858; white-space:nowrap; min-width:40px; }

/* ── SUBMIT ── */
.sg-submit {
  width:100%; padding:14px;
  background:#C9A84C; color:#080808;
  border:none; font-family:'DM Sans',sans-serif;
  font-size:10px; font-weight:600; letter-spacing:0.22em; text-transform:uppercase;
  cursor:pointer; display:flex; align-items:center; justify-content:center; gap:10px;
  position:relative; overflow:hidden;
  transition:background 0.3s, transform 0.2s, box-shadow 0.3s;
  margin-top:4px;
}
.sg-submit::before {
  content:''; position:absolute; inset:0;
  background:linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.14) 50%, transparent 60%);
  transform:translateX(-100%); transition:transform 0.55s ease;
}
.sg-submit:hover::before { transform:translateX(100%); }
.sg-submit:hover { background:#E8CB7D; transform:translateY(-2px); box-shadow:0 10px 28px rgba(201,168,76,0.35); }
.sg-submit:disabled { opacity:0.7; cursor:not-allowed; transform:none; }
.sg-submit-arrow { font-size:15px; transition:transform 0.25s ease; }
.sg-submit:hover .sg-submit-arrow { transform:translateX(4px); }
.sg-spinner { width:17px;height:17px;border:2px solid rgba(8,8,8,0.3);border-top-color:#080808;border-radius:50%;animation:spin 0.7s linear infinite;display:inline-block; }
@keyframes spin { to{transform:rotate(360deg)} }

/* Footer */
.sg-footer-text { text-align:center; margin-top:22px; font-size:12px; color:#706858; }
.sg-link { color:#C9A84C; font-weight:500; text-decoration:none; margin-left:4px; transition:color 0.25s; }
.sg-link:hover { color:#E8CB7D; }

/* ── OTP ILLUSTRATION ── */
.sg-otp-illustration {
  display:flex; justify-content:center;
  padding:20px 0 8px;
}
.sg-envelope {
  position:relative; width:90px; height:70px;
}
.sg-envelope-body {
  width:90px; height:60px;
  background:#161616; border:1px solid rgba(201,168,76,0.35);
  position:relative; overflow:hidden;
}
.sg-envelope-flap {
  position:absolute; top:0; left:0; right:0; height:32px;
  background:linear-gradient(135deg, #1C1C1C 50%, transparent 50%);
  border-bottom:1px solid rgba(201,168,76,0.2);
}
.sg-envelope-lines { position:absolute; bottom:10px; left:14px; right:14px; display:flex; flex-direction:column; gap:4px; }
.sg-envelope-lines span { display:block; height:1px; background:rgba(201,168,76,0.3); border-radius:1px; }
.sg-envelope-lines span:first-child { width:100%; }
.sg-envelope-lines span:nth-child(2) { width:70%; }
.sg-envelope-lines span:last-child { width:50%; }
.sg-envelope-ping {
  position:absolute; top:-6px; right:-6px;
  width:20px; height:20px; border-radius:50%;
  background:#C9A84C; display:flex; align-items:center; justify-content:center;
  font-size:10px; color:#080808; font-weight:700;
  animation:ping 1.2s ease-in-out infinite;
}
.sg-envelope-ping::before { content:'✓'; }
@keyframes ping {
  0%,100% { transform:scale(1); box-shadow:0 0 0 0 rgba(201,168,76,0.5); }
  50%      { transform:scale(1.15); box-shadow:0 0 0 8px rgba(201,168,76,0); }
}

/* OTP label */
.sg-otp-label { text-align:center; font-size:9px; letter-spacing:0.24em; text-transform:uppercase; color:#706858; margin-bottom:16px; }

/* OTP boxes */
.sg-otp-row { display:flex; gap:10px; justify-content:center; margin-bottom:14px; }
.sg-otp-box {
  width:48px; height:56px;
  text-align:center; background:#0D0D0D;
  border:1px solid rgba(201,168,76,0.22);
  color:#F5F0E8; font-family:'Cormorant Garamond',serif;
  font-size:26px; font-weight:400; outline:none;
  transition:border-color 0.25s, box-shadow 0.25s, transform 0.2s;
  caret-color: #C9A84C;
}
.sg-otp-box:focus {
  border-color:#C9A84C; box-shadow:0 0 0 3px rgba(201,168,76,0.1);
  transform:translateY(-3px) scale(1.06);
}
.sg-otp-box.filled {
  border-color:rgba(201,168,76,0.55);
  background:rgba(201,168,76,0.06);
  color:#C9A84C;
}

/* OTP progress dots */
.sg-otp-progress { display:flex; gap:8px; justify-content:center; margin-bottom:18px; }
.sg-otp-dot { width:6px;height:6px;border-radius:50%;background:rgba(201,168,76,0.18);transition:background 0.3s,transform 0.3s; }
.sg-otp-dot.filled { background:#C9A84C; transform:scale(1.3); }

/* Resend */
.sg-resend-row { display:flex; align-items:center; justify-content:center; gap:8px; margin-top:14px; }
.sg-resend-text { font-size:11px; color:#706858; }
.sg-resend-btn { background:transparent; border:none; color:#C9A84C; font-size:11px; font-weight:500; letter-spacing:0.06em; cursor:pointer; text-decoration:underline; text-underline-offset:3px; transition:color 0.25s; }
.sg-resend-btn:hover { color:#E8CB7D; }
.sg-resend-btn.disabled { color:#706858; text-decoration:none; cursor:not-allowed; }

/* Back button */
.sg-back-btn {
  display:flex; align-items:center; gap:6px;
  margin:16px auto 0;
  background:transparent; border:none;
  font-size:11px; letter-spacing:0.1em; color:#706858;
  cursor:pointer; transition:color 0.25s;
}
.sg-back-btn:hover { color:#C9A84C; }

/* ── SUCCESS ── */
.sg-success { padding:36px 36px 0; text-align:center; }

.sg-check-ring {
  width:80px; height:80px;
  margin:0 auto 0;
}
.sg-check-svg { width:80px; height:80px; transform:rotate(-90deg); }
.sg-check-circle {
  stroke:#C9A84C; stroke-width:2;
  stroke-dasharray:157; stroke-dashoffset:157;
  animation:drawCircle 0.7s ease forwards 0.1s;
}
.sg-check-tick {
  stroke:#C9A84C; stroke-width:3;
  stroke-linecap:round; stroke-linejoin:round;
  stroke-dasharray:40; stroke-dashoffset:40;
  animation:drawTick 0.4s ease forwards 0.75s;
  transform:rotate(90deg) translate(0, -52px);
  transform-origin:center;
}
@keyframes drawCircle { to { stroke-dashoffset: 0; } }
@keyframes drawTick   { to { stroke-dashoffset: 0; } }

/* Confetti */
.sg-confetti { position:relative; height:36px; overflow:hidden; margin:0 0 20px; }
.sg-confetti-dot {
  position:absolute; top:-8px;
  width:7px; height:7px; border-radius:50%;
  animation:confettiFall 1.2s ease forwards;
}
.sg-confetti-dot.c0 { background:#C9A84C; }
.sg-confetti-dot.c1 { background:#E8CB7D; border-radius:1px; width:5px;height:10px; }
.sg-confetti-dot.c2 { background:#F5F0E8; }
.sg-confetti-dot.c3 { background:#9E7A30; border-radius:0; transform:rotate(45deg); }
@keyframes confettiFall {
  0%   { top:-10px; opacity:1; }
  100% { top:44px;  opacity:0; transform:translateX(calc((var(--x,0))*1px)) rotate(360deg); }
}

/* ── RESPONSIVE ── */
@media (max-width: 900px) {
  .sg-page { grid-template-columns:1fr; }
  .sg-left { display:none; }
  .sg-right { min-height:100vh; padding:28px 16px; }
  .sg-card { max-width:100%; }
}
@media (max-width:480px) {
  .sg-card-head,.sg-form,.sg-success { padding-left:20px; padding-right:20px; }
  .sg-error { margin-left:20px; margin-right:20px; }
  .sg-row { grid-template-columns:1fr; }
  .sg-roles { grid-template-columns:repeat(2,1fr); }
  .sg-otp-box { width:40px; height:48px; font-size:22px; }
}
`;