import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import axios from "axios";
import "./AdminDashboard.css";
import RealTimeChat from "../../components/RealTimeChat";

const API = "http://localhost:5000/api/admin";

// ─── HELPERS ────────────────────────────────────────────────────────────────
const fmt = (price) => {
  if (!price && price !== 0) return "—";
  const n = Number(price);
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(2)} Cr`;
  if (n >= 100000)   return `₹${(n / 100000).toFixed(2)} L`;
  return `₹${n.toLocaleString("en-IN")}`;
};

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";

const STAGES     = ["client_request","admin_assigns","agent_contacts","client_confirms","property_visit","registration","complaint_closed","feedback"];
const STAGE_LABELS = ["Client Request","Admin Assigns","Agent Contacts","Client Confirms","Property Visit","Registration","Closed","Feedback"];

const ROLE_BADGE = { admin:"badge-gold", buyer:"badge-blue", seller:"badge-green", agent:"badge-purple" };

const safeFetch = (url, fallback = []) =>
  axios.get(url).then(r => r.data).catch(() => fallback);

// ─── TOAST SYSTEM ───────────────────────────────────────────────────────────
let toastId = 0;
function ToastStack({ toasts, remove }) {
  return (
    <div className="toast-stack">
      {toasts.map(t => (
        <div key={t.id} className={`toast ${t.type}`}>
          <span>{t.type === "success" ? "✓" : t.type === "error" ? "✕" : t.type === "warning" ? "⚠" : "ℹ"}</span>
          <span>{t.msg}</span>
          <button className="toast-close" onClick={() => remove(t.id)}>×</button>
        </div>
      ))}
    </div>
  );
}

// ─── CONFIRM DIALOG ─────────────────────────────────────────────────────────
function ConfirmDialog({ open, message, onConfirm, onCancel }) {
  if (!open) return null;
  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="confirm-dialog" onClick={e => e.stopPropagation()}>
        <div className="confirm-icon">🗑️</div>
        <p>{message}</p>
        <div className="confirm-actions">
          <button className="btn btn-ghost" onClick={onCancel}>Cancel</button>
          <button className="btn btn-danger" onClick={onConfirm}>Yes, Delete</button>
        </div>
      </div>
    </div>
  );
}

// ─── MODAL ──────────────────────────────────────────────────────────────────
function Modal({ open, title, onClose, children, maxWidth = 560 }) {
  if (!open) return null;
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" style={{ maxWidth }} onClick={e => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ─── PAGINATION HOOK ─────────────────────────────────────────────────────────
function usePagination(items, perPage = 10) {
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(items.length / perPage));
  const safeP = Math.min(page, totalPages);
  const slice = items.slice((safeP - 1) * perPage, safeP * perPage);
  return { page: safeP, setPage, totalPages, slice, total: items.length };
}

function PaginationBar({ page, totalPages, setPage, total, perPage }) {
  const from = (page - 1) * perPage + 1;
  const to = Math.min(page * perPage, total);
  const pages = Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
    const start = Math.max(1, Math.min(page - 2, totalPages - 4));
    return start + i;
  });
  return (
    <div className="pagination">
      <span className="pagination-info">Showing {total ? from : 0}–{to} of {total}</span>
      <div className="pagination-btns">
        <button className="page-btn" disabled={page === 1} onClick={() => setPage(1)}>«</button>
        <button className="page-btn" disabled={page === 1} onClick={() => setPage(p => p - 1)}>‹</button>
        {pages.map(p => (
          <button key={p} className={`page-btn ${p === page ? "active" : ""}`} onClick={() => setPage(p)}>{p}</button>
        ))}
        <button className="page-btn" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>›</button>
        <button className="page-btn" disabled={page === totalPages} onClick={() => setPage(totalPages)}>»</button>
      </div>
    </div>
  );
}

// ─── ANALYTICS CHARTS ────────────────────────────────────────────────────────
function BarChart({ data, color }) {
  const max = Math.max(...data.map(d => d.value), 1);
  return (
    <div className="bar-chart">
      {data.map((d, i) => (
        <div className="bar-row" key={i}>
          <span className="bar-label">{d.label}</span>
          <div className="bar-track">
            <div className="bar-fill" style={{ width: `${(d.value / max) * 100}%`, background: color || "var(--gold)" }} />
          </div>
          <span className="bar-val">{d.value}</span>
        </div>
      ))}
    </div>
  );
}

function DonutChart({ segments }) {
  const total = segments.reduce((s, d) => s + d.value, 0) || 1;
  let offset = 0;
  const r = 55, cx = 65, cy = 65;
  const circ = 2 * Math.PI * r;
  return (
    <div className="donut-wrap">
      <svg width="130" height="130" viewBox="0 0 130 130">
        {segments.map((seg, i) => {
          const pct = seg.value / total;
          const dash = pct * circ;
          const gap  = circ - dash;
          const el = (
            <circle
              key={i}
              cx={cx} cy={cy} r={r}
              fill="none"
              stroke={seg.color}
              strokeWidth="18"
              strokeDasharray={`${dash} ${gap}`}
              strokeDashoffset={-offset * circ}
              style={{ transition: "stroke-dasharray 0.8s cubic-bezier(0.4,0,0.2,1)" }}
            />
          );
          offset += pct;
          return el;
        })}
        <circle cx={cx} cy={cy} r={r - 9} fill="var(--bg-card)" />
        <text x={cx} y={cy - 4} textAnchor="middle" fill="var(--text-primary)" fontSize="18" fontWeight="700" fontFamily="var(--font-display)">{total}</text>
        <text x={cx} y={cy + 14} textAnchor="middle" fill="var(--text-muted)" fontSize="10">Total</text>
      </svg>
      <div className="donut-legend">
        {segments.map((s, i) => (
          <div className="legend-item" key={i}>
            <span className="legend-dot" style={{ background: s.color }} />
            <span>{s.label}: <strong style={{ color: "var(--text-primary)" }}>{s.value}</strong></span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
//   MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════
export default function AdminDashboard() {
  // ── State ──────────────────────────────────────────────────────────────
  const [sidebarOpen, setSidebarOpen]   = useState(true);
  const [activeTab,   setActiveTab]     = useState("dashboard");
  const [loading,     setLoading]       = useState(true);
  const [toasts,      setToasts]        = useState([]);

  // Data
  const [requests,    setRequests]    = useState([]);
  const [agents,      setAgents]      = useState([]);
  const [wishlists,   setWishlists]   = useState([]);
  const [carts,       setCarts]       = useState([]);
  const [properties,  setProperties]  = useState([]);
  const [users,       setUsers]       = useState([]);
  const [visits,      setVisits]      = useState([]);

  // Filters / search
  const [propSearch,  setPropSearch]  = useState("");
  const [propLoc,     setPropLoc]     = useState("");
  const [propPurpose, setPropPurpose] = useState("");
  const [propSort,    setPropSort]    = useState("recent");
  const [userSearch,  setUserSearch]  = useState("");
  const [reqSearch,   setReqSearch]   = useState("");
  const [agentSearch, setAgentSearch] = useState("");
  const [visitSearch, setVisitSearch] = useState("");

  // Lifecycle
  const [selectedReq,   setSelectedReq]   = useState(null);
  const [selectedAgent, setSelectedAgent] = useState("");

  // Modals
  const [propModal,    setPropModal]    = useState({ open: false, mode: "add", data: null });
  const [userModal,    setUserModal]    = useState({ open: false, mode: "add", data: null });
  const [agentModal,   setAgentModal]   = useState({ open: false, mode: "add", data: null });
  const [reqDetail,    setReqDetail]    = useState({ open: false, data: null });
  const [propDetail,   setPropDetail]   = useState({ open: false, data: null });
  const [confirm,      setConfirm]      = useState({ open: false, msg: "", onConfirm: null });

  // ── Toasts ─────────────────────────────────────────────────────────────
  const toast = useCallback((msg, type = "success") => {
    const id = ++toastId;
    setToasts(t => [...t, { id, msg, type }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3500);
  }, []);

  // ── Fetch All ──────────────────────────────────────────────────────────
  const fetchAll = useCallback(async () => {
    const [req, ag, wl, ct, pr, us, vi] = await Promise.all([
      safeFetch(`${API}/all-requests`),
      safeFetch(`${API}/agents`),
      safeFetch(`${API}/all-wishlists`),
      safeFetch(`${API}/all-carts`),
      safeFetch(`${API}/all-properties`),
      safeFetch(`${API}/users`),
      safeFetch(`${API}/visit-requests`),
    ]);
    setRequests(req);
    setAgents(ag);
    setWishlists(wl);
    setCarts(ct);
    setProperties(pr);
    setUsers(us);
    setVisits(vi);
    if (req.length > 0 && !selectedReq) setSelectedReq(req[0]);
    setLoading(false);
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // ── Confirm helper ─────────────────────────────────────────────────────
  const askConfirm = (msg, onConfirm) => setConfirm({ open: true, msg, onConfirm });

  // ── Stats ──────────────────────────────────────────────────────────────
  const stats = useMemo(() => ({
    totalRequests:  requests.length,
    activeRequests: requests.filter(r => r.status !== "feedback").length,
    totalProps:     properties.length,
    totalUsers:     users.length,
    totalAgents:    agents.length,
    portfolioVal:   properties.reduce((s, p) => s + (p.price || 0), 0),
    cartCount:      carts.length,
    wishlistCount:  wishlists.length,
    visitCount:     visits.length,
    cartVal:        carts.reduce((s, c) => s + (c.price || 0), 0),
    wishVal:        wishlists.reduce((s, w) => s + (w.price || 0), 0),
  }), [requests, properties, users, agents, carts, wishlists, visits]);

  // ── Filtered Properties ────────────────────────────────────────────────
  const filteredProps = useMemo(() => {
    return properties
      .filter(p => {
        const s = propSearch.toLowerCase();
        return (
          (!s || p.title?.toLowerCase().includes(s) || p.location?.toLowerCase().includes(s)) &&
          (!propLoc     || p.location === propLoc) &&
          (!propPurpose || p.purpose  === propPurpose)
        );
      })
      .sort((a, b) =>
        propSort === "price-low"  ? a.price - b.price :
        propSort === "price-high" ? b.price - a.price :
        b.id - a.id
      );
  }, [properties, propSearch, propLoc, propPurpose, propSort]);

  const filteredUsers  = useMemo(() =>
    users.filter(u => !userSearch || u.name?.toLowerCase().includes(userSearch.toLowerCase()) || u.email?.toLowerCase().includes(userSearch.toLowerCase())),
    [users, userSearch]);

  const filteredReqs = useMemo(() =>
    requests.filter(r => !reqSearch || r.user_account_name?.toLowerCase().includes(reqSearch.toLowerCase()) || r.title?.toLowerCase().includes(reqSearch.toLowerCase())),
    [requests, reqSearch]);

  const filteredAgents = useMemo(() =>
    agents.filter(a => !agentSearch || a.name?.toLowerCase().includes(agentSearch.toLowerCase()) || a.email?.toLowerCase().includes(agentSearch.toLowerCase())),
    [agents, agentSearch]);

  const filteredVisits = useMemo(() =>
    visits.filter(v => !visitSearch || v.name?.toLowerCase().includes(visitSearch.toLowerCase())),
    [visits, visitSearch]);

  // ─ Pagination ────────────────────────────────────────────────────────
  const propPag  = usePagination(filteredProps, 9);
  const userPag  = usePagination(filteredUsers, 10);
  const reqPag   = usePagination(filteredReqs, 10);
  const visitPag = usePagination(filteredVisits, 10);
  const wlPag    = usePagination(wishlists, 10);
  const cartPag  = usePagination(carts, 10);

  // ─ Analytics data ─────────────────────────────────────────────────────
  const locationData = useMemo(() => {
    const map = {};
    properties.forEach(p => { map[p.location] = (map[p.location] || 0) + 1; });
    return Object.entries(map).sort((a,b) => b[1]-a[1]).slice(0,6).map(([label, value]) => ({ label, value }));
  }, [properties]);

  const typeData = useMemo(() => {
    const map = {};
    properties.forEach(p => { map[p.type] = (map[p.type] || 0) + 1; });
    return Object.entries(map).sort((a,b) => b[1]-a[1]).slice(0,5).map(([label, value]) => ({ label, value }));
  }, [properties]);

  const CHART_COLORS = ["#c8a96e","#3b82f6","#10b981","#f59e0b","#8b5cf6","#ef4444","#06b6d4"];

  // ════════════════════════════════════════════════════════════════════════
  //   CRUD OPERATIONS
  // ════════════════════════════════════════════════════════════════════════

  // ── Properties ────────────────────────────────────────────────────────
  const PROP_BLANK = { title: "", price: "", location: "", type: "", purpose: "buy", image: "", featured: false };

  const openAddProp = () => setPropModal({ open: true, mode: "add", data: { ...PROP_BLANK } });
  const openEditProp = (p) => setPropModal({ open: true, mode: "edit", data: { ...p } });

  const saveProp = async () => {
    const d = propModal.data;
    if (!d.title || !d.price || !d.location) { toast("Fill all required fields", "warning"); return; }
    try {
      if (propModal.mode === "add") {
        await axios.post(`${API}/add-property`, d);
        toast("Property added successfully");
      } else {
        await axios.put(`${API}/property/${d.id}`, d);
        toast("Property updated successfully");
      }
      setPropModal({ open: false, mode: "add", data: null });
      fetchAll();
    } catch { toast("Operation failed", "error"); }
  };

  const deleteProp = (id) => askConfirm(
    "Are you sure you want to delete this property? This action cannot be undone.",
    async () => {
      setConfirm({ open: false });
      try {
        await axios.delete(`${API}/property/${id}`);
        toast("Property deleted");
        fetchAll();
      } catch { toast("Delete failed", "error"); }
    }
  );

  const toggleFeatured = async (p) => {
    try {
      await axios.put(`${API}/property/${p.id}`, { ...p, featured: !p.featured });
      toast(p.featured ? "Removed from featured" : "Added to featured", "info");
      fetchAll();
    } catch { toast("Update failed", "error"); }
  };

  // ── Users ─────────────────────────────────────────────────────────────
  const USER_BLANK = { name: "", email: "", phone: "", role: "buyer", password: "" };

  const openAddUser  = () => setUserModal({ open: true, mode: "add",  data: { ...USER_BLANK } });
  const openEditUser = (u) => setUserModal({ open: true, mode: "edit", data: { ...u, password: "" } });

  const saveUser = async () => {
    const d = userModal.data;
    if (!d.name || !d.email) { toast("Name and email required", "warning"); return; }
    try {
      if (userModal.mode === "add") {
        await axios.post(`${API}/user`, d);
        toast("User created");
      } else {
        await axios.put(`${API}/user/${d.id}`, d);
        toast("User updated");
      }
      setUserModal({ open: false });
      fetchAll();
    } catch { toast("Operation failed", "error"); }
  };

  const deleteUser = (id) => askConfirm(
    "Delete this user? All their data will be permanently removed.",
    async () => {
      setConfirm({ open: false });
      try {
        await axios.delete(`${API}/user/${id}`);
        toast("User deleted");
        fetchAll();
      } catch { toast("Delete failed", "error"); }
    }
  );

  // ── Agents ────────────────────────────────────────────────────────────
  const AGENT_BLANK = { name: "", email: "", phone: "" };

  const openAddAgent  = () => setAgentModal({ open: true, mode: "add",  data: { ...AGENT_BLANK } });
  const openEditAgent = (a) => setAgentModal({ open: true, mode: "edit", data: { ...a } });

  const saveAgent = async () => {
    const d = agentModal.data;
    if (!d.name || !d.email) { toast("Name and email required", "warning"); return; }
    try {
      if (agentModal.mode === "add") {
        await axios.post(`${API}/agent`, d);
        toast("Agent added");
      } else {
        await axios.put(`${API}/agent/${d.id}`, d);
        toast("Agent updated");
      }
      setAgentModal({ open: false });
      fetchAll();
    } catch { toast("Operation failed", "error"); }
  };

  const deleteAgent = (id) => askConfirm(
    "Remove this agent from the system?",
    async () => {
      setConfirm({ open: false });
      try {
        await axios.delete(`${API}/agent/${id}`);
        toast("Agent removed");
        fetchAll();
      } catch { toast("Delete failed", "error"); }
    }
  );

  // ── Wishlist / Cart ───────────────────────────────────────────────────
  const deleteWishlist = (id) => askConfirm("Remove this item from wishlist?", async () => {
    setConfirm({ open: false });
    try { await axios.delete(`${API}/wishlist/${id}`); toast("Removed from wishlist"); fetchAll(); }
    catch { toast("Failed", "error"); }
  });

  const deleteCart = (id) => askConfirm("Remove this item from cart?", async () => {
    setConfirm({ open: false });
    try { await axios.delete(`${API}/cart/${id}`); toast("Removed from cart"); fetchAll(); }
    catch { toast("Failed", "error"); }
  });

  // ── Visit Requests ────────────────────────────────────────────────────
  const deleteVisit = (id) => askConfirm("Delete this visit request?", async () => {
    setConfirm({ open: false });
    try { await axios.delete(`${API}/visit/${id}`); toast("Visit request deleted"); fetchAll(); }
    catch { toast("Failed", "error"); }
  });

  // ── Lifecycle update ──────────────────────────────────────────────────
  const updateRequest = async () => {
    if (!selectedReq) return;
    const idx = STAGES.indexOf(selectedReq.status);
    if (idx === STAGES.length - 1) { toast("Request already completed", "info"); return; }
    if (selectedReq.status === "admin_assigns" && !selectedAgent) { toast("Please select an agent first", "warning"); return; }
    try {
      await axios.put(`${API}/update-step/${selectedReq.id}`, {
        nextStatus: STAGES[idx + 1],
        agentId: selectedAgent || null,
      });
      toast("Stage updated successfully");
      fetchAll();
    } catch { toast("Update failed", "error"); }
  };

  // ── Export CSV ────────────────────────────────────────────────────────
  const exportCSV = (rows, cols, filename) => {
    const header = cols.map(c => c.label).join(",");
    const body = rows.map(r => cols.map(c => `"${r[c.key] ?? ""}"`).join(",")).join("\n");
    const blob = new Blob([header + "\n" + body], { type: "text/csv" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = filename; a.click();
  };

  // ════════════════════════════════════════════════════════════════════════
  //   RENDER
  // ════════════════════════════════════════════════════════════════════════
  if (loading) return (
    <div className="loading-screen">
      <div className="spinner" />
      <span className="loading-text">Loading Admin Panel…</span>
    </div>
  );

  const currentStageIdx = selectedReq ? STAGES.indexOf(selectedReq.status) : 0;

  const NAV = [
    { section: "Overview",  items: [
      { id: "dashboard",  icon: "◈", label: "Dashboard" },
      { id: "analytics",  icon: "∿", label: "Analytics" },
    ]},
    { section: "Listings", items: [
      { id: "properties", icon: "⌂", label: "Properties", badge: properties.length },
      { id: "requests",   icon: "◎", label: "Requests",   badge: requests.filter(r => r.status !== "feedback").length || null },
      { id: "visits",     icon: "◷", label: "Visits",     badge: visits.length || null },
    ]},
    { section: "Users", items: [
      { id: "users",      icon: "◉", label: "Users",      badge: users.length },
      { id: "agents",     icon: "◌", label: "Agents",     badge: agents.length },
    ]},
    { section: "Commerce", items: [
      { id: "wishlist",   icon: "♡", label: "Wishlist",   badge: wishlists.length || null },
      { id: "cart",       icon: "⊠", label: "Cart",       badge: carts.length || null },
    ]},
  ];

  return (
    <div className="admin-shell">
      <ToastStack toasts={toasts} remove={id => setToasts(t => t.filter(x => x.id !== id))} />
      <ConfirmDialog
        open={confirm.open}
        message={confirm.msg}
        onConfirm={confirm.onConfirm}
        onCancel={() => setConfirm({ open: false })}
      />

      {/* ─── SIDEBAR ────────────────────────────────────────────────── */}
      <aside className={`sidebar ${sidebarOpen ? "" : "collapsed"}`}>
        <div className="sidebar-brand">
          <div className="brand-icon">⌂</div>
          {sidebarOpen && (
            <div className="brand-text">
              <div className="brand-name">Persist</div>
              <div className="brand-sub">Real Estate Admin</div>
            </div>
          )}
          <button className="sidebar-toggle" onClick={() => setSidebarOpen(s => !s)}>
            {sidebarOpen ? "‹" : "›"}
          </button>
        </div>

        <nav className="sidebar-nav">
          {NAV.map(({ section, items }) => (
            <div className="nav-section" key={section}>
              <div className="nav-section-label">{section}</div>
              {items.map(item => (
                <button
                  key={item.id}
                  className={`nav-item ${activeTab === item.id ? "active" : ""}`}
                  onClick={() => setActiveTab(item.id)}
                >
                  <span className="nav-icon">{item.icon}</span>
                  <span className="nav-label">{item.label}</span>
                  {item.badge ? <span className="nav-badge">{item.badge}</span> : null}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="nav-item">
            <span className="nav-icon">⚙</span>
            <span className="nav-label">Settings</span>
          </div>
        </div>
      </aside>

      {/* ─── MAIN ───────────────────────────────────────────────────── */}
      <main className={`admin-main ${sidebarOpen ? "" : "sidebar-collapsed"}`}>
        {/* Topbar */}
        <header className="topbar">
          <div>
            <div className="topbar-title">{activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}</div>
          </div>
          <div className="topbar-actions">
            <div className="topbar-search">
              <span className="search-icon">⌕</span>
              <input placeholder="Quick search…" />
            </div>
            <button className="icon-btn"><span>🔔</span><span className="dot" /></button>
            <button className="icon-btn" onClick={fetchAll} title="Refresh">↻</button>
            <button className="avatar-btn">A</button>
          </div>
        </header>

        <div className="page-content">

          {/* ══════════ DASHBOARD ══════════════════════════════════════ */}
          {activeTab === "dashboard" && (
            <>
              <div className="section-header">
                <div>
                  <div className="section-title">Welcome back, Admin</div>
                  <div className="section-meta">Here's what's happening today · {new Date().toDateString()}</div>
                </div>
                <div className="section-actions">
                  <button className="btn btn-primary" onClick={openAddProp}>+ Add Property</button>
                </div>
              </div>

              {/* Stats */}
              <div className="stats-grid">
                {[
                  { label: "Total Requests",  value: stats.totalRequests,              sub: `${stats.activeRequests} active`,              icon: "◎", color: "gold",   trend: "+12%", up: true  },
                  { label: "Properties",      value: stats.totalProps,                 sub: "in inventory",                                 icon: "⌂", color: "blue",   trend: "+3",   up: true  },
                  { label: "Registered Users",value: stats.totalUsers,                 sub: "all roles",                                    icon: "◉", color: "green",  trend: "+5",   up: true  },
                  { label: "Active Agents",   value: stats.totalAgents,                sub: "available",                                    icon: "◌", color: "purple", trend: "0",    up: null  },
                  { label: "Portfolio Value", value: fmt(stats.portfolioVal),           sub: "total listing value",                          icon: "₹", color: "gold",   trend: "+8%",  up: true  },
                  { label: "Cart Items",      value: stats.cartCount,                  sub: `${fmt(stats.cartVal)} value`,                  icon: "⊠", color: "cyan",   trend: `+${stats.cartCount}`, up: true  },
                  { label: "Wishlisted",      value: stats.wishlistCount,              sub: `${fmt(stats.wishVal)} value`,                  icon: "♡", color: "red",    trend: `+${stats.wishlistCount}`, up: true  },
                  { label: "Visit Requests",  value: stats.visitCount,                 sub: "scheduled visits",                             icon: "◷", color: "amber",  trend: `${stats.visitCount}`, up: true  },
                ].map((s, i) => (
                  <div key={i} className={`stat-card ${s.color}`}>
                    <div className="stat-top">
                      <div className="stat-icon-wrap">{s.icon}</div>
                      {s.up !== null && (
                        <div className={`stat-trend ${s.up ? "up" : "down"}`}>
                          {s.up ? "↑" : "↓"} {s.trend}
                        </div>
                      )}
                    </div>
                    <div>
                      <div className="stat-value">{s.value}</div>
                      <div className="stat-name">{s.label}</div>
                      <div className="stat-label">{s.sub}</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Lifecycle */}
              <div className="lifecycle-wrap">
                <div className="section-header" style={{ marginBottom: 16 }}>
                  <div className="section-title" style={{ fontSize: 16 }}>Inquiry Lifecycle Tracker</div>
                </div>
                <div className="lifecycle-select-row">
                  <select className="filter-select" style={{ flex: 1, maxWidth: 360 }}
                    value={selectedReq?.id || ""}
                    onChange={e => {
                      const r = requests.find(x => x.id === Number(e.target.value));
                      setSelectedReq(r || null);
                      setSelectedAgent("");
                    }}>
                    <option value="">— Select an inquiry —</option>
                    {requests.map(r => (
                      <option key={r.id} value={r.id}>{r.user_account_name} · {r.title}</option>
                    ))}
                  </select>
                  {selectedReq?.status === "admin_assigns" && (
                    <select className="filter-select"
                      value={selectedAgent}
                      onChange={e => setSelectedAgent(e.target.value)}>
                      <option value="">— Assign Agent —</option>
                      {agents.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                    </select>
                  )}
                  {selectedReq && (
                    <button className="btn btn-primary" onClick={updateRequest}>
                      Advance Stage →
                    </button>
                  )}
                </div>

                {selectedReq ? (
                  <div className="lifecycle-stages">
                    {STAGE_LABELS.map((name, i) => (
                      <div key={i} className={`stage-item ${i < currentStageIdx ? "done" : i === currentStageIdx ? "active" : ""}`}>
                        <div className="stage-num">{i < currentStageIdx ? "✓" : i + 1}</div>
                        <div className="stage-name">{name}</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state" style={{ padding: "32px 0" }}>
                    <span className="empty-icon">◎</span>
                    <span className="empty-text">Select a request to track its lifecycle</span>
                  </div>
                )}
              </div>
            </>
          )}

          {/* ══════════ ANALYTICS ═════════════════════════════════════ */}
          {activeTab === "analytics" && (
            <>
              <div className="section-header">
                <div>
                  <div className="section-title">Analytics Overview</div>
                  <div className="section-meta">Property & user distribution insights</div>
                </div>
                <button className="btn btn-secondary"
                  onClick={() => exportCSV(properties, [{key:"title",label:"Title"},{key:"location",label:"Location"},{key:"price",label:"Price"},{key:"purpose",label:"Purpose"},{key:"type",label:"Type"}], "properties.csv")}>
                  ↓ Export Properties CSV
                </button>
              </div>

              <div className="analytics-grid">
                <div className="chart-card">
                  <div className="chart-title">Properties by Location <span className="chart-sub">{properties.length} total</span></div>
                  <BarChart data={locationData} color="var(--gold)" />
                </div>

                <div className="chart-card">
                  <div className="chart-title">Properties by Type <span className="chart-sub">{typeData.length} types</span></div>
                  <DonutChart segments={typeData.map((d, i) => ({ ...d, color: CHART_COLORS[i % CHART_COLORS.length] }))} />
                </div>

                <div className="chart-card">
                  <div className="chart-title">Buy vs Rent Distribution</div>
                  <DonutChart segments={[
                    { label: "Buy",  value: properties.filter(p => p.purpose === "buy").length,  color: "var(--gold)" },
                    { label: "Rent", value: properties.filter(p => p.purpose === "rent").length, color: "var(--blue)" },
                  ]} />
                </div>

                <div className="chart-card">
                  <div className="chart-title">User Roles</div>
                  <DonutChart segments={[
                    { label: "Buyer",  value: users.filter(u => u.role === "buyer").length,  color: "var(--blue)"   },
                    { label: "Seller", value: users.filter(u => u.role === "seller").length, color: "var(--green)"  },
                    { label: "Agent",  value: users.filter(u => u.role === "agent").length,  color: "var(--purple)" },
                    { label: "Admin",  value: users.filter(u => u.role === "admin").length,  color: "var(--gold)"   },
                  ].filter(s => s.value > 0)} />
                </div>
              </div>

              {/* Summary table */}
              <div className="table-wrap">
                <div className="table-toolbar">
                  <div className="section-title" style={{ fontSize: 15 }}>Key Metrics Summary</div>
                </div>
                <table>
                  <tbody>
                    {[
                      ["Total Properties Listed", stats.totalProps],
                      ["Properties for Sale", properties.filter(p => p.purpose === "buy").length],
                      ["Properties for Rent", properties.filter(p => p.purpose === "rent").length],
                      ["Featured Properties", properties.filter(p => p.featured).length],
                      ["Total Portfolio Value", fmt(stats.portfolioVal)],
                      ["Total Registered Users", stats.totalUsers],
                      ["Active Inquiries", stats.activeRequests],
                      ["Visit Requests Pending", stats.visitCount],
                      ["Items in Wishlists", stats.wishlistCount],
                      ["Items in Carts", stats.cartCount],
                    ].map(([k, v]) => (
                      <tr key={k}>
                        <td className="td-name">{k}</td>
                        <td style={{ textAlign: "right", color: "var(--gold)", fontFamily: "var(--font-mono)" }}>{v}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* ══════════ PROPERTIES ════════════════════════════════════ */}
          {activeTab === "properties" && (
            <>
              <div className="section-header">
                <div>
                  <div className="section-title">Property Listings</div>
                  <div className="section-meta">{filteredProps.length} of {properties.length} properties</div>
                </div>
                <div className="section-actions">
                  <button className="btn btn-secondary"
                    onClick={() => exportCSV(properties, [{key:"title",label:"Title"},{key:"location",label:"Location"},{key:"price",label:"Price"},{key:"type",label:"Type"},{key:"purpose",label:"Purpose"}], "properties.csv")}>
                    ↓ Export
                  </button>
                  <button className="btn btn-primary" onClick={openAddProp}>+ Add Property</button>
                </div>
              </div>

              {/* Filters */}
              <div className="table-toolbar" style={{ background: "var(--bg-card)", borderRadius: "var(--radius-lg)", border: "1px solid var(--border)", marginBottom: 20, padding: "14px 16px" }}>
                <div className="table-filters">
                  <input className="filter-input" placeholder="🔍 Search title or location…"
                    value={propSearch} onChange={e => setPropSearch(e.target.value)} style={{ flex: 1 }} />
                  <select className="filter-select" value={propLoc} onChange={e => setPropLoc(e.target.value)}>
                    <option value="">All Locations</option>
                    {[...new Set(properties.map(p => p.location))].filter(Boolean).map(l =>
                      <option key={l} value={l}>{l}</option>)}
                  </select>
                  <select className="filter-select" value={propPurpose} onChange={e => setPropPurpose(e.target.value)}>
                    <option value="">Buy & Rent</option>
                    <option value="buy">For Sale</option>
                    <option value="rent">For Rent</option>
                  </select>
                  <select className="filter-select" value={propSort} onChange={e => setPropSort(e.target.value)}>
                    <option value="recent">Newest First</option>
                    <option value="price-low">Price: Low → High</option>
                    <option value="price-high">Price: High → Low</option>
                  </select>
                </div>
              </div>

              {propPag.slice.length === 0 ? (
                <div className="empty-state"><span className="empty-icon">⌂</span><span className="empty-text">No properties found</span></div>
              ) : (
                <div className="properties-grid">
                  {propPag.slice.map(prop => (
                    <div key={prop.id} className="property-card">
                      <div className="property-img">
                        <span>{prop.type === "Villas" ? "🏡" : prop.type === "Commercial" ? "🏢" : prop.type?.includes("Farm") ? "🌾" : "🏠"}</span>
                        <div className="property-img-gradient" />
                        <div className="property-badges">
                          <span className={`badge ${prop.purpose === "buy" ? "badge-gold" : "badge-blue"}`}>
                            {prop.purpose === "buy" ? "FOR SALE" : "FOR RENT"}
                          </span>
                          {prop.featured ? <span className="badge badge-amber">⭐ FEATURED</span> : null}
                        </div>
                        <button className={`property-featured-btn ${prop.featured ? "featured" : ""}`}
                          onClick={() => toggleFeatured(prop)} title={prop.featured ? "Unfeature" : "Feature"}>
                          {prop.featured ? "★" : "☆"}
                        </button>
                      </div>
                      <div className="property-info">
                        <div className="property-title">{prop.title}</div>
                        <div className="property-location">📍 {prop.location}</div>
                        <div className="property-price">{fmt(prop.price)}</div>
                        <div className="property-meta">
                          <span className="property-meta-item">🏷 {prop.type}</span>
                          <span className="property-meta-item">🆔 #{prop.id}</span>
                        </div>
                        <div className="property-card-actions">
                          <button className="btn btn-ghost btn-sm" onClick={() => setPropDetail({ open: true, data: prop })}>View</button>
                          <button className="btn btn-secondary btn-sm" onClick={() => openEditProp(prop)}>✎ Edit</button>
                          <button className="btn btn-danger btn-sm" onClick={() => deleteProp(prop.id)}>🗑</button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div style={{ marginTop: 12 }}>
                <PaginationBar page={propPag.page} totalPages={propPag.totalPages} setPage={propPag.setPage} total={propPag.total} perPage={9} />
              </div>
            </>
          )}

          {/* ══════════ REQUESTS ══════════════════════════════════════ */}
          {activeTab === "requests" && (
            <>
              <div className="section-header">
                <div>
                  <div className="section-title">All Inquiries</div>
                  <div className="section-meta">{requests.length} total · {requests.filter(r => r.status !== "feedback").length} active</div>
                </div>
                <div className="section-actions">
                  <button className="btn btn-secondary"
                    onClick={() => exportCSV(requests, [{key:"user_account_name",label:"Client"},{key:"title",label:"Property"},{key:"status",label:"Status"},{key:"created_at",label:"Date"}], "requests.csv")}>
                    ↓ Export
                  </button>
                </div>
              </div>

              <div className="table-wrap">
                <div className="table-toolbar">
                  <input className="filter-input" placeholder="Search by client or property…"
                    value={reqSearch} onChange={e => setReqSearch(e.target.value)} />
                </div>
                <table>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Client</th>
                      <th>Property</th>
                      <th>Current Stage</th>
                      <th>Date</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reqPag.slice.length === 0 ? (
                      <tr><td colSpan={6}><div className="empty-state"><span>◎</span><span className="empty-text">No requests</span></div></td></tr>
                    ) : reqPag.slice.map(req => {
                      const idx = STAGES.indexOf(req.status);
                      const badgeCls = idx === 0 ? "badge-red" : idx === STAGES.length - 1 ? "badge-green" : "badge-amber";
                      return (
                        <tr key={req.id}>
                          <td className="td-mono">#{req.id}</td>
                          <td className="td-name">{req.user_account_name}</td>
                          <td>{req.title || "—"}</td>
                          <td><span className={`badge ${badgeCls}`}>{STAGE_LABELS[idx] || req.status}</span></td>
                          <td>{fmtDate(req.created_at)}</td>
                          <td>
                            <div className="table-actions">
                              <button className="action-btn view" title="View details"
                                onClick={() => setReqDetail({ open: true, data: req })}>👁</button>
                              <button className="action-btn edit" title="Track in dashboard"
                                onClick={() => { setSelectedReq(req); setActiveTab("dashboard"); }}>⟳</button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <PaginationBar page={reqPag.page} totalPages={reqPag.totalPages} setPage={reqPag.setPage} total={reqPag.total} perPage={10} />
              </div>
            </>
          )}

          {/* ══════════ USERS ══════════════════════════════════════════ */}
          {activeTab === "users" && (
            <>
              <div className="section-header">
                <div>
                  <div className="section-title">User Directory</div>
                  <div className="section-meta">{users.length} registered users</div>
                </div>
                <div className="section-actions">
                  <button className="btn btn-secondary"
                    onClick={() => exportCSV(users, [{key:"name",label:"Name"},{key:"email",label:"Email"},{key:"phone",label:"Phone"},{key:"role",label:"Role"},{key:"created_at",label:"Joined"}], "users.csv")}>
                    ↓ Export
                  </button>
                  <button className="btn btn-primary" onClick={openAddUser}>+ Add User</button>
                </div>
              </div>

              <div className="table-wrap">
                <div className="table-toolbar">
                  <input className="filter-input" placeholder="Search by name or email…"
                    value={userSearch} onChange={e => setUserSearch(e.target.value)} />
                  <select className="filter-select" value="" onChange={e => setUserSearch(e.target.value)}>
                    <option value="">All Roles</option>
                    {["admin","buyer","seller","agent"].map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <table>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Phone</th>
                      <th>Role</th>
                      <th>Joined</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {userPag.slice.length === 0 ? (
                      <tr><td colSpan={7}><div className="empty-state"><span>◉</span><span className="empty-text">No users found</span></div></td></tr>
                    ) : userPag.slice.map(u => (
                      <tr key={u.id}>
                        <td className="td-mono">#{u.id}</td>
                        <td className="td-name">{u.name}</td>
                        <td>{u.email}</td>
                        <td>{u.phone}</td>
                        <td><span className={`badge ${ROLE_BADGE[u.role] || "badge-gray"}`}>{u.role}</span></td>
                        <td>{fmtDate(u.created_at)}</td>
                        <td>
                          <div className="table-actions">
                            <button className="action-btn edit" title="Edit" onClick={() => openEditUser(u)}>✎</button>
                            <button className="action-btn delete" title="Delete" onClick={() => deleteUser(u.id)}>🗑</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <PaginationBar page={userPag.page} totalPages={userPag.totalPages} setPage={userPag.setPage} total={userPag.total} perPage={10} />
              </div>
            </>
          )}

          {/* ══════════ AGENTS ════════════════════════════════════════ */}
          {activeTab === "agents" && (
            <>
              <div className="section-header">
                <div>
                  <div className="section-title">Agent Management</div>
                  <div className="section-meta">{agents.length} agents registered</div>
                </div>
                <div className="section-actions">
                  <button className="btn btn-primary" onClick={openAddAgent}>+ Add Agent</button>
                </div>
              </div>

              <div className="table-toolbar" style={{ background: "var(--bg-card)", borderRadius: "var(--radius-lg)", border: "1px solid var(--border)", marginBottom: 20, padding: "14px 16px" }}>
                <input className="filter-input" placeholder="Search agents…"
                  value={agentSearch} onChange={e => setAgentSearch(e.target.value)} />
              </div>

              {filteredAgents.length === 0 ? (
                <div className="empty-state"><span className="empty-icon">◌</span><span className="empty-text">No agents found</span></div>
              ) : (
                <div className="agents-grid">
                  {filteredAgents.map(agent => (
                    <div key={agent.id} className="agent-card">
                      <div className="agent-avatar">👤</div>
                      <div className="agent-name">{agent.name}</div>
                      <div className="agent-email">✉ {agent.email}</div>
                      <div className="agent-phone">☎ {agent.phone || "—"}</div>
                      <div className="agent-stats">
                        <div className="agent-stat">
                          <div className="agent-stat-val">{requests.filter(r => r.agent_id === agent.id).length}</div>
                          <div className="agent-stat-key">Cases</div>
                        </div>
                        <div className="agent-stat">
                          <div className="agent-stat-val">{requests.filter(r => r.agent_id === agent.id && r.status === "feedback").length}</div>
                          <div className="agent-stat-key">Closed</div>
                        </div>
                      </div>
                      <div className="agent-card-actions">
                        <button className="btn btn-secondary btn-sm" onClick={() => openEditAgent(agent)}>✎ Edit</button>
                        <button className="btn btn-danger btn-sm" onClick={() => deleteAgent(agent.id)}>🗑 Remove</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* ══════════ WISHLIST ══════════════════════════════════════ */}
          {activeTab === "wishlist" && (
            <>
              <div className="section-header">
                <div>
                  <div className="section-title">Client Wishlists</div>
                  <div className="section-meta">{wishlists.length} items · {fmt(stats.wishVal)} total value</div>
                </div>
                <button className="btn btn-secondary"
                  onClick={() => exportCSV(wishlists, [{key:"client_name",label:"Client"},{key:"title",label:"Property"},{key:"location",label:"Location"},{key:"price",label:"Price"},{key:"created_at",label:"Date"}], "wishlists.csv")}>
                  ↓ Export
                </button>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>#</th><th>Client</th><th>Property</th><th>Location</th><th>Price</th><th>Date Added</th><th>Action</th></tr>
                  </thead>
                  <tbody>
                    {wlPag.slice.length === 0 ? (
                      <tr><td colSpan={7}><div className="empty-state"><span>♡</span><span className="empty-text">No wishlist items</span></div></td></tr>
                    ) : wlPag.slice.map(item => (
                      <tr key={item.id || item.wishlist_id}>
                        <td className="td-mono">#{item.id || item.wishlist_id}</td>
                        <td className="td-name">{item.client_name}</td>
                        <td>{item.title}</td>
                        <td>{item.location}</td>
                        <td style={{ color: "var(--gold)", fontFamily: "var(--font-mono)" }}>{fmt(item.price)}</td>
                        <td>{fmtDate(item.created_at)}</td>
                        <td>
                          <button className="action-btn delete" title="Remove" onClick={() => deleteWishlist(item.id || item.wishlist_id)}>🗑</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <PaginationBar page={wlPag.page} totalPages={wlPag.totalPages} setPage={wlPag.setPage} total={wlPag.total} perPage={10} />
              </div>
            </>
          )}

          {/* ══════════ CART ══════════════════════════════════════════ */}
          {activeTab === "cart" && (
            <>
              <div className="section-header">
                <div>
                  <div className="section-title">Active Carts</div>
                  <div className="section-meta">{carts.length} items · {fmt(stats.cartVal)} total value</div>
                </div>
                <button className="btn btn-secondary"
                  onClick={() => exportCSV(carts, [{key:"client_name",label:"Client"},{key:"title",label:"Property"},{key:"price",label:"Price"},{key:"created_at",label:"Date"}], "carts.csv")}>
                  ↓ Export
                </button>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>#</th><th>Client</th><th>Property</th><th>Price</th><th>Date Added</th><th>Action</th></tr>
                  </thead>
                  <tbody>
                    {cartPag.slice.length === 0 ? (
                      <tr><td colSpan={6}><div className="empty-state"><span>⊠</span><span className="empty-text">No cart items</span></div></td></tr>
                    ) : cartPag.slice.map(item => (
                      <tr key={item.id || item.cart_id}>
                        <td className="td-mono">#{item.id || item.cart_id}</td>
                        <td className="td-name">{item.client_name}</td>
                        <td>{item.title}</td>
                        <td style={{ color: "var(--gold)", fontFamily: "var(--font-mono)" }}>{fmt(item.price)}</td>
                        <td>{fmtDate(item.created_at)}</td>
                        <td>
                          <button className="action-btn delete" title="Remove" onClick={() => deleteCart(item.id || item.cart_id)}>🗑</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <PaginationBar page={cartPag.page} totalPages={cartPag.totalPages} setPage={cartPag.setPage} total={cartPag.total} perPage={10} />
              </div>
            </>
          )}

          {/* ══════════ VISITS ════════════════════════════════════════ */}
          {activeTab === "visits" && (
            <>
              <div className="section-header">
                <div>
                  <div className="section-title">Property Visit Requests</div>
                  <div className="section-meta">{visits.length} requests pending</div>
                </div>
                <button className="btn btn-secondary"
                  onClick={() => exportCSV(visits, [{key:"name",label:"Name"},{key:"phone",label:"Phone"},{key:"visit_date",label:"Visit Date"},{key:"property_ids",label:"Properties"},{key:"message",label:"Message"}], "visits.csv")}>
                  ↓ Export
                </button>
              </div>

              <div className="table-toolbar" style={{ background: "var(--bg-card)", borderRadius: "var(--radius-lg)", border: "1px solid var(--border)", marginBottom: 20, padding: "14px 16px" }}>
                <input className="filter-input" placeholder="Search visits…"
                  value={visitSearch} onChange={e => setVisitSearch(e.target.value)} />
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>#</th><th>Client</th><th>Phone</th><th>Visit Date</th><th>Properties</th><th>Message</th><th>Actions</th></tr>
                  </thead>
                  <tbody>
                    {visitPag.slice.length === 0 ? (
                      <tr><td colSpan={7}><div className="empty-state"><span>◷</span><span className="empty-text">No visit requests</span></div></td></tr>
                    ) : visitPag.slice.map(v => (
                      <tr key={v.id}>
                        <td className="td-mono">#{v.id}</td>
                        <td className="td-name">{v.name}</td>
                        <td>{v.phone}</td>
                        <td>
                          <span className="badge badge-blue">{fmtDate(v.visit_date)}</span>
                        </td>
                        <td>{v.property_ids}</td>
                        <td style={{ maxWidth: 200 }}><span className="truncate" style={{ display: "block" }}>{v.message}</span></td>
                        <td>
                          <div className="table-actions">
                            <button className="action-btn delete" title="Delete" onClick={() => deleteVisit(v.id)}>🗑</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <PaginationBar page={visitPag.page} totalPages={visitPag.totalPages} setPage={visitPag.setPage} total={visitPag.total} perPage={10} />
              </div>
            </>
          )}

        </div>{/* /page-content */}
      </main>
 <RealTimeChat /> 
      {/* ══════════════════════════════════════════════════════════════════
          MODALS
      ══════════════════════════════════════════════════════════════════ */}

      {/* Property Add/Edit */}
      <Modal
        open={propModal.open}
        title={propModal.mode === "add" ? "Add New Property" : "Edit Property"}
        onClose={() => setPropModal({ open: false })}
        maxWidth={600}
      >
        <div className="modal-body">
          <div className="form-grid form-grid-2">
            <div className="form-group" style={{ gridColumn: "span 2" }}>
              <label className="form-label">Property Title *</label>
              <input className="form-input" placeholder="e.g. Luxury Villa in Surat"
                value={propModal.data?.title || ""}
                onChange={e => setPropModal(m => ({ ...m, data: { ...m.data, title: e.target.value } }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Price (₹) *</label>
              <input className="form-input" type="number" placeholder="e.g. 5000000"
                value={propModal.data?.price || ""}
                onChange={e => setPropModal(m => ({ ...m, data: { ...m.data, price: e.target.value } }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Location *</label>
              <input className="form-input" placeholder="e.g. Surat, Gujarat"
                value={propModal.data?.location || ""}
                onChange={e => setPropModal(m => ({ ...m, data: { ...m.data, location: e.target.value } }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Property Type</label>
              <select className="form-select"
                value={propModal.data?.type || ""}
                onChange={e => setPropModal(m => ({ ...m, data: { ...m.data, type: e.target.value } }))}>
                <option value="">Select type</option>
                {["Villas","Flats","Houses","Commercial","Farm Houses","Plots"].map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Purpose</label>
              <select className="form-select"
                value={propModal.data?.purpose || "buy"}
                onChange={e => setPropModal(m => ({ ...m, data: { ...m.data, purpose: e.target.value } }))}>
                <option value="buy">For Sale</option>
                <option value="rent">For Rent</option>
              </select>
            </div>
            <div className="form-group" style={{ gridColumn: "span 2" }}>
              <label className="form-label">Image Filename</label>
              <input className="form-input" placeholder="e.g. house1.jpg"
                value={propModal.data?.image || ""}
                onChange={e => setPropModal(m => ({ ...m, data: { ...m.data, image: e.target.value } }))} />
            </div>
            <div className="form-group">
              <label className="toggle-wrap">
                <button
                  className={`toggle ${propModal.data?.featured ? "on" : ""}`}
                  onClick={() => setPropModal(m => ({ ...m, data: { ...m.data, featured: !m.data.featured } }))}
                />
                <span className="toggle-label">Mark as Featured</span>
              </label>
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={() => setPropModal({ open: false })}>Cancel</button>
          <button className="btn btn-primary" onClick={saveProp}>
            {propModal.mode === "add" ? "Add Property" : "Save Changes"}
          </button>
        </div>
      </Modal>

      {/* Property Detail View */}
      <Modal
        open={propDetail.open}
        title="Property Details"
        onClose={() => setPropDetail({ open: false })}
        maxWidth={500}
      >
        {propDetail.data && (
          <>
            <div className="modal-body">
              <div style={{ textAlign: "center", marginBottom: 20, fontSize: 56 }}>
                {propDetail.data.type === "Villas" ? "🏡" : propDetail.data.type === "Commercial" ? "🏢" : "🏠"}
              </div>
              <div className="detail-grid">
                {[
                  ["Title",    propDetail.data.title],
                  ["Location", propDetail.data.location],
                  ["Price",    fmt(propDetail.data.price)],
                  ["Type",     propDetail.data.type],
                  ["Purpose",  propDetail.data.purpose === "buy" ? "For Sale" : "For Rent"],
                  ["Featured", propDetail.data.featured ? "Yes ⭐" : "No"],
                  ["Added",    fmtDate(propDetail.data.created_at)],
                  ["ID",       `#${propDetail.data.id}`],
                ].map(([k, v]) => (
                  <div className="detail-item" key={k}>
                    <span className="detail-key">{k}</span>
                    <span className="detail-val">{v}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setPropDetail({ open: false })}>Close</button>
              <button className="btn btn-secondary" onClick={() => { setPropDetail({ open: false }); openEditProp(propDetail.data); }}>✎ Edit</button>
              <button className="btn btn-danger" onClick={() => { setPropDetail({ open: false }); deleteProp(propDetail.data.id); }}>🗑 Delete</button>
            </div>
          </>
        )}
      </Modal>

      {/* User Add/Edit */}
      <Modal
        open={userModal.open}
        title={userModal.mode === "add" ? "Add New User" : "Edit User"}
        onClose={() => setUserModal({ open: false })}
        maxWidth={500}
      >
        <div className="modal-body">
          <div className="form-grid form-grid-2">
            <div className="form-group">
              <label className="form-label">Full Name *</label>
              <input className="form-input" placeholder="John Doe"
                value={userModal.data?.name || ""}
                onChange={e => setUserModal(m => ({ ...m, data: { ...m.data, name: e.target.value } }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Email Address *</label>
              <input className="form-input" type="email" placeholder="john@example.com"
                value={userModal.data?.email || ""}
                onChange={e => setUserModal(m => ({ ...m, data: { ...m.data, email: e.target.value } }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input className="form-input" placeholder="+91 98765 43210"
                value={userModal.data?.phone || ""}
                onChange={e => setUserModal(m => ({ ...m, data: { ...m.data, phone: e.target.value } }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Role</label>
              <select className="form-select"
                value={userModal.data?.role || "buyer"}
                onChange={e => setUserModal(m => ({ ...m, data: { ...m.data, role: e.target.value } }))}>
                <option value="buyer">Buyer</option>
                <option value="seller">Seller</option>
                <option value="agent">Agent</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            {userModal.mode === "add" && (
              <div className="form-group" style={{ gridColumn: "span 2" }}>
                <label className="form-label">Password</label>
                <input className="form-input" type="password" placeholder="Enter password"
                  value={userModal.data?.password || ""}
                  onChange={e => setUserModal(m => ({ ...m, data: { ...m.data, password: e.target.value } }))} />
              </div>
            )}
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={() => setUserModal({ open: false })}>Cancel</button>
          <button className="btn btn-primary" onClick={saveUser}>
            {userModal.mode === "add" ? "Create User" : "Save Changes"}
          </button>
        </div>
      </Modal>

      {/* Agent Add/Edit */}
      <Modal
        open={agentModal.open}
        title={agentModal.mode === "add" ? "Add New Agent" : "Edit Agent"}
        onClose={() => setAgentModal({ open: false })}
        maxWidth={440}
      >
        <div className="modal-body">
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Full Name *</label>
              <input className="form-input" placeholder="Agent name"
                value={agentModal.data?.name || ""}
                onChange={e => setAgentModal(m => ({ ...m, data: { ...m.data, name: e.target.value } }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Email *</label>
              <input className="form-input" type="email" placeholder="agent@example.com"
                value={agentModal.data?.email || ""}
                onChange={e => setAgentModal(m => ({ ...m, data: { ...m.data, email: e.target.value } }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Phone</label>
              <input className="form-input" placeholder="Phone number"
                value={agentModal.data?.phone || ""}
                onChange={e => setAgentModal(m => ({ ...m, data: { ...m.data, phone: e.target.value } }))} />
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={() => setAgentModal({ open: false })}>Cancel</button>
          <button className="btn btn-primary" onClick={saveAgent}>
            {agentModal.mode === "add" ? "Add Agent" : "Save Changes"}
          </button>
        </div>
      </Modal>

      {/* Request Detail */}
      <Modal open={reqDetail.open} title="Request Details" onClose={() => setReqDetail({ open: false })} maxWidth={480}>
        {reqDetail.data && (
          <>
            <div className="modal-body">
              <div className="detail-grid">
                {[
                  ["Client",   reqDetail.data.user_account_name],
                  ["Property", reqDetail.data.title],
                  ["Status",   STAGE_LABELS[STAGES.indexOf(reqDetail.data.status)] || reqDetail.data.status],
                  ["Date",     fmtDate(reqDetail.data.created_at)],
                  ["Agent ID", reqDetail.data.agent_id || "Not assigned"],
                  ["ID",       `#${reqDetail.data.id}`],
                ].map(([k, v]) => (
                  <div className="detail-item" key={k}>
                    <span className="detail-key">{k}</span>
                    <span className="detail-val">{v}</span>
                  </div>
                ))}
              </div>
              <div className="divider" />
              <div className="lifecycle-stages" style={{ gridTemplateColumns: "repeat(4, 1fr)" }}>
                {STAGE_LABELS.map((name, i) => {
                  const idx = STAGES.indexOf(reqDetail.data.status);
                  return (
                    <div key={i} className={`stage-item ${i < idx ? "done" : i === idx ? "active" : ""}`}>
                      <div className="stage-num">{i < idx ? "✓" : i + 1}</div>
                      <div className="stage-name">{name}</div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setReqDetail({ open: false })}>Close</button>
              <button className="btn btn-primary" onClick={() => { setReqDetail({ open: false }); setSelectedReq(reqDetail.data); setActiveTab("dashboard"); }}>
                Track in Dashboard
              </button>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}