import { useState, useEffect, useCallback, useRef } from "react";
import axios from "axios";

/* ══════════════════════════════════════════════════════════════
   Properties.jsx — Persist Real Estate · Luxury Dark Gold Theme
   Features:
   · Search by title / location
   · Filter: purpose (buy/rent), type, location, price range
   · Sort: price asc/desc, newest, featured
   · Grid / List view toggle
   · Wishlist & Cart integration (localStorage + API)
   · Skeleton loading, empty state, pagination
══════════════════════════════════════════════════════════════ */

/* ── helpers ── */
function fmtPrice(p) {
  if (!p && p !== 0) return "Price on Request";
  if (p >= 10000000) return `₹${(p / 10000000).toFixed(2)} Cr`;
  if (p >= 100000)   return `₹${(p / 100000).toFixed(2)} L`;
  return `₹${Number(p).toLocaleString("en-IN")}`;
}
const IMG = (name) =>
  name ? `http://localhost:5000/uploads/${name}`
       : "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=600&auto=format&fit=crop&q=70";

const TYPES     = ["All Types","Villas","Flats","Flates","Houses","Farm Houses","Commercial"];
const LOCATIONS = ["All Locations","New York","Los Angeles","Miami","Chicago","Surat","Gandhinager"];
const PURPOSES  = ["all","buy","rent"];
const SORT_OPTS = [
  { val:"newest",     label:"Newest First" },
  { val:"price_asc",  label:"Price: Low → High" },
  { val:"price_desc", label:"Price: High → Low" },
  { val:"featured",   label:"Featured First" },
];
const PER_PAGE  = 9;

/* ── amenity icons ── */
const AMENITY_ICON = {
  "Swimming Pool":"🏊","Gym":"🏋","Parking":"🚗","CCTV":"📷",
  "Lift":"🛗","Security":"🔒","Garden":"🌿","default":"✦",
};

export default function Properties({ wishlist = [], setWishlist, cart = [], setCart }) {
  const [properties,   setProperties]   = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [view,         setView]         = useState("grid");   // "grid" | "list"
  const [search,       setSearch]       = useState("");
  const [purpose,      setPurpose]      = useState("all");
  const [typeFilter,   setTypeFilter]   = useState("All Types");
  const [locFilter,    setLocFilter]    = useState("All Locations");
  const [priceMin,     setPriceMin]     = useState("");
  const [priceMax,     setPriceMax]     = useState("");
  const [sort,         setSort]         = useState("newest");
  const [page,         setPage]         = useState(1);
  const [filtersOpen,  setFiltersOpen]  = useState(false);
  const [toast,        setToast]        = useState(null);
  const user = (() => { try { return JSON.parse(localStorage.getItem("user")); } catch { return null; } })();
  const topRef = useRef(null);

  /* ── fetch ── */
  useEffect(() => {
    setLoading(true);
    axios.get("http://localhost:5000/properties")
      .then(r => setProperties(Array.isArray(r.data) ? r.data : []))
      .catch(() => setProperties([]))
      .finally(() => setLoading(false));
  }, []);

  /* ── toast ── */
  function showToast(msg, type = "success") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2800);
  }

  /* ── wishlist toggle ── */
  function toggleWishlist(prop) {
    if (!user) { window.location.href = "/login"; return; }
    const inList = wishlist.some(w => (w.property_id || w.id) === prop.id);
    if (inList) {
      axios.delete("http://localhost:5000/wishlist", { data: { user_id: user.id, property_id: prop.id } })
        .catch(() => {});
      setWishlist(w => w.filter(x => (x.property_id || x.id) !== prop.id));
      showToast("Removed from wishlist");
    } else {
      axios.post("http://localhost:5000/wishlist", { user_id: user.id, property_id: prop.id })
        .catch(() => {});
      setWishlist(w => [...w, { ...prop, property_id: prop.id }]);
      showToast("Added to wishlist ♡");
    }
  }

  /* ── cart toggle ── */
  function toggleCart(prop) {
    if (!user) { window.location.href = "/login"; return; }
    const inCart = cart.some(c => (c.property_id || c.id) === prop.id);
    if (inCart) {
      axios.delete("http://localhost:5000/cart", { data: { user_id: user.id, property_id: prop.id } })
        .catch(() => {});
      setCart(c => c.filter(x => (x.property_id || x.id) !== prop.id));
      showToast("Removed from cart");
    } else {
      axios.post("http://localhost:5000/cart", { user_id: user.id, property_id: prop.id })
        .catch(() => {});
      setCart(c => [...c, { ...prop, property_id: prop.id }]);
      showToast("Added to cart ◻");
    }
  }

  /* ── filter + sort ── */
  const filtered = properties
    .filter(p => {
      const q = search.toLowerCase();
      if (q && !p.title?.toLowerCase().includes(q) && !p.location?.toLowerCase().includes(q)) return false;
      if (purpose !== "all" && p.purpose !== purpose) return false;
      if (typeFilter !== "All Types" && p.type !== typeFilter) return false;
      if (locFilter  !== "All Locations" && p.location !== locFilter) return false;
      if (priceMin && p.price < Number(priceMin)) return false;
      if (priceMax && p.price > Number(priceMax)) return false;
      return true;
    })
    .sort((a, b) => {
      if (sort === "price_asc")  return (a.price||0) - (b.price||0);
      if (sort === "price_desc") return (b.price||0) - (a.price||0);
      if (sort === "featured")   return (b.featured||0) - (a.featured||0);
      return new Date(b.created_at) - new Date(a.created_at); // newest
    });

  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const paginated  = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  function resetFilters() {
    setSearch(""); setPurpose("all"); setTypeFilter("All Types");
    setLocFilter("All Locations"); setPriceMin(""); setPriceMax("");
    setSort("newest"); setPage(1);
  }

  function goPage(n) {
    setPage(n);
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const inWishlist = (id) => wishlist.some(w => (w.property_id || w.id) === id);
  const inCart     = (id) => cart.some(c => (c.property_id || c.id) === id);

  return (
    <>
      <style>{CSS}</style>

      {/* Toast */}
      {toast && (
        <div className={`pr-toast pr-toast--${toast.type}`}>
          <span>{toast.type === "success" ? "✓" : "✕"}</span> {toast.msg}
        </div>
      )}

      <div className="pr-props-page" ref={topRef}>

        {/* ══ HERO ══ */}
        <div className="pr-props-hero">
          <div className="pr-props-hero-bg" />
          <div className="pr-props-hero-grid" />
          <div className="pr-props-hero-content">
            <div className="pr-props-hero-tag">Explore Our Portfolio</div>
            <h1 className="pr-props-hero-h1">Find Your <em>Perfect</em> Property</h1>
            <p className="pr-props-hero-sub">Browse {properties.length}+ curated listings across India's finest locations</p>

            {/* Search bar */}
            <div className="pr-search-bar">
              <span className="pr-search-icon">⌕</span>
              <input
                className="pr-search-input"
                placeholder="Search by property name or location…"
                value={search}
                onChange={e => { setSearch(e.target.value); setPage(1); }}
              />
              {search && (
                <button className="pr-search-clear" onClick={() => setSearch("")}>✕</button>
              )}
            </div>

            {/* Purpose tabs */}
            <div className="pr-purpose-tabs">
              {PURPOSES.map(p => (
                <button
                  key={p}
                  className={`pr-purpose-tab${purpose === p ? " active" : ""}`}
                  onClick={() => { setPurpose(p); setPage(1); }}
                >
                  {p === "all" ? "All Properties" : p === "buy" ? "For Sale" : "For Rent"}
                </button>
              ))}
            </div>
          </div>

          {/* Floating stats */}
          <div className="pr-hero-stats">
            {[
              { val: properties.length,                          lbl: "Total" },
              { val: properties.filter(p => p.purpose==="buy").length,  lbl: "For Sale" },
              { val: properties.filter(p => p.purpose==="rent").length, lbl: "For Rent" },
              { val: properties.filter(p => p.featured).length,         lbl: "Featured" },
            ].map(s => (
              <div className="pr-hero-stat" key={s.lbl}>
                <div className="pr-hero-stat-val">{s.val}</div>
                <div className="pr-hero-stat-lbl">{s.lbl}</div>
              </div>
            ))}
          </div>
        </div>

        {/* ══ TOOLBAR ══ */}
        <div className="pr-toolbar">
          <div className="pr-toolbar-left">
            <span className="pr-results-count">
              {loading ? "Loading…" : `${filtered.length} Propert${filtered.length === 1 ? "y" : "ies"} Found`}
            </span>
            {(search || purpose !== "all" || typeFilter !== "All Types" || locFilter !== "All Locations" || priceMin || priceMax) && (
              <button className="pr-clear-btn" onClick={resetFilters}>✕ Clear All</button>
            )}
          </div>
          <div className="pr-toolbar-right">
            {/* Sort */}
            <div className="pr-select-wrap">
              <select className="pr-select" value={sort} onChange={e => { setSort(e.target.value); setPage(1); }}>
                {SORT_OPTS.map(o => <option key={o.val} value={o.val}>{o.label}</option>)}
              </select>
            </div>
            {/* Filter toggle */}
            <button className={`pr-filter-btn${filtersOpen ? " active" : ""}`} onClick={() => setFiltersOpen(o => !o)}>
              ⊟ Filters {filtersOpen ? "▲" : "▼"}
            </button>
            {/* View toggle */}
            <div className="pr-view-toggle">
              <button className={`pr-view-btn${view === "grid" ? " active" : ""}`} onClick={() => setView("grid")} title="Grid">⊞</button>
              <button className={`pr-view-btn${view === "list" ? " active" : ""}`} onClick={() => setView("list")} title="List">☰</button>
            </div>
          </div>
        </div>

        {/* ══ FILTER PANEL ══ */}
        <div className={`pr-filter-panel${filtersOpen ? " open" : ""}`}>
          <div className="pr-filter-inner">
            <div className="pr-filter-group">
              <label className="pr-filter-label">Property Type</label>
              <div className="pr-select-wrap">
                <select className="pr-select" value={typeFilter} onChange={e => { setTypeFilter(e.target.value); setPage(1); }}>
                  {TYPES.map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
            </div>
            <div className="pr-filter-group">
              <label className="pr-filter-label">Location</label>
              <div className="pr-select-wrap">
                <select className="pr-select" value={locFilter} onChange={e => { setLocFilter(e.target.value); setPage(1); }}>
                  {LOCATIONS.map(l => <option key={l}>{l}</option>)}
                </select>
              </div>
            </div>
            <div className="pr-filter-group">
              <label className="pr-filter-label">Min Price (₹)</label>
              <div className="pr-input-wrap">
                <input className="pr-filter-input" type="number" placeholder="e.g. 500000"
                  value={priceMin} onChange={e => { setPriceMin(e.target.value); setPage(1); }} />
              </div>
            </div>
            <div className="pr-filter-group">
              <label className="pr-filter-label">Max Price (₹)</label>
              <div className="pr-input-wrap">
                <input className="pr-filter-input" type="number" placeholder="e.g. 10000000"
                  value={priceMax} onChange={e => { setPriceMax(e.target.value); setPage(1); }} />
              </div>
            </div>
            <div className="pr-filter-group pr-filter-group--actions">
              <button className="pr-btn-gold" onClick={() => setFiltersOpen(false)}>Apply</button>
              <button className="pr-btn-outline" onClick={resetFilters}>Reset</button>
            </div>
          </div>
        </div>

        {/* ══ ACTIVE FILTERS ══ */}
        {(typeFilter !== "All Types" || locFilter !== "All Locations" || priceMin || priceMax) && (
          <div className="pr-active-filters">
            {typeFilter !== "All Types" && <Chip label={typeFilter} onRemove={() => setTypeFilter("All Types")} />}
            {locFilter !== "All Locations" && <Chip label={locFilter} onRemove={() => setLocFilter("All Locations")} />}
            {priceMin && <Chip label={`Min ₹${Number(priceMin).toLocaleString("en-IN")}`} onRemove={() => setPriceMin("")} />}
            {priceMax && <Chip label={`Max ₹${Number(priceMax).toLocaleString("en-IN")}`} onRemove={() => setPriceMax("")} />}
          </div>
        )}

        {/* ══ PROPERTY GRID / LIST ══ */}
        <div className="pr-props-wrap">
          {loading ? (
            <div className={`pr-props-grid${view === "list" ? " pr-props-list" : ""}`}>
              {Array(6).fill(0).map((_, i) => <SkeletonCard key={i} view={view} />)}
            </div>
          ) : paginated.length === 0 ? (
            <div className="pr-empty">
              <div className="pr-empty-icon">⌂</div>
              <div className="pr-empty-title">No properties found</div>
              <div className="pr-empty-sub">Try adjusting your search filters</div>
              <button className="pr-btn-gold" onClick={resetFilters}>Clear All Filters</button>
            </div>
          ) : (
            <div className={`pr-props-grid${view === "list" ? " pr-props-list" : ""}`}>
              {paginated.map(prop => (
                <PropCard
                  key={prop.id}
                  prop={prop}
                  view={view}
                  isWished={inWishlist(prop.id)}
                  isCarted={inCart(prop.id)}
                  onWishlist={() => toggleWishlist(prop)}
                  onCart={() => toggleCart(prop)}
                />
              ))}
            </div>
          )}
        </div>

        {/* ══ PAGINATION ══ */}
        {!loading && totalPages > 1 && (
          <div className="pr-pagination">
            <button className="pr-page-btn" onClick={() => goPage(page - 1)} disabled={page === 1}>← Prev</button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(n => (
              <button key={n} className={`pr-page-btn${page === n ? " active" : ""}`} onClick={() => goPage(n)}>{n}</button>
            ))}
            <button className="pr-page-btn" onClick={() => goPage(page + 1)} disabled={page === totalPages}>Next →</button>
          </div>
        )}

      </div>
    </>
  );
}

/* ══ PROPERTY CARD ══ */
function PropCard({ prop, view, isWished, isCarted, onWishlist, onCart }) {
  const [imgErr, setImgErr] = useState(false);
  if (view === "list") {
    return (
      <div className="pr-prop-card pr-prop-card--list">
        <div className="pr-card-img-wrap">
          <img className="pr-card-img" src={imgErr ? IMG() : IMG(prop.image)} alt={prop.title}
            onError={() => setImgErr(true)} />
          <div className={`pr-card-badge pr-card-badge--${prop.purpose}`}>
            {prop.purpose === "buy" ? "For Sale" : "For Rent"}
          </div>
          {prop.featured === 1 && <div className="pr-card-featured">★ Featured</div>}
        </div>
        <div className="pr-card-body">
          <div className="pr-card-type">{prop.type}</div>
          <h3 className="pr-card-title">{prop.title}</h3>
          <div className="pr-card-loc">📍 {prop.location}</div>
          <div className="pr-card-price">{fmtPrice(prop.price)}</div>
          <div className="pr-card-actions">
            <a href={`/property/${prop.id}`} className="pr-btn-gold-sm">View Details</a>
            <button className={`pr-icon-btn${isWished ? " active-wish" : ""}`} onClick={onWishlist} title="Wishlist">♡</button>
            <button className={`pr-icon-btn${isCarted ? " active-cart" : ""}`} onClick={onCart} title="Add to Cart">◻</button>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="pr-prop-card">
      <div className="pr-card-img-wrap">
        <img className="pr-card-img" src={imgErr ? IMG() : IMG(prop.image)} alt={prop.title}
          onError={() => setImgErr(true)} />
        <div className={`pr-card-badge pr-card-badge--${prop.purpose}`}>
          {prop.purpose === "buy" ? "For Sale" : "For Rent"}
        </div>
        {prop.featured === 1 && <div className="pr-card-featured">★ Featured</div>}
        <div className="pr-card-overlay">
          <a href={`/property/${prop.id}`} className="pr-overlay-btn">Quick View</a>
        </div>
      </div>
      <div className="pr-card-body">
        <div className="pr-card-top-row">
          <div className="pr-card-type">{prop.type}</div>
          <div className="pr-card-price">{fmtPrice(prop.price)}</div>
        </div>
        <h3 className="pr-card-title">{prop.title}</h3>
        <div className="pr-card-loc">📍 {prop.location}</div>
        <div className="pr-card-divider" />
        <div className="pr-card-actions">
          <a href={`/property/${prop.id}`} className="pr-btn-gold-sm">Details →</a>
          <div className="pr-card-icons">
            <button className={`pr-icon-btn${isWished ? " active-wish" : ""}`} onClick={onWishlist} title={isWished ? "Remove from Wishlist" : "Add to Wishlist"}>
              {isWished ? "♥" : "♡"}
            </button>
            <button className={`pr-icon-btn${isCarted ? " active-cart" : ""}`} onClick={onCart} title={isCarted ? "Remove from Cart" : "Add to Cart"}>
              {isCarted ? "◼" : "◻"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══ SKELETON ══ */
function SkeletonCard({ view }) {
  return (
    <div className={`pr-prop-card pr-skeleton${view === "list" ? " pr-prop-card--list" : ""}`}>
      <div className="pr-card-img-wrap pr-skel-img" />
      <div className="pr-card-body">
        <div className="pr-skel-line" style={{ width:"40%", height:10 }} />
        <div className="pr-skel-line" style={{ width:"85%", height:16, marginTop:8 }} />
        <div className="pr-skel-line" style={{ width:"55%", height:10, marginTop:6 }} />
        <div className="pr-skel-line" style={{ width:"35%", height:18, marginTop:12 }} />
      </div>
    </div>
  );
}

/* ══ FILTER CHIP ══ */
function Chip({ label, onRemove }) {
  return (
    <div className="pr-chip">
      {label}
      <button className="pr-chip-x" onClick={onRemove}>✕</button>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   CSS
══════════════════════════════════════════════════════════════ */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;1,400&family=DM+Sans:wght@300;400;500;600&display=swap');

*, *::before, *::after { box-sizing: border-box; margin:0; padding:0; }

:root {
  --gold: #C9A84C; --gold-light: #E8CB7D;
  --dark: #0D0D0D; --dark2: #111111; --dark3: #161616; --dark4: #1C1C1C;
  --text: #F5F0E8; --muted: #A09880; --border: rgba(201,168,76,0.18);
}

.pr-props-page { min-height:100vh; background:var(--dark); font-family:'DM Sans',sans-serif; padding-top:130px; }

/* ── HERO ── */
.pr-props-hero {
  position:relative; overflow:hidden;
  background:var(--dark2); border-bottom:1px solid var(--border);
  padding:70px 60px 0;
}
.pr-props-hero-bg {
  position:absolute; inset:0;
  background: linear-gradient(135deg, rgba(201,168,76,0.09) 0%, transparent 55%);
  pointer-events:none;
}
.pr-props-hero-grid {
  position:absolute; inset:0;
  background-image: linear-gradient(rgba(201,168,76,0.03) 1px,transparent 1px),
                    linear-gradient(90deg,rgba(201,168,76,0.03) 1px,transparent 1px);
  background-size: 48px 48px; pointer-events:none;
}
.pr-props-hero-content { position:relative; z-index:2; max-width:720px; }
.pr-props-hero-tag {
  font-size:9px; letter-spacing:0.30em; text-transform:uppercase;
  color:var(--gold); margin-bottom:16px;
  display:flex; align-items:center; gap:10px;
}
.pr-props-hero-tag::before { content:''; width:28px; height:1px; background:var(--gold); }
.pr-props-hero-h1 {
  font-family:'Cormorant Garamond',serif;
  font-size:clamp(36px,5vw,60px); font-weight:400;
  color:var(--text); letter-spacing:0.02em; line-height:1.08;
  margin-bottom:14px;
}
.pr-props-hero-h1 em { font-style:italic; color:var(--gold); }
.pr-props-hero-sub { font-size:13px; color:var(--muted); margin-bottom:32px; }

/* Search bar */
.pr-search-bar {
  display:flex; align-items:center; gap:0;
  background:rgba(0,0,0,0.5);
  border:1px solid rgba(201,168,76,0.3);
  max-width:600px; margin-bottom:24px;
  transition:border-color 0.3s, box-shadow 0.3s;
}
.pr-search-bar:focus-within { border-color:var(--gold); box-shadow:0 0 0 3px rgba(201,168,76,0.1); }
.pr-search-icon { padding:0 14px; color:var(--muted); font-size:18px; flex-shrink:0; }
.pr-search-input {
  flex:1; background:transparent; border:none; outline:none;
  padding:14px 8px; color:var(--text);
  font-family:'DM Sans',sans-serif; font-size:14px;
}
.pr-search-input::placeholder { color:rgba(160,152,128,0.5); }
.pr-search-clear {
  background:none; border:none; padding:0 16px; color:var(--muted);
  font-size:12px; cursor:pointer; transition:color 0.2s;
}
.pr-search-clear:hover { color:var(--gold); }

/* Purpose tabs */
.pr-purpose-tabs { display:flex; gap:0; border:1px solid var(--border); width:fit-content; margin-bottom:0; }
.pr-purpose-tab {
  padding:11px 24px; background:none; border:none; border-right:1px solid var(--border);
  cursor:pointer; font-family:'DM Sans',sans-serif;
  font-size:11px; font-weight:400; letter-spacing:0.12em; text-transform:uppercase;
  color:var(--muted); transition:all 0.25s ease;
}
.pr-purpose-tab:last-child { border-right:none; }
.pr-purpose-tab:hover { color:var(--text); background:rgba(201,168,76,0.05); }
.pr-purpose-tab.active { color:var(--gold); background:rgba(201,168,76,0.1); box-shadow:inset 0 -2px 0 var(--gold); }

/* Hero stats bar */
.pr-hero-stats {
  position:relative; z-index:2;
  display:flex; gap:0; margin-top:36px;
  border-top:1px solid var(--border);
  border-left:1px solid var(--border);
  background:rgba(0,0,0,0.3);
  width:fit-content;
}
.pr-hero-stat {
  padding:16px 32px; border-right:1px solid var(--border);
  text-align:center;
}
.pr-hero-stat-val {
  font-family:'Cormorant Garamond',serif;
  font-size:28px; color:var(--gold); font-weight:400; line-height:1;
}
.pr-hero-stat-lbl { font-size:9px; letter-spacing:0.18em; text-transform:uppercase; color:var(--muted); margin-top:4px; }

/* ── TOOLBAR ── */
.pr-toolbar {
  display:flex; align-items:center; justify-content:space-between;
  padding:18px 60px; border-bottom:1px solid var(--border);
  background:var(--dark2); gap:16px; flex-wrap:wrap;
}
.pr-toolbar-left { display:flex; align-items:center; gap:14px; }
.pr-results-count { font-size:12px; color:var(--muted); letter-spacing:0.06em; }
.pr-clear-btn {
  font-size:10px; letter-spacing:0.1em; text-transform:uppercase;
  color:var(--gold); background:none; border:1px solid rgba(201,168,76,0.25);
  padding:5px 12px; cursor:pointer; transition:all 0.2s;
}
.pr-clear-btn:hover { background:rgba(201,168,76,0.1); }
.pr-toolbar-right { display:flex; align-items:center; gap:10px; flex-wrap:wrap; }

.pr-select-wrap { position:relative; }
.pr-select {
  appearance:none; background:var(--dark3); border:1px solid var(--border);
  color:var(--muted); font-family:'DM Sans',sans-serif;
  font-size:11px; letter-spacing:0.08em; text-transform:uppercase;
  padding:9px 32px 9px 14px; cursor:pointer; outline:none;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%23A09880' stroke-width='1.5' fill='none'/%3E%3C/svg%3E");
  background-repeat:no-repeat; background-position:right 10px center;
  transition:border-color 0.2s;
}
.pr-select:focus { border-color:var(--gold); }
.pr-select option { background:var(--dark2); color:var(--text); }

.pr-filter-btn {
  display:flex; align-items:center; gap:6px;
  padding:9px 16px; background:var(--dark3); border:1px solid var(--border);
  color:var(--muted); cursor:pointer;
  font-family:'DM Sans',sans-serif; font-size:11px; letter-spacing:0.1em; text-transform:uppercase;
  transition:all 0.25s;
}
.pr-filter-btn:hover, .pr-filter-btn.active { color:var(--gold); border-color:rgba(201,168,76,0.4); background:rgba(201,168,76,0.06); }

.pr-view-toggle { display:flex; gap:0; border:1px solid var(--border); }
.pr-view-btn {
  width:36px; height:36px; display:flex; align-items:center; justify-content:center;
  background:none; border:none; border-right:1px solid var(--border);
  color:var(--muted); font-size:16px; cursor:pointer; transition:all 0.2s;
}
.pr-view-btn:last-child { border-right:none; }
.pr-view-btn:hover, .pr-view-btn.active { color:var(--gold); background:rgba(201,168,76,0.08); }

/* ── FILTER PANEL ── */
.pr-filter-panel {
  max-height:0; overflow:hidden;
  transition:max-height 0.4s ease, padding 0.4s ease;
  background:var(--dark3); border-bottom:1px solid var(--border);
}
.pr-filter-panel.open { max-height:200px; }
.pr-filter-inner {
  display:flex; gap:16px; align-items:flex-end; flex-wrap:wrap;
  padding:24px 60px;
}
.pr-filter-group { display:flex; flex-direction:column; gap:8px; min-width:160px; flex:1; }
.pr-filter-group--actions { flex-direction:row; align-items:flex-end; gap:10px; flex:0; min-width:auto; }
.pr-filter-label { font-size:9px; font-weight:600; letter-spacing:0.22em; text-transform:uppercase; color:var(--muted); }
.pr-input-wrap { display:flex; align-items:center; background:var(--dark); border:1px solid var(--border); transition:border-color 0.25s; }
.pr-input-wrap:focus-within { border-color:var(--gold); }
.pr-filter-input {
  flex:1; background:transparent; border:none; outline:none;
  padding:9px 12px; color:var(--text);
  font-family:'DM Sans',sans-serif; font-size:13px;
}
.pr-filter-input::placeholder { color:rgba(160,152,128,0.5); }
.pr-filter-input::-webkit-outer-spin-button,
.pr-filter-input::-webkit-inner-spin-button { -webkit-appearance:none; }

/* ── ACTIVE FILTERS ── */
.pr-active-filters {
  display:flex; gap:8px; flex-wrap:wrap;
  padding:14px 60px; background:var(--dark3); border-bottom:1px solid var(--border);
}
.pr-chip {
  display:flex; align-items:center; gap:8px;
  background:rgba(201,168,76,0.1); border:1px solid rgba(201,168,76,0.3);
  color:var(--gold); font-size:10px; letter-spacing:0.08em; text-transform:uppercase;
  padding:5px 10px;
}
.pr-chip-x { background:none; border:none; color:var(--gold); cursor:pointer; font-size:9px; padding:0; line-height:1; }

/* ── PROPS GRID ── */
.pr-props-wrap { padding:40px 60px 60px; }
.pr-props-grid {
  display:grid; grid-template-columns:repeat(3,1fr); gap:24px;
}
.pr-props-list { grid-template-columns:1fr !important; gap:16px !important; }

/* ── PROPERTY CARD ── */
.pr-prop-card {
  background:var(--dark2); border:1px solid var(--border); overflow:hidden;
  transition:transform 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease;
}
.pr-prop-card:hover {
  transform:translateY(-5px);
  border-color:rgba(201,168,76,0.4);
  box-shadow:0 20px 60px rgba(0,0,0,0.4);
}
.pr-prop-card--list { display:flex; flex-direction:row; }
.pr-prop-card--list .pr-card-img-wrap { width:280px; flex-shrink:0; aspect-ratio:auto; height:200px; }

.pr-card-img-wrap { position:relative; aspect-ratio:4/3; overflow:hidden; }
.pr-card-img { width:100%; height:100%; object-fit:cover; display:block; transition:transform 0.5s ease; }
.pr-prop-card:hover .pr-card-img { transform:scale(1.05); }

.pr-card-badge {
  position:absolute; top:14px; left:14px;
  font-size:8px; font-weight:600; letter-spacing:0.16em; text-transform:uppercase;
  padding:4px 10px;
}
.pr-card-badge--buy  { background:var(--gold); color:#080808; }
.pr-card-badge--rent { background:#3498db; color:#fff; }

.pr-card-featured {
  position:absolute; top:14px; right:14px;
  background:rgba(0,0,0,0.75); border:1px solid rgba(201,168,76,0.4);
  color:var(--gold); font-size:9px; letter-spacing:0.1em;
  padding:3px 8px;
}

.pr-card-overlay {
  position:absolute; inset:0;
  background:rgba(0,0,0,0.55);
  display:flex; align-items:center; justify-content:center;
  opacity:0; transition:opacity 0.3s ease;
}
.pr-prop-card:hover .pr-card-overlay { opacity:1; }
.pr-overlay-btn {
  padding:10px 22px; border:1px solid var(--gold); color:var(--gold);
  font-family:'DM Sans',sans-serif; font-size:11px; font-weight:500;
  letter-spacing:0.14em; text-transform:uppercase; text-decoration:none;
  background:rgba(0,0,0,0.6); transition:all 0.2s;
}
.pr-overlay-btn:hover { background:var(--gold); color:#080808; }

.pr-card-body { padding:20px; flex:1; }
.pr-card-top-row { display:flex; justify-content:space-between; align-items:flex-start; gap:8px; margin-bottom:8px; }
.pr-card-type { font-size:9px; letter-spacing:0.2em; text-transform:uppercase; color:var(--gold); margin-bottom:6px; }
.pr-card-title {
  font-family:'Cormorant Garamond',serif;
  font-size:18px; color:var(--text); font-weight:500; line-height:1.3;
  margin-bottom:6px;
}
.pr-prop-card--list .pr-card-title { font-size:20px; }
.pr-card-loc { font-size:11px; color:var(--muted); margin-bottom:10px; }
.pr-card-price {
  font-family:'Cormorant Garamond',serif;
  font-size:20px; color:var(--gold); font-weight:400;
  white-space:nowrap;
}
.pr-card-divider { height:1px; background:var(--border); margin:14px 0; }
.pr-card-actions { display:flex; align-items:center; justify-content:space-between; gap:10px; }
.pr-card-icons { display:flex; gap:6px; }

.pr-btn-gold-sm {
  padding:8px 16px; background:var(--gold); color:#080808;
  font-family:'DM Sans',sans-serif; font-size:10px; font-weight:600;
  letter-spacing:0.14em; text-transform:uppercase; text-decoration:none;
  display:inline-block; transition:background 0.25s, transform 0.2s;
  white-space:nowrap;
}
.pr-btn-gold-sm:hover { background:var(--gold-light); transform:translateY(-1px); }

.pr-icon-btn {
  width:34px; height:34px; display:flex; align-items:center; justify-content:center;
  background:rgba(255,255,255,0.04); border:1px solid var(--border);
  color:var(--muted); font-size:16px; cursor:pointer;
  transition:all 0.2s;
}
.pr-icon-btn:hover { border-color:var(--gold); color:var(--gold); }
.pr-icon-btn.active-wish { color:#e74c3c; border-color:rgba(231,76,60,0.4); background:rgba(231,76,60,0.08); }
.pr-icon-btn.active-cart { color:var(--gold); border-color:rgba(201,168,76,0.5); background:rgba(201,168,76,0.1); }

/* ── EMPTY ── */
.pr-empty {
  display:flex; flex-direction:column; align-items:center; justify-content:center;
  padding:100px 40px; text-align:center;
  background:var(--dark2); border:1px solid var(--border);
}
.pr-empty-icon { font-size:52px; color:rgba(201,168,76,0.2); margin-bottom:20px; }
.pr-empty-title {
  font-family:'Cormorant Garamond',serif;
  font-size:26px; color:var(--text); font-weight:400; margin-bottom:10px;
}
.pr-empty-sub { font-size:13px; color:var(--muted); margin-bottom:28px; }

/* ── PAGINATION ── */
.pr-pagination {
  display:flex; align-items:center; justify-content:center; gap:6px;
  padding:40px 60px 60px;
}
.pr-page-btn {
  min-width:40px; height:40px; padding:0 12px;
  background:var(--dark2); border:1px solid var(--border);
  color:var(--muted); font-family:'DM Sans',sans-serif;
  font-size:12px; letter-spacing:0.06em; cursor:pointer;
  transition:all 0.2s;
}
.pr-page-btn:hover:not(:disabled) { border-color:var(--gold); color:var(--gold); }
.pr-page-btn.active { background:var(--gold); border-color:var(--gold); color:#080808; font-weight:600; }
.pr-page-btn:disabled { opacity:0.35; cursor:not-allowed; }

/* ── BUTTONS ── */
.pr-btn-gold {
  padding:11px 24px; background:var(--gold); color:#080808;
  border:none; cursor:pointer; font-family:'DM Sans',sans-serif;
  font-size:11px; font-weight:600; letter-spacing:0.18em; text-transform:uppercase;
  transition:background 0.25s, transform 0.2s;
}
.pr-btn-gold:hover { background:var(--gold-light); transform:translateY(-1px); }
.pr-btn-outline {
  padding:11px 20px; background:transparent; border:1px solid var(--border);
  color:var(--muted); cursor:pointer; font-family:'DM Sans',sans-serif;
  font-size:11px; letter-spacing:0.12em; text-transform:uppercase;
  transition:all 0.2s;
}
.pr-btn-outline:hover { border-color:var(--gold); color:var(--gold); }

/* ── SKELETON ── */
.pr-skeleton { pointer-events:none; }
.pr-skel-img { background:var(--dark4) !important; height:220px !important; aspect-ratio:auto !important; }
.pr-skel-line {
  border-radius:2px;
  background:linear-gradient(90deg, var(--dark4) 25%, #222 50%, var(--dark4) 75%);
  background-size:200% 100%;
  animation:pr-shimmer 1.4s ease infinite;
}
@keyframes pr-shimmer { from{background-position:200% 0} to{background-position:-200% 0} }

/* ── TOAST ── */
.pr-toast {
  position:fixed; bottom:28px; right:28px; z-index:9999;
  display:flex; align-items:center; gap:10px;
  padding:13px 20px; background:var(--dark2); border:1px solid var(--border);
  box-shadow:0 20px 50px rgba(0,0,0,0.6);
  font-family:'DM Sans',sans-serif; font-size:13px; color:var(--text);
  animation:pr-tin 0.3s cubic-bezier(0.22,1,0.36,1) both; max-width:320px;
}
.pr-toast--success { border-left:3px solid var(--gold); }
.pr-toast--error   { border-left:3px solid #e05252; }
.pr-toast--success span { color:var(--gold); }
.pr-toast--error   span { color:#e05252; }
@keyframes pr-tin { from{opacity:0;transform:translateX(16px)} to{opacity:1;transform:translateX(0)} }

/* ── RESPONSIVE ── */
@media(max-width:1100px) {
  .pr-props-grid { grid-template-columns:repeat(2,1fr); }
}
@media(max-width:768px) {
  .pr-props-hero { padding:50px 24px 0; }
  .pr-toolbar, .pr-filter-inner, .pr-active-filters, .pr-props-wrap, .pr-pagination { padding-left:24px; padding-right:24px; }
  .pr-props-grid { grid-template-columns:1fr; }
  .pr-prop-card--list { flex-direction:column; }
  .pr-prop-card--list .pr-card-img-wrap { width:100%; height:200px; }
  .pr-hero-stats { flex-wrap:wrap; }
  .pr-filter-inner { flex-direction:column; }
  .pr-filter-group { width:100%; }
}
`;