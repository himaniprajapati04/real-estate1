import { useState, useEffect, useRef, useCallback } from "react";
import Chatbot from "./Chatbot"; // ← make sure Chatbot.jsx is in the same folder
import RealTimeChat from "./RealTimeChat";
/* ─────────────────────────── STYLES ─────────────────────────── */
const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300;400;500;600&family=DM+Sans:wght@300;400;500&display=swap');

  :root {
    --gold: #C9A84C;
    --gold-light: #E8CB7D;
    --dark: #0D0D0D;
    --dark2: #161616;
    --text: #F5F0E8;
    --muted: #A09880;
    --border: rgba(201, 168, 76, 0.2);
  }

  /* ══ LOADER ══════════════════════════════════════════════════ */
  .pr-loader {
    position: fixed; inset: 0; z-index: 9999;
    background: var(--dark);
    display: flex; flex-direction: column;
    align-items: center; justify-content: center;
    transition: opacity 0.7s ease, visibility 0.7s ease;
  }
  .pr-loader.hidden { opacity: 0; visibility: hidden; pointer-events: none; }

  .pr-loader-grid {
    position: absolute; inset: 0;
    background-image:
      linear-gradient(rgba(201,168,76,0.04) 1px, transparent 1px),
      linear-gradient(90deg, rgba(201,168,76,0.04) 1px, transparent 1px);
    background-size: 52px 52px;
  }

  .pr-corner { position: absolute; width: 22px; height: 22px; }
  .pr-corner.tl { top:20px; left:20px;  border-top:1px solid var(--gold); border-left:1px solid var(--gold); }
  .pr-corner.tr { top:20px; right:20px; border-top:1px solid var(--gold); border-right:1px solid var(--gold); }
  .pr-corner.bl { bottom:20px; left:20px;  border-bottom:1px solid var(--gold); border-left:1px solid var(--gold); }
  .pr-corner.br { bottom:20px; right:20px; border-bottom:1px solid var(--gold); border-right:1px solid var(--gold); }

  .pr-orb {
    position: absolute; width: 380px; height: 380px;
    background: radial-gradient(circle, rgba(201,168,76,0.07) 0%, transparent 70%);
    border-radius: 50%; top: 50%; left: 50%;
    transform: translate(-50%, -50%);
    animation: pr-orbPulse 3s ease infinite;
  }
  @keyframes pr-orbPulse {
    0%,100% { opacity:0.5; transform:translate(-50%,-50%) scale(1); }
    50%      { opacity:1;   transform:translate(-50%,-50%) scale(1.12); }
  }

  .pr-bld-s1 { stroke-dasharray:440; stroke-dashoffset:440; animation:pr-draw 1.8s ease forwards; }
  .pr-bld-s2 { stroke-dasharray:330; stroke-dashoffset:330; animation:pr-draw 1.8s 0.25s ease forwards; }
  .pr-bld-s3 { stroke-dasharray:100; stroke-dashoffset:100; animation:pr-draw 1.2s 0.6s ease forwards; }
  @keyframes pr-draw { to { stroke-dashoffset: 0; } }

  .pr-win { opacity:0; animation:pr-winIn 0.35s ease forwards; }
  .pr-win:nth-child(1)  { animation-delay:1.30s; } .pr-win:nth-child(2)  { animation-delay:1.45s; }
  .pr-win:nth-child(3)  { animation-delay:1.60s; } .pr-win:nth-child(4)  { animation-delay:1.38s; }
  .pr-win:nth-child(5)  { animation-delay:1.52s; } .pr-win:nth-child(6)  { animation-delay:1.68s; }
  .pr-win:nth-child(7)  { animation-delay:1.46s; } .pr-win:nth-child(8)  { animation-delay:1.60s; }
  .pr-win:nth-child(9)  { animation-delay:1.75s; } .pr-win:nth-child(10) { animation-delay:1.55s; }
  .pr-win:nth-child(11) { animation-delay:1.70s; } .pr-win:nth-child(12) { animation-delay:1.85s; }
  @keyframes pr-winIn { to { opacity:1; } }

  .pr-spire-dot { animation: pr-spireGlow 1.4s 0.9s ease infinite; }
  @keyframes pr-spireGlow { 0%,100% { opacity:1; } 50% { opacity:0.25; } }

  .pr-loader-logo {
    font-family: 'Cormorant Garamond', serif;
    font-size: 30px; font-weight: 400;
    color: var(--text); letter-spacing: 0.14em;
    opacity: 0; animation: pr-fadeUp 0.8s 0.7s ease forwards;
    position: relative; z-index: 2; margin-top: 28px;
  }
  .pr-loader-logo span { color: var(--gold); }
  .pr-loader-sub {
    font-family: 'DM Sans', sans-serif; font-size: 10px; font-weight: 300;
    letter-spacing: 0.32em; text-transform: uppercase; color: var(--muted);
    opacity: 0; animation: pr-fadeUp 0.8s 0.9s ease forwards;
    position: relative; z-index: 2; margin-top: 8px;
  }
  @keyframes pr-fadeUp {
    from { opacity:0; transform:translateY(10px); }
    to   { opacity:1; transform:translateY(0); }
  }

  .pr-loader-bar-wrap {
    width: 180px; height: 1px; background: rgba(201,168,76,0.15);
    margin-top: 36px; position: relative; z-index: 2;
    opacity: 0; animation: pr-fadeUp 0.5s 1.1s ease forwards; overflow: hidden;
  }
  .pr-loader-bar { height: 100%; width: 0%; background: var(--gold); }
  .pr-loader-pct {
    font-family: 'DM Sans', sans-serif; font-size: 10px;
    color: var(--muted); letter-spacing: 0.16em; margin-top: 10px;
    position: relative; z-index: 2;
    opacity: 0; animation: pr-fadeUp 0.5s 1.1s ease forwards;
  }

  /* ══ HEADER ══════════════════════════════════════════════════ */
  .pr-header {
    display: flex; align-items: center; justify-content: space-between;
    padding: 0 48px; height: 80px;
    background: var(--dark2); border-bottom: 1px solid var(--border);
    position: fixed; top: 0; left: 0; width: 100%; z-index: 1000;
    box-sizing: border-box;
  }

  .pr-logo-area { display:flex; align-items:center; gap:14px; cursor:pointer; text-decoration:none; }
  .pr-logo-icon {
    width:38px; height:38px; border:1.5px solid var(--gold);
    display:flex; align-items:center; justify-content:center;
    transform:rotate(45deg); flex-shrink:0;
  }
  .pr-logo-icon-inner { width:14px; height:14px; background:var(--gold); }
  .pr-logo-text { font-family:'Cormorant Garamond',serif; color:var(--text); }
  .pr-logo-name { font-size:20px; font-weight:500; letter-spacing:0.08em; line-height:1.1; }
  .pr-logo-sub  { font-size:10px; font-weight:300; letter-spacing:0.28em; color:var(--muted); text-transform:uppercase; }

  .pr-nav { display:flex; align-items:center; gap:36px; }
  .pr-nav a {
    font-family:'DM Sans',sans-serif; font-size:13px; font-weight:400;
    letter-spacing:0.12em; text-transform:uppercase; color:var(--muted);
    text-decoration:none; position:relative; padding-bottom:4px; transition:color 0.3s ease;
  }
  .pr-nav a::after {
    content:''; position:absolute; bottom:0; left:0;
    width:0; height:1px; background:var(--gold); transition:width 0.35s ease;
  }
  .pr-nav a:hover, .pr-nav a.active { color:var(--text); }
  .pr-nav a:hover::after, .pr-nav a.active::after { width:100%; }

  .pr-header-right { display:flex; align-items:center; gap:20px; }

  /* Guest buttons */
  .pr-btn-login {
    font-family:'DM Sans',sans-serif; font-size:13px; font-weight:400;
    letter-spacing:0.1em; text-transform:uppercase;
    color:var(--muted); text-decoration:none; transition:color 0.3s;
  }
  .pr-btn-login:hover { color:var(--gold); }
  .pr-btn-signup {
    font-family:'DM Sans',sans-serif; font-size:12px; font-weight:500;
    letter-spacing:0.12em; text-transform:uppercase;
    color:var(--dark); background:var(--gold);
    text-decoration:none; padding:10px 24px; display:inline-block;
    transition:background 0.3s ease, transform 0.2s ease;
  }
  .pr-btn-signup:hover { background:var(--gold-light); transform:translateY(-1px); }
  .pr-divider { width:1px; height:20px; background:var(--border); }

  /* ── User avatar + dropdown ── */
  .pr-user-area { position: relative; }

  .pr-avatar-btn {
    display: flex; align-items: center; gap: 10px;
    background: none; border: none; cursor: pointer;
    padding: 6px 0; transition: opacity 0.2s;
  }
  .pr-avatar-btn:hover { opacity: 0.85; }

  .pr-avatar-circle {
    width: 36px; height: 36px; border-radius: 50%;
    background: var(--gold); border: 1.5px solid var(--gold-light);
    display: flex; align-items: center; justify-content: center;
    font-family: 'Cormorant Garamond', serif;
    font-size: 15px; font-weight: 600; color: var(--dark);
    flex-shrink: 0; text-transform: uppercase;
  }

  .pr-avatar-info { text-align: left; }
  .pr-avatar-name {
    font-family: 'DM Sans', sans-serif; font-size: 13px; font-weight: 500;
    color: var(--text); letter-spacing: 0.04em; line-height: 1.2;
    white-space: nowrap;
  }
  .pr-avatar-role {
    font-family: 'DM Sans', sans-serif; font-size: 10px; font-weight: 300;
    color: var(--gold); letter-spacing: 0.14em; text-transform: uppercase;
  }

  .pr-avatar-chevron {
    margin-left: 4px; color: var(--muted);
    transition: transform 0.25s ease; font-size: 10px;
  }
  .pr-avatar-chevron.open { transform: rotate(180deg); }

  /* dropdown panel */
  .pr-user-dropdown {
    position: absolute; top: calc(100% + 14px); right: 0;
    width: 230px;
    background: var(--dark2); border: 1px solid var(--border);
    box-shadow: 0 20px 60px rgba(0,0,0,0.55);
    opacity: 0; visibility: hidden; transform: translateY(-8px);
    transition: opacity 0.25s ease, transform 0.25s ease, visibility 0.25s;
    z-index: 200;
  }
  .pr-user-dropdown.open {
    opacity: 1; visibility: visible; transform: translateY(0);
  }
  .pr-user-dropdown::before {
    content: ''; position: absolute; top: -1px; right: 16px;
    width: 40px; height: 2px; background: var(--gold);
  }

  .pr-dd-header {
    padding: 18px 20px 14px;
    border-bottom: 1px solid var(--border);
  }
  .pr-dd-email {
    font-family: 'DM Sans', sans-serif; font-size: 11px;
    color: var(--muted); letter-spacing: 0.04em; word-break: break-all;
  }

  .pr-dd-links { padding: 8px 0; }
  .pr-dd-link {
    display: flex; align-items: center; gap: 12px;
    padding: 11px 20px;
    font-family: 'DM Sans', sans-serif; font-size: 12px; font-weight: 400;
    letter-spacing: 0.08em; text-transform: uppercase;
    color: var(--muted); text-decoration: none;
    transition: color 0.2s, background 0.2s; cursor: pointer;
    border: none; background: none; width: 100%; text-align: left;
  }
  .pr-dd-link:hover { color: var(--text); background: rgba(201,168,76,0.06); }
  .pr-dd-link svg { flex-shrink: 0; }
  .pr-dd-sep { height: 1px; background: var(--border); margin: 4px 0; }
  .pr-dd-logout { color: #c0392b !important; }
  .pr-dd-logout:hover { background: rgba(192,57,43,0.08) !important; }

  /* hamburger */
  .pr-hamburger {
    display:none; flex-direction:column; gap:5px;
    cursor:pointer; padding:6px; background:none; border:none;
  }
  .pr-hamburger span { display:block; width:22px; height:1.5px; background:var(--muted); transition:all 0.3s; }

  /* ticker */
  .pr-ticker {
    background:var(--gold); padding:7px 48px;
    display:flex; align-items:center; gap:32px;
    overflow:hidden; border-bottom:1px solid rgba(0,0,0,0.15);
  }
  .pr-ticker-label {
    font-family:'DM Sans',sans-serif; font-size:10px; font-weight:500;
    letter-spacing:0.18em; text-transform:uppercase;
    color:var(--dark); white-space:nowrap;
  }
  .pr-ticker-items { display:flex; gap:40px; animation:pr-scroll 22s linear infinite; white-space:nowrap; }
  .pr-ticker-item {
    font-family:'DM Sans',sans-serif; font-size:11px; font-weight:400;
    color:var(--dark); letter-spacing:0.04em; white-space:nowrap;
  }
  @keyframes pr-scroll { from { transform:translateX(0); } to { transform:translateX(-50%); } }

  /* mobile nav */
  .pr-mobile-nav {
    background:var(--dark2); border-top:1px solid var(--border);
    display:flex; flex-direction:column;
    max-height:0; overflow:hidden;
    transition:max-height 0.4s ease, padding 0.4s ease;
    padding:0 24px;
  }
  .pr-mobile-nav.open { max-height:600px; padding:24px; }
  .pr-mobile-nav a {
    font-family:'DM Sans',sans-serif; font-size:13px; font-weight:400;
    letter-spacing:0.12em; text-transform:uppercase;
    color:var(--muted); text-decoration:none;
    padding:14px 0; border-bottom:1px solid var(--border);
    display:block; transition:color 0.3s;
  }
  .pr-mobile-nav a:last-child { border:none; }
  .pr-mobile-nav a:hover { color:var(--gold); }
  .pr-mobile-auth { display:flex; gap:16px; padding:20px 0 0; }

  .pr-mobile-user {
    display: flex; align-items: center; gap: 12px;
    padding: 16px 0; border-bottom: 1px solid var(--border);
  }
  .pr-mobile-user-info { flex: 1; }
  .pr-mobile-user-name {
    font-family:'DM Sans',sans-serif; font-size:14px; font-weight:500; color:var(--text);
  }
  .pr-mobile-user-email {
    font-family:'DM Sans',sans-serif; font-size:11px; color:var(--muted); margin-top:2px;
  }

  @media (max-width: 768px) {
    .pr-header { padding:0 24px; }
    .pr-nav { display:none; }
    .pr-header-right { display:none; }
    .pr-hamburger { display:flex; }
    .pr-ticker { padding:7px 24px; }
  }
`;

/* ─────────────────────────── DATA ─────────────────────────── */
const tickerItems = [
  { location: "Mumbai, Bandra",           price: "₹4.2 Cr", desc: "3 BHK Sea View" },
  { location: "Pune, Kalyani Nagar",      price: "₹1.8 Cr", desc: "2 BHK Ready to Move" },
  { location: "Delhi, Vasant Vihar",      price: "₹8.5 Cr", desc: "4 BHK Penthouse" },
  { location: "Bangalore, Whitefield",    price: "₹2.3 Cr", desc: "3 BHK New Launch" },
  { location: "Hyderabad, Jubilee Hills", price: "₹3.1 Cr", desc: "Luxury Villa" },
];

const navLinks = [
  { label: "Home",       href: "/" },
  { label: "Buy",        href: "/buy" },
  { label: "Rent",       href: "/rent" },
  { label: "Properties", href: "/properties" }, 
  { label: "Contact",    href: "/contact" },
];

const WINDOWS = [
  { x:38, y:30, o:0.35 }, { x:55, y:30, o:0.5  }, { x:72, y:30, o:0.2  },
  { x:38, y:46, o:0.55 }, { x:55, y:46, o:0.3  }, { x:72, y:46, o:0.45 },
  { x:38, y:62, o:0.2  }, { x:55, y:62, o:0.5  }, { x:72, y:62, o:0.35 },
  { x:38, y:78, o:0.4  }, { x:55, y:78, o:0.2  }, { x:72, y:78, o:0.5  },
];

/* ─────────────────────────── HELPERS ─────────────────────────── */
function getInitials(name = "") {
  return name.trim().split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase() || "U";
}

/* ─────────────────────────── ICONS ─────────────────────────── */
const IconUser     = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>;
const IconHeart    = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"/></svg>;
const IconCart     = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6"/></svg>;
const IconSettings = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>;
const IconLogout   = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>;
const IconChevron  = ({ open }) => (
  <svg className={`pr-avatar-chevron${open ? " open" : ""}`}
    width="12" height="12" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2">
    <polyline points="6 9 12 15 18 9"/>
  </svg>
);

/* ─────────────────────────── LOADER ─────────────────────────── */
function Loader({ onDone }) {
  const [pct, setPct] = useState(0);
  const barRef = useRef(null);

  useEffect(() => {
    const DELAY = 1100, DURATION = 2400;
    let raf;
    const startTime = performance.now() + DELAY;
    function tick(now) {
      const elapsed = now - startTime;
      if (elapsed < 0) { raf = requestAnimationFrame(tick); return; }
      const p = Math.min(100, Math.round((elapsed / DURATION) * 100));
      setPct(p);
      if (barRef.current) barRef.current.style.width = p + "%";
      if (p < 100) raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    const timer = setTimeout(onDone, DELAY + DURATION + 500);
    return () => { cancelAnimationFrame(raf); clearTimeout(timer); };
  }, [onDone]);

  return (
    <>
      <div className="pr-loader-grid" />
      <div className="pr-orb" />
      <div className="pr-corner tl" /><div className="pr-corner tr" />
      <div className="pr-corner bl" /><div className="pr-corner br" />
      <svg width="130" height="120" viewBox="0 0 130 120" fill="none"
           xmlns="http://www.w3.org/2000/svg" style={{ position:"relative", zIndex:2 }}>
        <rect className="pr-bld-s1" x="32" y="22" width="66" height="96" stroke="#C9A84C" strokeWidth="1.2" fill="none" />
        <rect className="pr-bld-s2" x="10" y="50" width="22" height="68" stroke="#C9A84C" strokeWidth="1.2" fill="none" opacity="0.55" />
        <rect className="pr-bld-s2" x="98" y="50" width="22" height="68" stroke="#C9A84C" strokeWidth="1.2" fill="none" opacity="0.55" />
        <line className="pr-bld-s3" x1="65" y1="22" x2="65" y2="6" stroke="#C9A84C" strokeWidth="1.2" />
        <circle className="pr-spire-dot" cx="65" cy="5" r="3" fill="#C9A84C" />
        {WINDOWS.map((w, i) => (
          <rect key={i} className="pr-win" x={w.x} y={w.y} width="10" height="8" fill={`rgba(201,168,76,${w.o})`} />
        ))}
        <rect x="56" y="98" width="18" height="20" stroke="#C9A84C" strokeWidth="1" fill="rgba(201,168,76,0.08)" />
        <line x1="0" y1="118" x2="130" y2="118" stroke="rgba(201,168,76,0.3)" strokeWidth="0.8" />
      </svg>
      <div className="pr-loader-logo">Persist <span>·</span> Real Estate</div>
      <div className="pr-loader-sub">Finding Your Perfect Space</div>
      <div className="pr-loader-bar-wrap"><div className="pr-loader-bar" ref={barRef} /></div>
      <div className="pr-loader-pct">{pct}%</div>
    </>
  );
}

/* ─────────────────────────── USER DROPDOWN ─────────────────────────── */
function UserMenu({ user, onLogout }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    function handler(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div className="pr-user-area" ref={ref}>
      <button className="pr-avatar-btn" onClick={() => setOpen(o => !o)}>
        <div className="pr-avatar-circle">{getInitials(user.name)}</div>
        <div className="pr-avatar-info">
          <div className="pr-avatar-name">{user.name.split(" ")[0]}</div>
          <div className="pr-avatar-role">{user.role || "Member"}</div>
        </div>
        <IconChevron open={open} />
      </button>

      <div className={`pr-user-dropdown${open ? " open" : ""}`}>
        <div className="pr-dd-header">
          <div className="pr-avatar-circle" style={{ width:44, height:44, fontSize:18, margin:"0 auto 10px" }}>
            {getInitials(user.name)}
          </div>
          <div style={{ textAlign:"center" }}>
            <div className="pr-avatar-name" style={{ fontSize:15 }}>{user.name}</div>
            <div className="pr-dd-email" style={{ marginTop:4 }}>{user.email}</div>
            <div className="pr-avatar-role" style={{ marginTop:6 }}>{user.role || "Member"}</div>
          </div>
        </div>
        <div className="pr-dd-links">
          <a href="/profile"  className="pr-dd-link"><IconUser />     My Profile</a>
          <a href="/wishlist" className="pr-dd-link"><IconHeart />    Wishlist</a>
          <a href="/cart"     className="pr-dd-link"><IconCart />     My Cart</a>
          <a href="/settings" className="pr-dd-link"><IconSettings /> Settings</a>
          <div className="pr-dd-sep" />
          <button className="pr-dd-link pr-dd-logout" onClick={onLogout}>
            <IconLogout /> Logout
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────── HEADER (default export) ─────────────────────────── */
export default function Header() {
  const [menuOpen,     setMenuOpen]     = useState(false);
  const [activePath,   setActivePath]   = useState("/");
  const [loading,      setLoading]      = useState(true);
  const [loaderHidden, setLoaderHidden] = useState(false);
  const [user,         setUser]         = useState(null);

  useEffect(() => {
    setActivePath(window.location.pathname);
    try {
      const stored = localStorage.getItem("user");
      if (stored) setUser(JSON.parse(stored));
    } catch (_) {}
  }, []);

  const handleLogout = useCallback(() => {
    localStorage.removeItem("user");
    setUser(null);
    window.location.href = "/login";
  }, []);

  const handleLoaderDone = useCallback(() => {
    setLoading(false);
    setTimeout(() => setLoaderHidden(true), 750);
  }, []);

  const doubled = [...tickerItems, ...tickerItems];

  return (
    <>
      <style>{styles}</style>

      {/* ── Loader overlay ── */}
      {!loaderHidden && (
        <div className={`pr-loader${loading ? "" : " hidden"}`}>
          <Loader onDone={handleLoaderDone} />
        </div>
      )}

      <div style={{ background: "var(--dark)", fontFamily: "'DM Sans', sans-serif" }}>

        {/* ══ MAIN HEADER BAR ══ */}
        <header className="pr-header">

          {/* Logo */}
          <a className="pr-logo-area" href="/">
            <div className="pr-logo-icon"><div className="pr-logo-icon-inner" /></div>
            <div className="pr-logo-text">
              <div className="pr-logo-name">Persist</div>
              <div className="pr-logo-sub">Real Estate</div>
            </div>
          </a>

          {/* Desktop Nav */}
          <nav className="pr-nav">
            {navLinks.map((link) => (
              <a key={link.href} href={link.href}
                 className={activePath === link.href ? "active" : ""}>
                {link.label}
              </a>
            ))}
          </nav>

          {/* Right side — guest OR logged-in user */}
          <div className="pr-header-right">
            {user ? (
              <UserMenu user={user} onLogout={handleLogout} />
            ) : (
              <>
                <a href="/login"  className="pr-btn-login">Log in</a>
                <div className="pr-divider" />
                <a href="/signup" className="pr-btn-signup">Get Started</a>
              </>
            )}
          </div>

          {/* Hamburger (mobile only) */}
          <button
            className="pr-hamburger"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle menu"
          >
            <span style={menuOpen ? { transform: "rotate(45deg) translate(5px,5px)" } : {}} />
            <span style={menuOpen ? { opacity: 0 } : {}} />
            <span style={menuOpen ? { transform: "rotate(-45deg) translate(5px,-5px)" } : {}} />
          </button>

        </header>

        {/* ══ MOBILE NAV DRAWER ══ */}
        <div className={`pr-mobile-nav${menuOpen ? " open" : ""}`}>

          {/* Mobile user strip (logged in) */}
          {user && (
            <div className="pr-mobile-user">
              <div className="pr-avatar-circle" style={{ width:40, height:40, fontSize:16 }}>
                {getInitials(user.name)}
              </div>
              <div className="pr-mobile-user-info">
                <div className="pr-mobile-user-name">{user.name}</div>
                <div className="pr-mobile-user-email">{user.email}</div>
              </div>
            </div>
          )}

          {navLinks.map((link) => (
            <a key={link.href} href={link.href}>{link.label}</a>
          ))}

          {user ? (
            <>
              <a href="/profile">My Profile</a>
              <a href="/wishlist">Wishlist</a>
              <a href="/cart">My Cart</a>
              <a href="/settings">Settings</a>
              <div className="pr-mobile-auth">
                <button
                  onClick={handleLogout}
                  style={{
                    fontFamily: "'DM Sans',sans-serif", fontSize: 12, fontWeight: 500,
                    letterSpacing: "0.12em", textTransform: "uppercase",
                    color: "#c0392b", background: "rgba(192,57,43,0.12)",
                    border: "1px solid rgba(192,57,43,0.3)",
                    padding: "10px 20px", cursor: "pointer",
                  }}
                >
                  Logout
                </button>
              </div>
            </>
          ) : (
            <div className="pr-mobile-auth">
              <a href="/login"  className="pr-btn-login">Log in</a>
              <a href="/signup" className="pr-btn-signup">Get Started</a>
            </div>
          )}
        </div>

        {/* ══ LIVE TICKER ══ */}
        <div className="pr-ticker">
          <div className="pr-ticker-label">Live</div>
          <div className="pr-ticker-items">
            {doubled.map((item, i) => (
              <div className="pr-ticker-item" key={i}>
                <strong>{item.location}</strong> · {item.price} · {item.desc}
              </div>
            ))}
          </div>
        </div>

      </div>

      {/*
        ══ AI CHATBOT WIDGET ══════════════════════════════════════
        Renders the floating 🏡 button + chat window on EVERY page.
        It is placed OUTSIDE the main div so it sits at the
        root level with position:fixed — always visible everywhere.
        ══════════════════════════════════════════════════════════
      */}
      <Chatbot />
        <RealTimeChat />
    </>
  );
}