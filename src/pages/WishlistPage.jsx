import { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { usePropertyModal } from "../context/PropertyModalContext";

/* ══════════════════════════════════════════════════════════════
   WishlistPage.jsx — Persist Real Estate · Luxury Dark Gold
   Features:
   · Fetch wishlist from DB on mount
   · Multi-select with checkbox on each card
   · Floating bulk-action bar: Add Selected to Cart / Remove Selected
   · Select All / Deselect All
   · Individual remove, individual add-to-cart
   · Sort: Newest / Price Asc / Price Desc / Name A–Z
   · Filter: purpose (all/buy/rent), type, location
   · Grid / List view toggle
   · Skeleton loader, empty state, guest state
   · Toast notifications (no alert/confirm)
   · Confirm modal for destructive actions
   · Property quick-view via openProperty()
══════════════════════════════════════════════════════════════ */

/* ── helpers ── */
const getUser  = () => { try { return JSON.parse(localStorage.getItem("user")); } catch { return null; } };
const fmtPrice = (p) => {
  if (!p && p !== 0) return "Price on Request";
  if (p >= 10000000) return `₹${(p / 10000000).toFixed(2)} Cr`;
  if (p >= 100000)   return `₹${(p / 100000).toFixed(2)} L`;
  return `₹${Number(p).toLocaleString("en-IN")}`;
};
const fmtDate = (d) => d ? new Date(d).toLocaleDateString("en-IN", { day:"2-digit", month:"short", year:"numeric" }) : "—";
const IMG     = (n) => n ? `http://localhost:5000/uploads/${n}` : "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=600&auto=format&fit=crop&q=70";

const SORT_OPTS = [
  { val:"newest",    label:"Newest First" },
  { val:"oldest",    label:"Oldest First" },
  { val:"price_asc", label:"Price: Low → High" },
  { val:"price_desc",label:"Price: High → Low" },
  { val:"name_az",   label:"Name: A → Z" },
  { val:"name_za",   label:"Name: Z → A" },
];

/* ══ MAIN COMPONENT ══ */
export default function WishlistPage({ wishlist, setWishlist, cart, setCart }) {
  const { openProperty } = usePropertyModal();
  const user = getUser();

  const [loading,   setLoading]   = useState(true);
  const [selected,  setSelected]  = useState(new Set());  // Set of property_id
  const [sort,      setSort]      = useState("newest");
  const [purpose,   setPurpose]   = useState("all");
  const [typeFilter,setTypeFilter]= useState("All");
  const [locFilter, setLocFilter] = useState("All");
  const [view,      setView]      = useState("grid");
  const [toast,     setToast]     = useState(null);
  const [confirm,   setConfirm]   = useState(null);
  const [bulkLoading, setBulkLoading] = useState(false);

  /* ── fetch ── */
  useEffect(() => {
    if (!user?.id) { setLoading(false); return; }
    axios.get(`http://localhost:5000/api/wishlist/${user.id}`)
      .then(r => setWishlist(Array.isArray(r.data) ? r.data : []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user?.id]);

  /* ── toast ── */
  function showToast(msg, type = "success") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }

  /* ── unique types & locations from wishlist ── */
  const allTypes = ["All", ...new Set(wishlist.map(p => p.type).filter(Boolean))];
  const allLocs  = ["All", ...new Set(wishlist.map(p => p.location).filter(Boolean))];

  /* ── filter + sort ── */
  const filtered = wishlist
    .filter(p => {
      if (purpose !== "all" && p.purpose !== purpose) return false;
      if (typeFilter !== "All" && p.type !== typeFilter) return false;
      if (locFilter  !== "All" && p.location !== locFilter) return false;
      return true;
    })
    .sort((a, b) => {
      if (sort === "oldest")     return new Date(a.created_at) - new Date(b.created_at);
      if (sort === "price_asc")  return (a.price||0) - (b.price||0);
      if (sort === "price_desc") return (b.price||0) - (a.price||0);
      if (sort === "name_az")    return (a.title||"").localeCompare(b.title||"");
      if (sort === "name_za")    return (b.title||"").localeCompare(a.title||"");
      return new Date(b.created_at||0) - new Date(a.created_at||0); // newest
    });

  /* ── selection helpers ── */
  const filteredIds    = new Set(filtered.map(p => p.property_id || p.id));
  const allSelected    = filtered.length > 0 && filtered.every(p => selected.has(p.property_id || p.id));
  const someSelected   = selected.size > 0;
  const selectedInCart = [...selected].filter(id => cart.some(c => (c.property_id || c.id) === id));
  const selectedNotInCart = [...selected].filter(id => !cart.some(c => (c.property_id || c.id) === id));

  function toggleSelect(id) {
    setSelected(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function toggleSelectAll() {
    if (allSelected) {
      setSelected(prev => {
        const next = new Set(prev);
        filteredIds.forEach(id => next.delete(id));
        return next;
      });
    } else {
      setSelected(prev => new Set([...prev, ...filteredIds]));
    }
  }

  function clearSelection() { setSelected(new Set()); }

  /* ── individual remove ── */
  async function removeOne(propId) {
    try {
      await axios.delete("http://localhost:5000/api/wishlist", {
        data: { user_id: user.id, property_id: propId },
      });
      setWishlist(w => w.filter(p => (p.property_id || p.id) !== propId));
      setSelected(prev => { const n = new Set(prev); n.delete(propId); return n; });
      showToast("Removed from wishlist");
    } catch { showToast("Failed to remove", "error"); }
  }

  /* ── individual add to cart ── */
  async function addOneToCart(prop) {
    const pid = prop.property_id || prop.id;
    if (cart.some(c => (c.property_id || c.id) === pid)) {
      showToast("Already in cart", "info"); return;
    }
    try {
      await axios.post("http://localhost:5000/api/cart", { user_id: user.id, property_id: pid });
      setCart(c => [...c, { ...prop, property_id: pid }]);
      showToast("Added to cart ◻");
    } catch { showToast("Failed to add to cart", "error"); }
  }

  /* ── bulk add to cart ── */
  async function bulkAddToCart() {
    if (selectedNotInCart.length === 0) { showToast("All selected are already in cart", "info"); return; }
    setBulkLoading(true);
    let added = 0;
    for (const id of selectedNotInCart) {
      const prop = wishlist.find(p => (p.property_id || p.id) === id);
      if (!prop) continue;
      try {
        await axios.post("http://localhost:5000/api/cart", { user_id: user.id, property_id: id });
        setCart(c => [...c, { ...prop, property_id: id }]);
        added++;
      } catch {}
    }
    setBulkLoading(false);
    showToast(`${added} propert${added === 1 ? "y" : "ies"} added to cart!`);
    clearSelection();
  }

  /* ── bulk remove ── */
  async function bulkRemove() {
    setBulkLoading(true);
    let removed = 0;
    const ids = [...selected];
    for (const id of ids) {
      try {
        await axios.delete("http://localhost:5000/api/wishlist", {
          data: { user_id: user.id, property_id: id },
        });
        removed++;
      } catch {}
    }
    setWishlist(w => w.filter(p => !ids.includes(p.property_id || p.id)));
    setSelected(new Set());
    setBulkLoading(false);
    showToast(`${removed} propert${removed === 1 ? "y" : "ies"} removed`);
  }

  /* ── clear all ── */
  async function clearAll() {
    try {
      await axios.delete(`http://localhost:5000/api/wishlist/clear/${user.id}`);
      setWishlist([]);
      setSelected(new Set());
      showToast("Wishlist cleared");
    } catch { showToast("Failed to clear wishlist", "error"); }
  }

  /* ── move selected to cart (remove from wishlist + add to cart) ── */
  async function moveToCart() {
    setBulkLoading(true);
    let moved = 0;
    const ids = selectedNotInCart;
    for (const id of ids) {
      const prop = wishlist.find(p => (p.property_id || p.id) === id);
      if (!prop) continue;
      try {
        await axios.post("http://localhost:5000/api/cart", { user_id: user.id, property_id: id });
        await axios.delete("http://localhost:5000/api/wishlist", { data: { user_id: user.id, property_id: id } });
        setCart(c => [...c, { ...prop, property_id: id }]);
        moved++;
      } catch {}
    }
    setWishlist(w => w.filter(p => !ids.includes(p.property_id || p.id)));
    setSelected(new Set());
    setBulkLoading(false);
    showToast(`${moved} propert${moved === 1 ? "y" : "ies"} moved to cart`);
  }

  /* ── stats ── */
  const totalValue   = wishlist.reduce((s, p) => s + (p.price || 0), 0);
  const buyCount     = wishlist.filter(p => p.purpose === "buy").length;
  const rentCount    = wishlist.filter(p => p.purpose === "rent").length;
  const inCartCount  = wishlist.filter(p => cart.some(c => (c.property_id||c.id) === (p.property_id||p.id))).length;

  /* ─────────────── RENDER ─────────────── */

  return (
    <>
      <style>{CSS}</style>

      {/* Toast */}
      {toast && (
        <div className={`wl-toast wl-toast--${toast.type}`}>
          <span className="wl-toast-icon">
            {toast.type === "success" ? "✓" : toast.type === "info" ? "ℹ" : "✕"}
          </span>
          {toast.msg}
        </div>
      )}

      {/* Confirm Modal */}
      {confirm && (
        <div className="wl-modal-bg" onClick={() => setConfirm(null)}>
          <div className="wl-modal" onClick={e => e.stopPropagation()}>
            <div className="wl-modal-icon">{confirm.icon || "⚠"}</div>
            <div className="wl-modal-title">{confirm.title}</div>
            <div className="wl-modal-msg">{confirm.msg}</div>
            <div className="wl-modal-actions">
              <button className="wl-modal-cancel" onClick={() => setConfirm(null)}>Cancel</button>
              <button className={`wl-modal-ok wl-modal-ok--${confirm.type||"danger"}`}
                onClick={() => { confirm.onYes(); setConfirm(null); }}>
                {confirm.okLabel || "Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="wl-page">

        {/* ══ HERO ══ */}
        <div className="wl-hero">
          <div className="wl-hero-bg" />
          <div className="wl-hero-grid" />
          <div className="wl-hero-content">
            <div className="wl-hero-tag">My Collection</div>
            <h1 className="wl-hero-h1">Your <em>Saved</em> Properties</h1>
            <p className="wl-hero-sub">
              {wishlist.length === 0
                ? "Start exploring and save properties you love."
                : `${wishlist.length} propert${wishlist.length === 1 ? "y" : "ies"} saved to your wishlist`}
            </p>
          </div>

          {/* Stats bar */}
          {wishlist.length > 0 && (
            <div className="wl-hero-stats">
              {[
                { val: wishlist.length,             lbl: "Saved",     color: "var(--gold)" },
                { val: buyCount,                    lbl: "For Sale",  color: "#C9A84C" },
                { val: rentCount,                   lbl: "For Rent",  color: "#5dade2" },
                { val: inCartCount,                 lbl: "In Cart",   color: "#58d68d" },
                { val: fmtPrice(totalValue),        lbl: "Total Value",color:"var(--gold)" },
              ].map(s => (
                <div className="wl-hero-stat" key={s.lbl}>
                  <div className="wl-hero-stat-val" style={{ color: s.color }}>{s.val}</div>
                  <div className="wl-hero-stat-lbl">{s.lbl}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ══ GUEST STATE ══ */}
        {!user && (
          <div className="wl-guest">
            <div className="wl-guest-icon">♡</div>
            <div className="wl-guest-title">Sign in to view your Wishlist</div>
            <div className="wl-guest-sub">Save properties and access them from any device.</div>
            <div className="wl-guest-actions">
              <a href="/login"  className="wl-btn-gold">Sign In</a>
              <a href="/signup" className="wl-btn-outline">Create Account</a>
            </div>
          </div>
        )}

        {user && (
          <>
            {/* ══ TOOLBAR ══ */}
            <div className="wl-toolbar">
              <div className="wl-toolbar-left">
                {/* Select all checkbox */}
                {filtered.length > 0 && (
                  <label className="wl-selectall">
                    <div className={`wl-checkbox${allSelected ? " checked" : someSelected && !allSelected ? " indeterminate" : ""}`}
                      onClick={toggleSelectAll}>
                      {allSelected ? "✓" : someSelected && !allSelected ? "−" : ""}
                    </div>
                    <span className="wl-selectall-label">
                      {allSelected ? "Deselect All" : `Select All (${filtered.length})`}
                    </span>
                  </label>
                )}
                <span className="wl-results">
                  {loading ? "Loading…" : `${filtered.length} of ${wishlist.length} properties`}
                </span>
                {someSelected && (
                  <span className="wl-sel-count">{selected.size} selected</span>
                )}
              </div>

              <div className="wl-toolbar-right">
                {/* Sort */}
                <div className="wl-sel-wrap">
                  <select className="wl-select" value={sort} onChange={e => setSort(e.target.value)}>
                    {SORT_OPTS.map(o => <option key={o.val} value={o.val}>{o.label}</option>)}
                  </select>
                </div>
                {/* Purpose filter */}
                <div className="wl-purpose-tabs">
                  {["all","buy","rent"].map(p => (
                    <button key={p}
                      className={`wl-purpose-btn${purpose === p ? " active" : ""}`}
                      onClick={() => setPurpose(p)}>
                      {p === "all" ? "All" : p === "buy" ? "For Sale" : "For Rent"}
                    </button>
                  ))}
                </div>
                {/* Type filter */}
                {allTypes.length > 2 && (
                  <div className="wl-sel-wrap">
                    <select className="wl-select" value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
                      {allTypes.map(t => <option key={t}>{t}</option>)}
                    </select>
                  </div>
                )}
                {/* Location filter */}
                {allLocs.length > 2 && (
                  <div className="wl-sel-wrap">
                    <select className="wl-select" value={locFilter} onChange={e => setLocFilter(e.target.value)}>
                      {allLocs.map(l => <option key={l}>{l}</option>)}
                    </select>
                  </div>
                )}
                {/* View toggle */}
                <div className="wl-view-toggle">
                  <button className={`wl-view-btn${view==="grid"?" active":""}`} onClick={() => setView("grid")} title="Grid">⊞</button>
                  <button className={`wl-view-btn${view==="list"?" active":""}`} onClick={() => setView("list")} title="List">☰</button>
                </div>
                {/* Clear all */}
                {wishlist.length > 0 && (
                  <button className="wl-clear-btn" onClick={() => setConfirm({
                    icon:"♡", title:"Clear Wishlist",
                    msg:`Remove all ${wishlist.length} properties from your wishlist?`,
                    okLabel:"Clear All", type:"danger", onYes: clearAll,
                  })}>
                    ✕ Clear All
                  </button>
                )}
              </div>
            </div>

            {/* ══ BULK ACTION BAR (floats when items selected) ══ */}
            <div className={`wl-bulk-bar${someSelected ? " visible" : ""}`}>
              <div className="wl-bulk-left">
                <div className="wl-bulk-count">
                  <span className="wl-bulk-num">{selected.size}</span>
                  <span className="wl-bulk-lbl">Selected</span>
                </div>
                <button className="wl-bulk-clear" onClick={clearSelection}>✕ Deselect</button>
              </div>
              <div className="wl-bulk-actions">
                {/* Add selected to cart */}
                <button
                  className="wl-bulk-btn wl-bulk-btn--cart"
                  onClick={() => setConfirm({
                    icon:"◻", title:"Add to Cart",
                    msg:`Add ${selectedNotInCart.length} selected propert${selectedNotInCart.length===1?"y":"ies"} to your cart?`,
                    okLabel:"Add to Cart", type:"gold",
                    onYes: bulkAddToCart,
                  })}
                  disabled={bulkLoading || selectedNotInCart.length === 0}
                >
                  {bulkLoading ? <span className="wl-spinner"/> : "◻"}
                  Add to Cart ({selectedNotInCart.length})
                </button>

                {/* Move to cart (remove from wishlist + add to cart) */}
                <button
                  className="wl-bulk-btn wl-bulk-btn--move"
                  onClick={() => setConfirm({
                    icon:"→", title:"Move to Cart",
                    msg:`Move ${selectedNotInCart.length} selected propert${selectedNotInCart.length===1?"y":"ies"} to cart? They will be removed from wishlist.`,
                    okLabel:"Move to Cart", type:"gold",
                    onYes: moveToCart,
                  })}
                  disabled={bulkLoading || selectedNotInCart.length === 0}
                >
                  → Move to Cart
                </button>

                {/* Remove selected */}
                <button
                  className="wl-bulk-btn wl-bulk-btn--remove"
                  onClick={() => setConfirm({
                    icon:"♡", title:"Remove Selected",
                    msg:`Remove ${selected.size} selected propert${selected.size===1?"y":"ies"} from your wishlist?`,
                    okLabel:"Remove", type:"danger",
                    onYes: bulkRemove,
                  })}
                  disabled={bulkLoading}
                >
                  ♡ Remove ({selected.size})
                </button>

                {/* View details of first selected */}
                {selected.size === 1 && (
                  <button
                    className="wl-bulk-btn wl-bulk-btn--view"
                    onClick={() => {
                      const id = [...selected][0];
                      openProperty(id);
                      clearSelection();
                    }}
                  >
                    ◈ Quick View
                  </button>
                )}
              </div>
            </div>

            {/* ══ LOADING SKELETON ══ */}
            {loading && (
              <div className="wl-grid">
                {Array(6).fill(0).map((_,i) => <SkeletonCard key={i} />)}
              </div>
            )}

            {/* ══ EMPTY STATE ══ */}
            {!loading && wishlist.length === 0 && (
              <div className="wl-empty">
                <div className="wl-empty-icon">♡</div>
                <div className="wl-empty-title">Your wishlist is empty</div>
                <div className="wl-empty-sub">Explore properties and save the ones you love.</div>
                <a href="/properties" className="wl-btn-gold">Browse Properties →</a>
              </div>
            )}

            {/* ══ NO FILTER RESULTS ══ */}
            {!loading && wishlist.length > 0 && filtered.length === 0 && (
              <div className="wl-empty">
                <div className="wl-empty-icon">⌕</div>
                <div className="wl-empty-title">No matches found</div>
                <div className="wl-empty-sub">Try adjusting your filters.</div>
                <button className="wl-btn-gold" onClick={() => { setPurpose("all"); setTypeFilter("All"); setLocFilter("All"); }}>
                  Clear Filters
                </button>
              </div>
            )}

            {/* ══ PROPERTY GRID / LIST ══ */}
            {!loading && filtered.length > 0 && (
              <div className={`wl-grid${view==="list" ? " wl-list" : ""}`}>
                {filtered.map((prop, i) => {
                  const pid       = prop.property_id || prop.id;
                  const isSelected = selected.has(pid);
                  const isInCart   = cart.some(c => (c.property_id||c.id) === pid);
                  return (
                    <WishCard
                      key={pid || i}
                      prop={prop}
                      view={view}
                      isSelected={isSelected}
                      isInCart={isInCart}
                      onSelect={() => toggleSelect(pid)}
                      onRemove={() => setConfirm({
                        icon:"♡", title:"Remove Property",
                        msg:`Remove "${prop.title}" from your wishlist?`,
                        okLabel:"Remove", type:"danger",
                        onYes: () => removeOne(pid),
                      })}
                      onAddToCart={() => addOneToCart(prop)}
                      onView={() => openProperty(pid)}
                      savedOn={fmtDate(prop.created_at)}
                      animDelay={i * 60}
                    />
                  );
                })}
              </div>
            )}

            {/* ══ BOTTOM CTA (when wishlist has items) ══ */}
            {!loading && wishlist.length > 0 && (
              <div className="wl-bottom-bar">
                <div className="wl-bottom-info">
                  <span className="wl-bottom-count">{wishlist.length} saved</span>
                  <span className="wl-bottom-sep">·</span>
                  <span className="wl-bottom-cart">{inCartCount} in cart</span>
                </div>
                <div className="wl-bottom-actions">
                  <a href="/properties" className="wl-btn-outline">+ Add More</a>
                  <a href="/cart"        className="wl-btn-gold">View Cart →</a>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}

/* ══ WISH CARD ══ */
function WishCard({ prop, view, isSelected, isInCart, onSelect, onRemove, onAddToCart, onView, savedOn, animDelay }) {
  const [imgErr, setImgErr] = useState(false);

  if (view === "list") {
    return (
      <div className={`wl-card wl-card--list${isSelected ? " wl-card--selected" : ""}`}
        style={{ animationDelay: `${animDelay}ms` }}>
        {/* Checkbox */}
        <div className={`wl-card-check${isSelected ? " checked" : ""}`} onClick={onSelect}>
          {isSelected && "✓"}
        </div>
        {/* Image */}
        <div className="wl-card-img-wrap" onClick={onView}>
          <img className="wl-card-img" src={imgErr ? IMG() : IMG(prop.image)}
            alt={prop.title} onError={() => setImgErr(true)} />
          <div className={`wl-card-badge wl-card-badge--${prop.purpose}`}>
            {prop.purpose === "buy" ? "For Sale" : "For Rent"}
          </div>
        </div>
        {/* Body */}
        <div className="wl-card-body">
          <div className="wl-card-type">{prop.type}</div>
          <h3 className="wl-card-title" onClick={onView}>{prop.title}</h3>
          <div className="wl-card-loc">📍 {prop.location}</div>
          <div className="wl-card-price">{fmtPrice(prop.price)}</div>
          <div className="wl-card-saved">Saved {savedOn}</div>
        </div>
        {/* Actions */}
        <div className="wl-card-actions wl-card-actions--list">
          <button className="wl-btn-gold-sm" onClick={onView}>Quick View</button>
          <a href={`/property/${prop.property_id || prop.id}`} className="wl-btn-outline-sm">Details →</a>
          <button className={`wl-btn-cart${isInCart ? " in-cart" : ""}`} onClick={onAddToCart}>
            {isInCart ? "✓ In Cart" : "◻ Add to Cart"}
          </button>
          <button className="wl-btn-remove" onClick={onRemove} title="Remove">♡ Remove</button>
        </div>
      </div>
    );
  }

  return (
    <div className={`wl-card${isSelected ? " wl-card--selected" : ""}`}
      style={{ animationDelay: `${animDelay}ms` }}>

      {/* Selection checkbox */}
      <div className={`wl-card-check${isSelected ? " checked" : ""}`} onClick={onSelect}>
        {isSelected && "✓"}
      </div>

      {/* Image */}
      <div className="wl-card-img-wrap" onClick={onView}>
        <img className="wl-card-img" src={imgErr ? IMG() : IMG(prop.image)}
          alt={prop.title} onError={() => setImgErr(true)} />
        <div className={`wl-card-badge wl-card-badge--${prop.purpose}`}>
          {prop.purpose === "buy" ? "For Sale" : "For Rent"}
        </div>
        {prop.featured === 1 && <div className="wl-card-featured">★ Featured</div>}
        {isInCart && <div className="wl-card-in-cart">✓ In Cart</div>}
        <div className="wl-card-img-overlay">
          <button className="wl-overlay-view" onClick={onView}>Quick View</button>
        </div>
      </div>

      {/* Body */}
      <div className="wl-card-body">
        <div className="wl-card-row1">
          <div className="wl-card-type">{prop.type}</div>
          <div className="wl-card-saved-date">{savedOn}</div>
        </div>
        <h3 className="wl-card-title">{prop.title}</h3>
        <div className="wl-card-loc">📍 {prop.location}</div>
        <div className="wl-card-price">{fmtPrice(prop.price)}</div>

        <div className="wl-card-divider" />

        <div className="wl-card-actions">
          <button className={`wl-btn-cart${isInCart ? " in-cart" : ""}`} onClick={onAddToCart}>
            {isInCart ? "✓ In Cart" : "◻ Add to Cart"}
          </button>
          <div className="wl-card-icon-group">
            <a href={`/property/${prop.property_id || prop.id}`} className="wl-icon-btn" title="View Details">→</a>
            <button className="wl-icon-btn wl-icon-btn--remove" onClick={onRemove} title="Remove from Wishlist">♡</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══ SKELETON ══ */
function SkeletonCard() {
  return (
    <div className="wl-card wl-skeleton">
      <div className="wl-card-img-wrap" style={{ background:"#1C1C1C", aspectRatio:"4/3" }} />
      <div className="wl-card-body">
        <div className="wl-skel-line" style={{ width:"40%", height:10 }} />
        <div className="wl-skel-line" style={{ width:"85%", height:16, marginTop:8 }} />
        <div className="wl-skel-line" style={{ width:"55%", height:10, marginTop:6 }} />
        <div className="wl-skel-line" style={{ width:"30%", height:20, marginTop:12 }} />
      </div>
    </div>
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
  --red:#e05252; --green:#58d68d; --blue:#5dade2;
}

.wl-page { min-height:100vh; background:var(--dark); font-family:'DM Sans',sans-serif; padding-top:130px; }

/* ── HERO ── */
.wl-hero {
  position:relative; overflow:hidden;
  background:var(--dark2); border-bottom:1px solid var(--border);
  padding:64px 64px 0;
}
.wl-hero-bg {
  position:absolute; inset:0;
  background:linear-gradient(135deg,rgba(201,168,76,0.08) 0%,transparent 55%);
  pointer-events:none;
}
.wl-hero-grid {
  position:absolute; inset:0;
  background-image:linear-gradient(rgba(201,168,76,0.03) 1px,transparent 1px),
                   linear-gradient(90deg,rgba(201,168,76,0.03) 1px,transparent 1px);
  background-size:48px 48px; pointer-events:none;
}
.wl-hero-content { position:relative; z-index:2; max-width:640px; }
.wl-hero-tag {
  font-size:9px; letter-spacing:0.30em; text-transform:uppercase;
  color:var(--gold); margin-bottom:14px;
  display:flex; align-items:center; gap:10px;
}
.wl-hero-tag::before { content:''; width:28px; height:1px; background:var(--gold); }
.wl-hero-h1 {
  font-family:'Cormorant Garamond',serif;
  font-size:clamp(34px,5vw,58px); font-weight:400;
  color:var(--text); letter-spacing:0.02em; line-height:1.08; margin-bottom:12px;
}
.wl-hero-h1 em { font-style:italic; color:var(--gold); }
.wl-hero-sub { font-size:13px; color:var(--muted); }

/* Stats */
.wl-hero-stats {
  position:relative; z-index:2;
  display:flex; gap:0; margin-top:40px;
  border-top:1px solid var(--border); border-left:1px solid var(--border);
  background:rgba(0,0,0,0.25); width:fit-content;
}
.wl-hero-stat {
  padding:16px 28px; border-right:1px solid var(--border); text-align:center;
}
.wl-hero-stat-val {
  font-family:'Cormorant Garamond',serif;
  font-size:26px; font-weight:400; line-height:1;
}
.wl-hero-stat-lbl {
  font-size:9px; letter-spacing:0.18em; text-transform:uppercase;
  color:var(--muted); margin-top:4px;
}

/* ── GUEST ── */
.wl-guest {
  display:flex; flex-direction:column; align-items:center; justify-content:center;
  padding:100px 40px; text-align:center;
}
.wl-guest-icon { font-size:56px; color:rgba(201,168,76,0.2); margin-bottom:20px; }
.wl-guest-title {
  font-family:'Cormorant Garamond',serif;
  font-size:28px; color:var(--text); font-weight:400; margin-bottom:10px;
}
.wl-guest-sub { font-size:13px; color:var(--muted); margin-bottom:28px; }
.wl-guest-actions { display:flex; gap:14px; }

/* ── TOOLBAR ── */
.wl-toolbar {
  display:flex; align-items:center; justify-content:space-between;
  padding:16px 64px; border-bottom:1px solid var(--border);
  background:var(--dark2); gap:16px; flex-wrap:wrap;
}
.wl-toolbar-left  { display:flex; align-items:center; gap:16px; flex-wrap:wrap; }
.wl-toolbar-right { display:flex; align-items:center; gap:10px; flex-wrap:wrap; }

/* Select all */
.wl-selectall { display:flex; align-items:center; gap:10px; cursor:pointer; }
.wl-checkbox {
  width:18px; height:18px;
  border:1px solid var(--border); background:transparent;
  display:flex; align-items:center; justify-content:center;
  font-size:10px; color:var(--gold); cursor:pointer;
  transition:all 0.2s; flex-shrink:0;
}
.wl-checkbox.checked     { background:var(--gold); border-color:var(--gold); color:#080808; }
.wl-checkbox.indeterminate { background:rgba(201,168,76,0.2); border-color:var(--gold); color:var(--gold); }
.wl-selectall-label { font-size:11px; color:var(--muted); letter-spacing:0.08em; text-transform:uppercase; cursor:pointer; }

.wl-results   { font-size:11px; color:var(--muted); letter-spacing:0.06em; }
.wl-sel-count {
  font-size:10px; letter-spacing:0.12em; text-transform:uppercase;
  color:var(--gold); background:rgba(201,168,76,0.12);
  border:1px solid rgba(201,168,76,0.3); padding:4px 10px;
}

.wl-sel-wrap { position:relative; }
.wl-select {
  appearance:none; background:var(--dark3); border:1px solid var(--border);
  color:var(--muted); font-family:'DM Sans',sans-serif;
  font-size:11px; letter-spacing:0.06em;
  padding:8px 28px 8px 12px; cursor:pointer; outline:none;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%23A09880' stroke-width='1.5' fill='none'/%3E%3C/svg%3E");
  background-repeat:no-repeat; background-position:right 8px center;
  transition:border-color 0.2s;
}
.wl-select:focus { border-color:var(--gold); }
.wl-select option { background:var(--dark2); color:var(--text); }

.wl-purpose-tabs { display:flex; gap:0; border:1px solid var(--border); }
.wl-purpose-btn {
  padding:8px 14px; background:none; border:none; border-right:1px solid var(--border);
  cursor:pointer; font-family:'DM Sans',sans-serif;
  font-size:10px; letter-spacing:0.1em; text-transform:uppercase; color:var(--muted);
  transition:all 0.2s;
}
.wl-purpose-btn:last-child { border-right:none; }
.wl-purpose-btn:hover { color:var(--text); }
.wl-purpose-btn.active { color:var(--gold); background:rgba(201,168,76,0.1); }

.wl-view-toggle { display:flex; gap:0; border:1px solid var(--border); }
.wl-view-btn {
  width:34px; height:34px; display:flex; align-items:center; justify-content:center;
  background:none; border:none; border-right:1px solid var(--border);
  color:var(--muted); font-size:16px; cursor:pointer; transition:all 0.2s;
}
.wl-view-btn:last-child { border-right:none; }
.wl-view-btn:hover, .wl-view-btn.active { color:var(--gold); background:rgba(201,168,76,0.08); }

.wl-clear-btn {
  padding:8px 14px; background:none;
  border:1px solid rgba(224,82,82,0.3); color:var(--red);
  font-family:'DM Sans',sans-serif; font-size:10px; letter-spacing:0.1em; text-transform:uppercase;
  cursor:pointer; transition:all 0.2s;
}
.wl-clear-btn:hover { background:rgba(224,82,82,0.1); border-color:var(--red); }

/* ── BULK ACTION BAR ── */
.wl-bulk-bar {
  position:sticky; top:80px; z-index:500;
  display:flex; align-items:center; justify-content:space-between; gap:16px;
  padding:14px 64px;
  background:var(--dark3);
  border-bottom:2px solid var(--gold);
  box-shadow:0 8px 32px rgba(0,0,0,0.5);
  transform:translateY(-100%);
  opacity:0; pointer-events:none;
  transition:transform 0.3s cubic-bezier(0.22,1,0.36,1), opacity 0.3s ease;
  flex-wrap:wrap;
}
.wl-bulk-bar.visible {
  transform:translateY(0); opacity:1; pointer-events:all;
}
.wl-bulk-left  { display:flex; align-items:center; gap:14px; }
.wl-bulk-count { display:flex; align-items:baseline; gap:6px; }
.wl-bulk-num {
  font-family:'Cormorant Garamond',serif;
  font-size:28px; color:var(--gold); font-weight:400; line-height:1;
}
.wl-bulk-lbl { font-size:10px; color:var(--muted); letter-spacing:0.14em; text-transform:uppercase; }
.wl-bulk-clear {
  font-size:10px; color:var(--muted); background:none;
  border:1px solid var(--border); padding:5px 10px; cursor:pointer;
  letter-spacing:0.1em; text-transform:uppercase; transition:all 0.2s;
}
.wl-bulk-clear:hover { color:var(--text); border-color:var(--gold); }

.wl-bulk-actions { display:flex; gap:8px; flex-wrap:wrap; }
.wl-bulk-btn {
  display:flex; align-items:center; gap:8px;
  padding:10px 18px; border:none; cursor:pointer;
  font-family:'DM Sans',sans-serif;
  font-size:10px; font-weight:600; letter-spacing:0.14em; text-transform:uppercase;
  transition:all 0.25s; white-space:nowrap;
}
.wl-bulk-btn:disabled { opacity:0.45; cursor:not-allowed; }
.wl-bulk-btn--cart   { background:var(--gold); color:#080808; }
.wl-bulk-btn--cart:hover:not(:disabled)   { background:var(--gold-light); transform:translateY(-1px); }
.wl-bulk-btn--move   { background:rgba(93,173,226,0.15); border:1px solid rgba(93,173,226,0.4); color:var(--blue); }
.wl-bulk-btn--move:hover:not(:disabled)   { background:rgba(93,173,226,0.25); }
.wl-bulk-btn--remove { background:rgba(224,82,82,0.12); border:1px solid rgba(224,82,82,0.35); color:var(--red); }
.wl-bulk-btn--remove:hover:not(:disabled) { background:rgba(224,82,82,0.25); }
.wl-bulk-btn--view   { background:rgba(201,168,76,0.1); border:1px solid var(--border); color:var(--gold); }
.wl-bulk-btn--view:hover:not(:disabled)   { background:rgba(201,168,76,0.2); }

/* ── GRID / LIST ── */
.wl-grid {
  display:grid; grid-template-columns:repeat(3,1fr); gap:24px;
  padding:40px 64px;
}
.wl-list { grid-template-columns:1fr !important; gap:16px !important; }

/* ── CARD ── */
.wl-card {
  background:var(--dark2); border:1px solid var(--border); overflow:hidden;
  position:relative;
  transition:transform 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease;
  animation:wl-card-in 0.4s cubic-bezier(0.22,1,0.36,1) both;
}
@keyframes wl-card-in {
  from { opacity:0; transform:translateY(16px); }
  to   { opacity:1; transform:translateY(0); }
}
.wl-card:hover {
  transform:translateY(-4px);
  border-color:rgba(201,168,76,0.4);
  box-shadow:0 16px 50px rgba(0,0,0,0.4);
}
.wl-card--selected {
  border-color:var(--gold) !important;
  box-shadow:0 0 0 2px rgba(201,168,76,0.3), 0 16px 40px rgba(0,0,0,0.4) !important;
}
.wl-card--list { display:flex; flex-direction:row; }
.wl-card--list .wl-card-img-wrap { width:240px; flex-shrink:0; aspect-ratio:auto; height:190px; }
.wl-card--list .wl-card-check { top:50%; transform:translateY(-50%); left:-1px; }

/* Checkbox on card */
.wl-card-check {
  position:absolute; top:12px; left:12px; z-index:10;
  width:22px; height:22px;
  background:rgba(0,0,0,0.7); border:1.5px solid rgba(201,168,76,0.5);
  display:flex; align-items:center; justify-content:center;
  font-size:11px; cursor:pointer; font-weight:700;
  transition:all 0.2s;
}
.wl-card-check:hover { border-color:var(--gold); background:rgba(0,0,0,0.9); }
.wl-card-check.checked { background:var(--gold); border-color:var(--gold); color:#080808; }

/* Image */
.wl-card-img-wrap { position:relative; aspect-ratio:4/3; overflow:hidden; cursor:pointer; }
.wl-card-img { width:100%; height:100%; object-fit:cover; display:block; transition:transform 0.5s ease; }
.wl-card:hover .wl-card-img { transform:scale(1.05); }
.wl-card-img-overlay {
  position:absolute; inset:0; background:rgba(0,0,0,0.5);
  display:flex; align-items:center; justify-content:center;
  opacity:0; transition:opacity 0.3s;
}
.wl-card:hover .wl-card-img-overlay { opacity:1; }
.wl-overlay-view {
  padding:9px 20px; border:1px solid var(--gold); color:var(--gold);
  background:rgba(0,0,0,0.6); cursor:pointer;
  font-family:'DM Sans',sans-serif; font-size:10px; font-weight:500;
  letter-spacing:0.14em; text-transform:uppercase; transition:all 0.2s;
}
.wl-overlay-view:hover { background:var(--gold); color:#080808; }

.wl-card-badge {
  position:absolute; bottom:12px; left:12px;
  font-size:8px; font-weight:600; letter-spacing:0.16em; text-transform:uppercase; padding:3px 8px;
}
.wl-card-badge--buy  { background:var(--gold); color:#080808; }
.wl-card-badge--rent { background:#3498db; color:#fff; }
.wl-card-featured {
  position:absolute; top:12px; right:12px;
  background:rgba(0,0,0,0.75); border:1px solid rgba(201,168,76,0.4);
  color:var(--gold); font-size:9px; padding:3px 8px;
}
.wl-card-in-cart {
  position:absolute; bottom:12px; right:12px;
  background:rgba(88,214,141,0.9); color:#080808;
  font-size:8px; font-weight:700; letter-spacing:0.12em; text-transform:uppercase;
  padding:3px 8px;
}

/* Card body */
.wl-card-body { padding:18px; flex:1; }
.wl-card-row1 { display:flex; justify-content:space-between; align-items:center; margin-bottom:6px; }
.wl-card-type { font-size:9px; letter-spacing:0.2em; text-transform:uppercase; color:var(--gold); }
.wl-card-saved-date { font-size:9px; color:#5a5040; letter-spacing:0.04em; }
.wl-card-title {
  font-family:'Cormorant Garamond',serif;
  font-size:18px; color:var(--text); font-weight:500;
  line-height:1.3; margin-bottom:6px; cursor:pointer;
}
.wl-card-title:hover { color:var(--gold); }
.wl-card-loc  { font-size:11px; color:var(--muted); margin-bottom:8px; }
.wl-card-saved { font-size:10px; color:#5a5040; margin-bottom:6px; }
.wl-card-price {
  font-family:'Cormorant Garamond',serif;
  font-size:20px; color:var(--gold); font-weight:400; margin-bottom:0;
}
.wl-card-divider { height:1px; background:var(--border); margin:14px 0; }

.wl-card-actions { display:flex; align-items:center; justify-content:space-between; gap:8px; }
.wl-card-actions--list {
  flex-direction:column; align-items:stretch; padding:18px 18px 18px 0; gap:8px;
  justify-content:center; min-width:160px;
}
.wl-card-icon-group { display:flex; gap:6px; }

/* Buttons inside card */
.wl-btn-cart {
  flex:1; padding:8px 12px;
  background:rgba(201,168,76,0.1); border:1px solid rgba(201,168,76,0.3);
  color:var(--gold); cursor:pointer;
  font-family:'DM Sans',sans-serif; font-size:10px; font-weight:500;
  letter-spacing:0.1em; text-transform:uppercase; transition:all 0.2s;
  white-space:nowrap;
}
.wl-btn-cart:hover:not(.in-cart) { background:rgba(201,168,76,0.2); }
.wl-btn-cart.in-cart {
  background:rgba(88,214,141,0.1); border-color:rgba(88,214,141,0.3);
  color:var(--green); cursor:default;
}
.wl-icon-btn {
  width:34px; height:34px; display:flex; align-items:center; justify-content:center;
  background:rgba(255,255,255,0.04); border:1px solid var(--border);
  color:var(--muted); font-size:14px; text-decoration:none; cursor:pointer;
  transition:all 0.2s;
}
.wl-icon-btn:hover { border-color:var(--gold); color:var(--gold); }
.wl-icon-btn--remove:hover { border-color:rgba(224,82,82,0.5); color:var(--red); }

.wl-btn-gold-sm {
  padding:7px 14px; background:var(--gold); color:#080808;
  font-family:'DM Sans',sans-serif; font-size:10px; font-weight:600;
  letter-spacing:0.14em; text-transform:uppercase; border:none; cursor:pointer;
  transition:background 0.2s; white-space:nowrap;
}
.wl-btn-gold-sm:hover { background:var(--gold-light); }
.wl-btn-outline-sm {
  padding:7px 14px; background:transparent; border:1px solid var(--border);
  color:var(--muted); font-family:'DM Sans',sans-serif;
  font-size:10px; letter-spacing:0.1em; text-transform:uppercase;
  text-decoration:none; white-space:nowrap; transition:all 0.2s; display:inline-block;
}
.wl-btn-outline-sm:hover { border-color:var(--gold); color:var(--gold); }
.wl-btn-remove {
  padding:7px 14px; background:none;
  border:1px solid rgba(224,82,82,0.3); color:var(--red);
  font-family:'DM Sans',sans-serif; font-size:10px; letter-spacing:0.1em;
  text-transform:uppercase; cursor:pointer; transition:all 0.2s; white-space:nowrap;
}
.wl-btn-remove:hover { background:rgba(224,82,82,0.1); }

/* ── EMPTY ── */
.wl-empty {
  display:flex; flex-direction:column; align-items:center; justify-content:center;
  padding:100px 40px; text-align:center;
}
.wl-empty-icon { font-size:56px; color:rgba(201,168,76,0.2); margin-bottom:20px; }
.wl-empty-title {
  font-family:'Cormorant Garamond',serif;
  font-size:28px; color:var(--text); font-weight:400; margin-bottom:10px;
}
.wl-empty-sub { font-size:13px; color:var(--muted); margin-bottom:28px; }

/* ── BOTTOM BAR ── */
.wl-bottom-bar {
  display:flex; align-items:center; justify-content:space-between;
  padding:20px 64px; border-top:1px solid var(--border);
  background:var(--dark2); flex-wrap:wrap; gap:16px;
}
.wl-bottom-info { display:flex; align-items:center; gap:10px; }
.wl-bottom-count { font-size:13px; color:var(--text); }
.wl-bottom-sep   { color:var(--border); }
.wl-bottom-cart  { font-size:12px; color:var(--muted); }
.wl-bottom-actions { display:flex; gap:12px; }

/* ── BUTTONS ── */
.wl-btn-gold {
  padding:11px 24px; background:var(--gold); color:#080808;
  font-family:'DM Sans',sans-serif; font-size:11px; font-weight:600;
  letter-spacing:0.18em; text-transform:uppercase; text-decoration:none;
  display:inline-block; border:none; cursor:pointer;
  transition:background 0.25s, transform 0.2s;
}
.wl-btn-gold:hover { background:var(--gold-light); transform:translateY(-1px); }
.wl-btn-outline {
  padding:11px 22px; background:transparent; border:1px solid var(--border);
  color:var(--muted); font-family:'DM Sans',sans-serif;
  font-size:11px; letter-spacing:0.14em; text-transform:uppercase;
  text-decoration:none; display:inline-block; cursor:pointer; transition:all 0.25s;
}
.wl-btn-outline:hover { border-color:var(--gold); color:var(--gold); }

/* ── SKELETON ── */
.wl-skeleton { pointer-events:none; }
.wl-skel-line {
  border-radius:2px;
  background:linear-gradient(90deg,var(--dark4) 25%,#222 50%,var(--dark4) 75%);
  background-size:200% 100%;
  animation:wl-shimmer 1.4s ease infinite;
}
@keyframes wl-shimmer { from{background-position:200% 0} to{background-position:-200% 0} }

/* ── SPINNER ── */
.wl-spinner {
  width:14px; height:14px; border:2px solid rgba(8,8,8,0.3);
  border-top-color:#080808; border-radius:50%;
  animation:wl-spin 0.7s linear infinite; display:inline-block; flex-shrink:0;
}
@keyframes wl-spin { to{transform:rotate(360deg)} }

/* ── TOAST ── */
.wl-toast {
  position:fixed; bottom:28px; right:28px; z-index:9999;
  display:flex; align-items:center; gap:10px;
  padding:13px 20px; background:var(--dark2); border:1px solid var(--border);
  box-shadow:0 20px 50px rgba(0,0,0,0.6);
  font-family:'DM Sans',sans-serif; font-size:13px; color:var(--text);
  max-width:320px;
  animation:wl-tin 0.3s cubic-bezier(0.22,1,0.36,1) both;
}
.wl-toast--success { border-left:3px solid var(--gold); }
.wl-toast--error   { border-left:3px solid var(--red); }
.wl-toast--info    { border-left:3px solid var(--blue); }
.wl-toast-icon { font-size:14px; flex-shrink:0; }
.wl-toast--success .wl-toast-icon { color:var(--gold); }
.wl-toast--error   .wl-toast-icon { color:var(--red); }
.wl-toast--info    .wl-toast-icon { color:var(--blue); }
@keyframes wl-tin { from{opacity:0;transform:translateX(16px)} to{opacity:1;transform:translateX(0)} }

/* ── CONFIRM MODAL ── */
.wl-modal-bg {
  position:fixed; inset:0; z-index:9998;
  background:rgba(0,0,0,0.75);
  display:flex; align-items:center; justify-content:center;
  animation:wl-fade 0.2s ease;
}
@keyframes wl-fade { from{opacity:0} to{opacity:1} }
.wl-modal {
  background:var(--dark2); border:1px solid var(--border);
  padding:40px; max-width:420px; width:90%; text-align:center;
  box-shadow:0 40px 100px rgba(0,0,0,0.8);
  animation:wl-modal-in 0.3s cubic-bezier(0.22,1,0.36,1) both;
}
@keyframes wl-modal-in { from{opacity:0;transform:scale(0.93)} to{opacity:1;transform:scale(1)} }
.wl-modal-icon  { font-size:32px; color:var(--gold); margin-bottom:14px; }
.wl-modal-title {
  font-family:'Cormorant Garamond',serif;
  font-size:22px; color:var(--text); font-weight:400; margin-bottom:10px;
}
.wl-modal-msg  { font-size:13px; color:var(--muted); line-height:1.7; margin-bottom:28px; }
.wl-modal-actions { display:flex; gap:12px; justify-content:center; }
.wl-modal-cancel {
  padding:10px 24px; background:none; border:1px solid var(--border);
  color:var(--muted); cursor:pointer;
  font-family:'DM Sans',sans-serif; font-size:11px; letter-spacing:0.12em; text-transform:uppercase;
  transition:all 0.2s;
}
.wl-modal-cancel:hover { border-color:var(--gold); color:var(--gold); }
.wl-modal-ok {
  padding:10px 24px; border:none; cursor:pointer;
  font-family:'DM Sans',sans-serif; font-size:11px; font-weight:600;
  letter-spacing:0.14em; text-transform:uppercase; transition:all 0.2s;
}
.wl-modal-ok--danger { background:var(--red); color:#fff; }
.wl-modal-ok--danger:hover { background:#c0392b; }
.wl-modal-ok--gold   { background:var(--gold); color:#080808; }
.wl-modal-ok--gold:hover   { background:var(--gold-light); }

/* ── RESPONSIVE ── */
@media(max-width:1100px) { .wl-grid { grid-template-columns:repeat(2,1fr); } }
@media(max-width:768px) {
  .wl-hero, .wl-toolbar, .wl-bulk-bar, .wl-grid, .wl-bottom-bar { padding-left:24px; padding-right:24px; }
  .wl-grid { grid-template-columns:1fr; }
  .wl-card--list { flex-direction:column; }
  .wl-card--list .wl-card-img-wrap { width:100%; height:200px; }
  .wl-hero-stats { flex-wrap:wrap; }
  .wl-bulk-bar { top:0; }
}
`;