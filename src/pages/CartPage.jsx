import { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { usePropertyModal } from "../context/PropertyModalContext";

/* ══════════════════════════════════════════════════════════════
   CartPage.jsx — Persist Real Estate · Luxury Dark Gold Theme
   Features:
   · Fetch cart from DB on mount
   · Multi-select checkboxes with Select All / Deselect All
   · Floating bulk-action bar: Remove Selected / Move to Wishlist
   · Individual remove, individual add-to-wishlist, quick view
   · Order summary sidebar: total value, breakdown
   · Sort: Newest / Price Asc / Price Desc / Name A–Z
   · Filter: purpose (all/buy/rent), type
   · Grid / List view toggle
   · Proceed to Visit Request (passes selected IDs)
   · Skeleton loader, empty state, guest state
   · Toast notifications + confirm modal
   · No alert() / confirm() calls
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
  { val:"newest",     label:"Newest First" },
  { val:"oldest",     label:"Oldest First" },
  { val:"price_asc",  label:"Price: Low → High" },
  { val:"price_desc", label:"Price: High → Low" },
  { val:"name_az",    label:"Name: A → Z" },
];

/* ══ MAIN ══ */
export function CartPage({ cart, setCart, wishlist, setWishlist }) {
  const { openProperty } = usePropertyModal();
  const navigate         = useNavigate();
  const user             = getUser();

  const [loading,     setLoading]     = useState(true);
  const [selected,    setSelected]    = useState(new Set());
  const [sort,        setSort]        = useState("newest");
  const [purpose,     setPurpose]     = useState("all");
  const [typeFilter,  setTypeFilter]  = useState("All");
  const [view,        setView]        = useState("grid");
  const [toast,       setToast]       = useState(null);
  const [confirm,     setConfirm]     = useState(null);
  const [bulkLoading, setBulkLoading] = useState(false);

  /* ── fetch cart from DB ── */
  useEffect(() => {
    if (!user?.id) { setLoading(false); return; }
    axios.get(`http://localhost:5000/cart/${user.id}`)
      .then(r => setCart(Array.isArray(r.data) ? r.data : []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user?.id]);

  /* ── toast ── */
  function showToast(msg, type = "success") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }

  /* ── derived types ── */
  const allTypes = ["All", ...new Set(cart.map(p => p.type).filter(Boolean))];

  /* ── filter + sort ── */
  const filtered = cart
    .filter(p => {
      if (purpose !== "all" && p.purpose !== purpose) return false;
      if (typeFilter !== "All" && p.type !== typeFilter) return false;
      return true;
    })
    .sort((a, b) => {
      if (sort === "oldest")     return new Date(a.created_at) - new Date(b.created_at);
      if (sort === "price_asc")  return (a.price||0) - (b.price||0);
      if (sort === "price_desc") return (b.price||0) - (a.price||0);
      if (sort === "name_az")    return (a.title||"").localeCompare(b.title||"");
      return new Date(b.created_at||0) - new Date(a.created_at||0);
    });

  /* ── stats ── */
  const totalValue  = cart.reduce((s, p) => s + (p.price || 0), 0);
  const buyCount    = cart.filter(p => p.purpose === "buy").length;
  const rentCount   = cart.filter(p => p.purpose === "rent").length;
  const selValue    = [...selected].reduce((s, id) => {
    const p = cart.find(c => (c.property_id||c.id) === id);
    return s + (p?.price || 0);
  }, 0);
  const inWishlist  = (id) => wishlist.some(w => (w.property_id||w.id) === id);

  /* ── selection ── */
  const filteredIds  = new Set(filtered.map(p => p.property_id || p.id));
  const allSelected  = filtered.length > 0 && filtered.every(p => selected.has(p.property_id || p.id));
  const someSelected = selected.size > 0;

  function toggleSelect(id) {
    setSelected(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }
  function toggleSelectAll() {
    if (allSelected) {
      setSelected(prev => { const n = new Set(prev); filteredIds.forEach(id => n.delete(id)); return n; });
    } else {
      setSelected(prev => new Set([...prev, ...filteredIds]));
    }
  }
  function clearSelection() { setSelected(new Set()); }

  /* ── remove one ── */
  async function removeOne(propId) {
    try {
      await axios.delete("http://localhost:5000/cart", { data: { user_id: user.id, property_id: propId } });
      setCart(c => c.filter(p => (p.property_id||p.id) !== propId));
      setSelected(prev => { const n = new Set(prev); n.delete(propId); return n; });
      showToast("Removed from cart");
    } catch { showToast("Failed to remove", "error"); }
  }

  /* ── move one to wishlist ── */
  async function moveOneToWishlist(prop) {
    const pid = prop.property_id || prop.id;
    if (inWishlist(pid)) { showToast("Already in wishlist", "info"); return; }
    try {
      await axios.post("http://localhost:5000/api/wishlist", { user_id: user.id, property_id: pid });
      await axios.delete("http://localhost:5000/cart", { data: { user_id: user.id, property_id: pid } });
      setWishlist(w => [...w, { ...prop, property_id: pid }]);
      setCart(c => c.filter(p => (p.property_id||p.id) !== pid));
      showToast("Moved to wishlist ♡");
    } catch { showToast("Failed to move", "error"); }
  }

  /* ── clear all ── */
  async function clearAll() {
    try {
      await axios.delete("http://localhost:5000/cart/clear", { data: { user_id: user.id } });
      setCart([]);
      setSelected(new Set());
      showToast("Cart cleared");
    } catch { showToast("Failed to clear cart", "error"); }
  }

  /* ── bulk remove ── */
  async function bulkRemove() {
    setBulkLoading(true);
    const ids = [...selected];
    let removed = 0;
    for (const id of ids) {
      try {
        await axios.delete("http://localhost:5000/cart", { data: { user_id: user.id, property_id: id } });
        removed++;
      } catch {}
    }
    setCart(c => c.filter(p => !ids.includes(p.property_id||p.id)));
    setSelected(new Set());
    setBulkLoading(false);
    showToast(`${removed} propert${removed===1?"y":"ies"} removed`);
  }

  /* ── bulk move to wishlist ── */
  async function bulkMoveToWishlist() {
    setBulkLoading(true);
    const ids = [...selected].filter(id => !inWishlist(id));
    let moved = 0;
    for (const id of ids) {
      const prop = cart.find(p => (p.property_id||p.id) === id);
      if (!prop) continue;
      try {
        await axios.post("http://localhost:5000/api/wishlist", { user_id: user.id, property_id: id });
        await axios.delete("http://localhost:5000/cart", { data: { user_id: user.id, property_id: id } });
        setWishlist(w => [...w, { ...prop, property_id: id }]);
        moved++;
      } catch {}
    }
    setCart(c => c.filter(p => !ids.includes(p.property_id||p.id)));
    setSelected(new Set());
    setBulkLoading(false);
    showToast(`${moved} propert${moved===1?"y":"ies"} moved to wishlist`);
  }

  /* ── proceed to visit ── */
  function proceedToVisit() {
    const ids = someSelected ? [...selected] : cart.map(p => p.property_id||p.id);
    if (ids.length === 0) { showToast("No properties to visit", "info"); return; }
    navigate("/visit-request", { state: { selectedIds: ids } });
  }

  /* ─────── RENDER ─────── */
  return (
    <>
      <style>{CSS}</style>

      {/* Toast */}
      {toast && (
        <div className={`cp-toast cp-toast--${toast.type}`}>
          <span className="cp-toast-icon">
            {toast.type==="success"?"✓":toast.type==="info"?"ℹ":"✕"}
          </span>
          {toast.msg}
        </div>
      )}

      {/* Confirm Modal */}
      {confirm && (
        <div className="cp-modal-bg" onClick={() => setConfirm(null)}>
          <div className="cp-modal" onClick={e => e.stopPropagation()}>
            <div className="cp-modal-icon">{confirm.icon||"⚠"}</div>
            <div className="cp-modal-title">{confirm.title}</div>
            <div className="cp-modal-msg">{confirm.msg}</div>
            <div className="cp-modal-actions">
              <button className="cp-modal-cancel" onClick={() => setConfirm(null)}>Cancel</button>
              <button className={`cp-modal-ok cp-modal-ok--${confirm.type||"danger"}`}
                onClick={() => { confirm.onYes(); setConfirm(null); }}>
                {confirm.okLabel||"Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="cp-page">

        {/* ══ HERO ══ */}
        <div className="cp-hero">
          <div className="cp-hero-bg" />
          <div className="cp-hero-grid" />
          <div className="cp-hero-content">
            <div className="cp-hero-tag">My Selection</div>
            <h1 className="cp-hero-h1">Property <em>Cart</em></h1>
            <p className="cp-hero-sub">
              {cart.length === 0
                ? "Add properties to cart to schedule a visit."
                : `${cart.length} propert${cart.length===1?"y":"ies"} ready for visit request`}
            </p>
          </div>

          {/* Stats */}
          {cart.length > 0 && (
            <div className="cp-hero-stats">
              {[
                { val: cart.length,          lbl:"In Cart",    color:"var(--gold)" },
                { val: buyCount,             lbl:"For Sale",   color:"var(--gold)" },
                { val: rentCount,            lbl:"For Rent",   color:"#5dade2" },
                { val: fmtPrice(totalValue), lbl:"Total Value",color:"var(--gold)" },
              ].map(s => (
                <div className="cp-hero-stat" key={s.lbl}>
                  <div className="cp-hero-stat-val" style={{ color:s.color }}>{s.val}</div>
                  <div className="cp-hero-stat-lbl">{s.lbl}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ══ GUEST STATE ══ */}
        {!user && (
          <div className="cp-guest">
            <div className="cp-guest-icon">◻</div>
            <div className="cp-guest-title">Sign in to view your Cart</div>
            <div className="cp-guest-sub">Save and manage properties for your visit request.</div>
            <div className="cp-guest-actions">
              <a href="/login"  className="cp-btn-gold">Sign In</a>
              <a href="/signup" className="cp-btn-outline">Create Account</a>
            </div>
          </div>
        )}

        {user && (
          <div className="cp-body">

            {/* ══ LEFT — MAIN CONTENT ══ */}
            <div className="cp-main">

              {/* ── TOOLBAR ── */}
              <div className="cp-toolbar">
                <div className="cp-toolbar-left">
                  {filtered.length > 0 && (
                    <label className="cp-selectall">
                      <div
                        className={`cp-checkbox${allSelected?" checked":someSelected&&!allSelected?" indeterminate":""}`}
                        onClick={toggleSelectAll}>
                        {allSelected?"✓":someSelected&&!allSelected?"−":""}
                      </div>
                      <span className="cp-selectall-lbl">
                        {allSelected ? "Deselect All" : `Select All (${filtered.length})`}
                      </span>
                    </label>
                  )}
                  <span className="cp-results">
                    {loading ? "Loading…" : `${filtered.length} of ${cart.length} properties`}
                  </span>
                  {someSelected && (
                    <span className="cp-sel-badge">{selected.size} selected</span>
                  )}
                </div>

                <div className="cp-toolbar-right">
                  {/* Sort */}
                  <div className="cp-sel-wrap">
                    <select className="cp-select" value={sort} onChange={e => setSort(e.target.value)}>
                      {SORT_OPTS.map(o => <option key={o.val} value={o.val}>{o.label}</option>)}
                    </select>
                  </div>

                  {/* Purpose filter */}
                  <div className="cp-purpose-tabs">
                    {["all","buy","rent"].map(p => (
                      <button key={p}
                        className={`cp-purpose-btn${purpose===p?" active":""}`}
                        onClick={() => setPurpose(p)}>
                        {p==="all"?"All":p==="buy"?"For Sale":"For Rent"}
                      </button>
                    ))}
                  </div>

                  {/* Type filter */}
                  {allTypes.length > 2 && (
                    <div className="cp-sel-wrap">
                      <select className="cp-select" value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
                        {allTypes.map(t => <option key={t}>{t}</option>)}
                      </select>
                    </div>
                  )}

                  {/* View toggle */}
                  <div className="cp-view-toggle">
                    <button className={`cp-view-btn${view==="grid"?" active":""}`} onClick={() => setView("grid")}>⊞</button>
                    <button className={`cp-view-btn${view==="list"?" active":""}`} onClick={() => setView("list")}>☰</button>
                  </div>

                  {/* Clear all */}
                  {cart.length > 0 && (
                    <button className="cp-clear-btn" onClick={() => setConfirm({
                      icon:"◻", title:"Clear Cart",
                      msg:`Remove all ${cart.length} properties from your cart?`,
                      okLabel:"Clear Cart", type:"danger", onYes: clearAll,
                    })}>
                      ✕ Clear All
                    </button>
                  )}
                </div>
              </div>

              {/* ══ BULK BAR ══ */}
              <div className={`cp-bulk-bar${someSelected?" visible":""}`}>
                <div className="cp-bulk-left">
                  <div className="cp-bulk-count">
                    <span className="cp-bulk-num">{selected.size}</span>
                    <span className="cp-bulk-lbl">Selected</span>
                  </div>
                  {selValue > 0 && (
                    <div className="cp-bulk-val">{fmtPrice(selValue)}</div>
                  )}
                  <button className="cp-bulk-desel" onClick={clearSelection}>✕ Deselect</button>
                </div>
                <div className="cp-bulk-actions">
                  {/* Visit selected */}
                  <button className="cp-bulk-btn cp-bulk-btn--visit" onClick={proceedToVisit} disabled={bulkLoading}>
                    📅 Visit Selected ({selected.size})
                  </button>
                  {/* Move to wishlist */}
                  <button
                    className="cp-bulk-btn cp-bulk-btn--wish"
                    onClick={() => setConfirm({
                      icon:"♡", title:"Move to Wishlist",
                      msg:`Move ${selected.size} selected propert${selected.size===1?"y":"ies"} to your wishlist? They will be removed from cart.`,
                      okLabel:"Move", type:"gold", onYes: bulkMoveToWishlist,
                    })}
                    disabled={bulkLoading}>
                    ♡ Save to Wishlist
                  </button>
                  {/* Remove selected */}
                  <button
                    className="cp-bulk-btn cp-bulk-btn--remove"
                    onClick={() => setConfirm({
                      icon:"◻", title:"Remove Selected",
                      msg:`Remove ${selected.size} selected propert${selected.size===1?"y":"ies"} from cart?`,
                      okLabel:"Remove", type:"danger", onYes: bulkRemove,
                    })}
                    disabled={bulkLoading}>
                    {bulkLoading ? <span className="cp-spinner"/> : "✕"}
                    Remove ({selected.size})
                  </button>
                  {/* Quick view single */}
                  {selected.size === 1 && (
                    <button className="cp-bulk-btn cp-bulk-btn--view"
                      onClick={() => { openProperty([...selected][0]); clearSelection(); }}>
                      ◈ Quick View
                    </button>
                  )}
                </div>
              </div>

              {/* ══ LOADING ══ */}
              {loading && (
                <div className={`cp-grid${view==="list"?" cp-list":""}`}>
                  {Array(4).fill(0).map((_,i) => <SkeletonCard key={i} />)}
                </div>
              )}

              {/* ══ EMPTY STATE ══ */}
              {!loading && cart.length === 0 && (
                <div className="cp-empty">
                  <div className="cp-empty-icon">◻</div>
                  <div className="cp-empty-title">Your cart is empty</div>
                  <div className="cp-empty-sub">Browse properties and add them to your cart to request a visit.</div>
                  <a href="/properties" className="cp-btn-gold">Browse Properties →</a>
                </div>
              )}

              {/* ══ NO FILTER RESULTS ══ */}
              {!loading && cart.length > 0 && filtered.length === 0 && (
                <div className="cp-empty">
                  <div className="cp-empty-icon">⌕</div>
                  <div className="cp-empty-title">No matches</div>
                  <div className="cp-empty-sub">Try adjusting your filters.</div>
                  <button className="cp-btn-gold" onClick={() => { setPurpose("all"); setTypeFilter("All"); }}>
                    Clear Filters
                  </button>
                </div>
              )}

              {/* ══ GRID / LIST ══ */}
              {!loading && filtered.length > 0 && (
                <div className={`cp-grid${view==="list"?" cp-list":""}`}>
                  {filtered.map((prop, i) => {
                    const pid        = prop.property_id || prop.id;
                    const isSelected = selected.has(pid);
                    const isWished   = inWishlist(pid);
                    return (
                      <CartCard
                        key={pid||i}
                        prop={prop}
                        view={view}
                        isSelected={isSelected}
                        isWished={isWished}
                        onSelect={() => toggleSelect(pid)}
                        onRemove={() => setConfirm({
                          icon:"◻", title:"Remove Property",
                          msg:`Remove "${prop.title}" from your cart?`,
                          okLabel:"Remove", type:"danger",
                          onYes: () => removeOne(pid),
                        })}
                        onMoveToWishlist={() => moveOneToWishlist(prop)}
                        onView={() => openProperty(pid)}
                        addedOn={fmtDate(prop.created_at)}
                        animDelay={i * 55}
                      />
                    );
                  })}
                </div>
              )}
            </div>

            {/* ══ RIGHT — ORDER SUMMARY ══ */}
            {cart.length > 0 && (
              <div className="cp-sidebar">
                <div className="cp-summary">

                  <div className="cp-summary-title">
                    <span className="cp-summary-icon">◈</span>
                    Visit Summary
                  </div>

                  {/* Breakdown */}
                  <div className="cp-summary-rows">
                    <div className="cp-summary-row">
                      <span>Total Properties</span>
                      <span>{cart.length}</span>
                    </div>
                    <div className="cp-summary-row">
                      <span>For Sale</span>
                      <span>{buyCount}</span>
                    </div>
                    <div className="cp-summary-row">
                      <span>For Rent</span>
                      <span>{rentCount}</span>
                    </div>
                    {someSelected && (
                      <div className="cp-summary-row cp-summary-row--highlight">
                        <span>Selected</span>
                        <span>{selected.size}</span>
                      </div>
                    )}
                  </div>

                  <div className="cp-summary-sep" />

                  {/* Total value */}
                  <div className="cp-summary-total">
                    <div className="cp-summary-total-lbl">Combined Value</div>
                    <div className="cp-summary-total-val">{fmtPrice(totalValue)}</div>
                    {someSelected && selValue > 0 && (
                      <div className="cp-summary-sel-val">
                        Selected: {fmtPrice(selValue)}
                      </div>
                    )}
                  </div>

                  <div className="cp-summary-sep" />

                  {/* Property list in summary */}
                  <div className="cp-summary-props">
                    <div className="cp-summary-props-title">Properties in Cart</div>
                    {cart.slice(0, 5).map(p => {
                      const pid = p.property_id || p.id;
                      return (
                        <div key={pid}
                          className={`cp-summary-prop${selected.has(pid)?" cp-summary-prop--sel":""}`}
                          onClick={() => toggleSelect(pid)}>
                          <div className={`cp-summary-check${selected.has(pid)?" checked":""}`}>
                            {selected.has(pid) && "✓"}
                          </div>
                          <div className="cp-summary-prop-info">
                            <div className="cp-summary-prop-title">{p.title}</div>
                            <div className="cp-summary-prop-price">{fmtPrice(p.price)}</div>
                          </div>
                        </div>
                      );
                    })}
                    {cart.length > 5 && (
                      <div className="cp-summary-more">+{cart.length - 5} more properties</div>
                    )}
                  </div>

                  <div className="cp-summary-sep" />

                  {/* CTA Buttons */}
                  <button className="cp-btn-visit" onClick={proceedToVisit}>
                    <span>📅</span>
                    <span>{someSelected ? `Request Visit (${selected.size})` : "Request Property Visit"}</span>
                    <span className="cp-visit-arrow">→</span>
                  </button>

                  <button className="cp-btn-wishlist-all"
                    onClick={() => {
                      const unWished = cart.filter(p => !inWishlist(p.property_id||p.id));
                      if (unWished.length === 0) { showToast("All properties already in wishlist", "info"); return; }
                      setConfirm({
                        icon:"♡", title:"Save All to Wishlist",
                        msg:`Save all ${cart.length} properties to your wishlist?`,
                        okLabel:"Save All", type:"gold",
                        onYes: async () => {
                          for (const p of unWished) {
                            const pid = p.property_id||p.id;
                            try {
                              await axios.post("http://localhost:5000/api/wishlist", { user_id: user.id, property_id: pid });
                              setWishlist(w => [...w, { ...p, property_id: pid }]);
                            } catch {}
                          }
                          showToast(`${unWished.length} propert${unWished.length===1?"y":"ies"} saved to wishlist`);
                        },
                      });
                    }}>
                    ♡ Save All to Wishlist
                  </button>

                  {/* Info note */}
                  <div className="cp-summary-note">
                    <span>ℹ</span>
                    You can select specific properties above to visit only those, or visit all at once.
                  </div>
                </div>
              </div>
            )}

          </div>
        )}
      </div>
    </>
  );
}

/* ══ CART CARD ══ */
function CartCard({ prop, view, isSelected, isWished, onSelect, onRemove, onMoveToWishlist, onView, addedOn, animDelay }) {
  const [imgErr, setImgErr] = useState(false);

  if (view === "list") {
    return (
      <div className={`cp-card cp-card--list${isSelected?" cp-card--selected":""}`}
        style={{ animationDelay:`${animDelay}ms` }}>
        <div className={`cp-card-check${isSelected?" checked":""}`} onClick={onSelect}>
          {isSelected && "✓"}
        </div>
        <div className="cp-card-img-wrap" onClick={onView}>
          <img className="cp-card-img" src={imgErr ? IMG() : IMG(prop.image)}
            alt={prop.title} onError={() => setImgErr(true)} />
          <div className={`cp-card-badge cp-card-badge--${prop.purpose}`}>
            {prop.purpose==="buy"?"For Sale":"For Rent"}
          </div>
        </div>
        <div className="cp-card-body">
          <div className="cp-card-type">{prop.type}</div>
          <h3 className="cp-card-title" onClick={onView}>{prop.title}</h3>
          <div className="cp-card-loc">📍 {prop.location}</div>
          {prop.bedrooms > 0 && (
            <div className="cp-card-specs">
              <span>🛏 {prop.bedrooms} BHK</span>
              {prop.bathrooms > 0 && <span>🚿 {prop.bathrooms}</span>}
              {prop.area && <span>📐 {prop.area}</span>}
            </div>
          )}
          <div className="cp-card-price">{fmtPrice(prop.price)}</div>
          <div className="cp-card-added">Added {addedOn}</div>
        </div>
        <div className="cp-card-actions cp-card-actions--list">
          <button className="cp-btn-gold-sm" onClick={onView}>Quick View</button>
          <a href={`/property/${prop.property_id||prop.id}`} className="cp-btn-outline-sm">Details →</a>
          <button className={`cp-btn-wish${isWished?" wished":""}`} onClick={onMoveToWishlist}>
            {isWished ? "♥ Wishlisted" : "♡ Wishlist"}
          </button>
          <button className="cp-btn-remove-sm" onClick={onRemove}>✕ Remove</button>
        </div>
      </div>
    );
  }

  return (
    <div className={`cp-card${isSelected?" cp-card--selected":""}`}
      style={{ animationDelay:`${animDelay}ms` }}>

      {/* Checkbox */}
      <div className={`cp-card-check${isSelected?" checked":""}`} onClick={onSelect}>
        {isSelected && "✓"}
      </div>

      {/* Image */}
      <div className="cp-card-img-wrap" onClick={onView}>
        <img className="cp-card-img" src={imgErr ? IMG() : IMG(prop.image)}
          alt={prop.title} onError={() => setImgErr(true)} />
        <div className={`cp-card-badge cp-card-badge--${prop.purpose}`}>
          {prop.purpose==="buy"?"For Sale":"For Rent"}
        </div>
        {prop.featured===1 && <div className="cp-card-featured">★ Featured</div>}
        <div className="cp-card-img-overlay">
          <button className="cp-overlay-btn" onClick={onView}>Quick View</button>
        </div>
      </div>

      {/* Body */}
      <div className="cp-card-body">
        <div className="cp-card-row1">
          <div className="cp-card-type">{prop.type}</div>
          <div className="cp-card-added-date">{addedOn}</div>
        </div>
        <h3 className="cp-card-title">{prop.title}</h3>
        <div className="cp-card-loc">📍 {prop.location}</div>

        {/* Specs row */}
        {(prop.bedrooms > 0 || prop.area) && (
          <div className="cp-card-specs">
            {prop.bedrooms > 0 && <span>🛏 {prop.bedrooms} BHK</span>}
            {prop.bathrooms > 0 && <span>🚿 {prop.bathrooms}</span>}
            {prop.area && <span>📐 {prop.area}</span>}
          </div>
        )}

        <div className="cp-card-price">{fmtPrice(prop.price)}</div>
        <div className="cp-card-divider" />

        <div className="cp-card-actions">
          <a href={`/property/${prop.property_id||prop.id}`} className="cp-btn-gold-sm">Details →</a>
          <div className="cp-card-icons">
            <button className={`cp-icon-btn cp-icon-btn--wish${isWished?" wished":""}`}
              onClick={onMoveToWishlist} title={isWished?"In Wishlist":"Save to Wishlist"}>
              {isWished?"♥":"♡"}
            </button>
            <button className="cp-icon-btn cp-icon-btn--remove" onClick={onRemove} title="Remove">✕</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══ SKELETON ══ */
function SkeletonCard() {
  return (
    <div className="cp-card cp-skeleton">
      <div style={{ background:"#1C1C1C", aspectRatio:"4/3" }} />
      <div className="cp-card-body">
        <div className="cp-skel-line" style={{ width:"40%", height:10 }} />
        <div className="cp-skel-line" style={{ width:"85%", height:16, marginTop:8 }} />
        <div className="cp-skel-line" style={{ width:"55%", height:10, marginTop:6 }} />
        <div className="cp-skel-line" style={{ width:"30%", height:20, marginTop:12 }} />
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   CSS
══════════════════════════════════════════════════════════════ */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;1,400&family=DM+Sans:wght@300;400;500;600&display=swap');

*,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}

:root{
  --gold:#C9A84C;--gold-light:#E8CB7D;
  --dark:#0D0D0D;--dark2:#111111;--dark3:#161616;--dark4:#1C1C1C;
  --text:#F5F0E8;--muted:#A09880;--border:rgba(201,168,76,0.18);
  --red:#e05252;--green:#58d68d;--blue:#5dade2;
}

.cp-page{min-height:100vh;background:var(--dark);font-family:'DM Sans',sans-serif;padding-top:130px;}

/* ── HERO ── */
.cp-hero{
  position:relative;overflow:hidden;background:var(--dark2);
  border-bottom:1px solid var(--border);padding:64px 64px 0;
}
.cp-hero-bg{position:absolute;inset:0;background:linear-gradient(135deg,rgba(201,168,76,0.08) 0%,transparent 55%);pointer-events:none;}
.cp-hero-grid{
  position:absolute;inset:0;
  background-image:linear-gradient(rgba(201,168,76,0.03) 1px,transparent 1px),linear-gradient(90deg,rgba(201,168,76,0.03) 1px,transparent 1px);
  background-size:48px 48px;pointer-events:none;
}
.cp-hero-content{position:relative;z-index:2;max-width:640px;}
.cp-hero-tag{font-size:9px;letter-spacing:.30em;text-transform:uppercase;color:var(--gold);margin-bottom:14px;display:flex;align-items:center;gap:10px;}
.cp-hero-tag::before{content:'';width:28px;height:1px;background:var(--gold);}
.cp-hero-h1{font-family:'Cormorant Garamond',serif;font-size:clamp(34px,5vw,58px);font-weight:400;color:var(--text);letter-spacing:.02em;line-height:1.08;margin-bottom:12px;}
.cp-hero-h1 em{font-style:italic;color:var(--gold);}
.cp-hero-sub{font-size:13px;color:var(--muted);}

.cp-hero-stats{position:relative;z-index:2;display:flex;gap:0;margin-top:40px;border-top:1px solid var(--border);border-left:1px solid var(--border);background:rgba(0,0,0,0.25);width:fit-content;}
.cp-hero-stat{padding:16px 28px;border-right:1px solid var(--border);text-align:center;}
.cp-hero-stat-val{font-family:'Cormorant Garamond',serif;font-size:26px;font-weight:400;line-height:1;}
.cp-hero-stat-lbl{font-size:9px;letter-spacing:.18em;text-transform:uppercase;color:var(--muted);margin-top:4px;}

/* ── GUEST ── */
.cp-guest{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:100px 40px;text-align:center;}
.cp-guest-icon{font-size:56px;color:rgba(201,168,76,0.2);margin-bottom:20px;}
.cp-guest-title{font-family:'Cormorant Garamond',serif;font-size:28px;color:var(--text);font-weight:400;margin-bottom:10px;}
.cp-guest-sub{font-size:13px;color:var(--muted);margin-bottom:28px;}
.cp-guest-actions{display:flex;gap:14px;}

/* ── BODY LAYOUT ── */
.cp-body{display:grid;grid-template-columns:1fr 360px;gap:0;align-items:start;padding:0;}

/* ── TOOLBAR ── */
.cp-toolbar{
  display:flex;align-items:center;justify-content:space-between;
  padding:16px 40px;border-bottom:1px solid var(--border);
  background:var(--dark2);gap:14px;flex-wrap:wrap;
}
.cp-toolbar-left{display:flex;align-items:center;gap:14px;flex-wrap:wrap;}
.cp-toolbar-right{display:flex;align-items:center;gap:10px;flex-wrap:wrap;}

.cp-selectall{display:flex;align-items:center;gap:10px;cursor:pointer;}
.cp-checkbox{width:18px;height:18px;border:1px solid var(--border);background:transparent;display:flex;align-items:center;justify-content:center;font-size:10px;color:var(--gold);cursor:pointer;transition:all .2s;flex-shrink:0;}
.cp-checkbox.checked{background:var(--gold);border-color:var(--gold);color:#080808;}
.cp-checkbox.indeterminate{background:rgba(201,168,76,0.2);border-color:var(--gold);color:var(--gold);}
.cp-selectall-lbl{font-size:11px;color:var(--muted);letter-spacing:.08em;text-transform:uppercase;cursor:pointer;}
.cp-results{font-size:11px;color:var(--muted);letter-spacing:.06em;}
.cp-sel-badge{font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:var(--gold);background:rgba(201,168,76,0.12);border:1px solid rgba(201,168,76,0.3);padding:4px 10px;}

.cp-sel-wrap{position:relative;}
.cp-select{appearance:none;background:var(--dark3);border:1px solid var(--border);color:var(--muted);font-family:'DM Sans',sans-serif;font-size:11px;letter-spacing:.06em;padding:8px 28px 8px 12px;cursor:pointer;outline:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%23A09880' stroke-width='1.5' fill='none'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 8px center;transition:border-color .2s;}
.cp-select:focus{border-color:var(--gold);}
.cp-select option{background:var(--dark2);color:var(--text);}

.cp-purpose-tabs{display:flex;gap:0;border:1px solid var(--border);}
.cp-purpose-btn{padding:8px 12px;background:none;border:none;border-right:1px solid var(--border);cursor:pointer;font-family:'DM Sans',sans-serif;font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);transition:all .2s;}
.cp-purpose-btn:last-child{border-right:none;}
.cp-purpose-btn:hover{color:var(--text);}
.cp-purpose-btn.active{color:var(--gold);background:rgba(201,168,76,0.1);}

.cp-view-toggle{display:flex;gap:0;border:1px solid var(--border);}
.cp-view-btn{width:34px;height:34px;display:flex;align-items:center;justify-content:center;background:none;border:none;border-right:1px solid var(--border);color:var(--muted);font-size:16px;cursor:pointer;transition:all .2s;}
.cp-view-btn:last-child{border-right:none;}
.cp-view-btn:hover,.cp-view-btn.active{color:var(--gold);background:rgba(201,168,76,0.08);}

.cp-clear-btn{padding:8px 14px;background:none;border:1px solid rgba(224,82,82,0.3);color:var(--red);font-family:'DM Sans',sans-serif;font-size:10px;letter-spacing:.1em;text-transform:uppercase;cursor:pointer;transition:all .2s;}
.cp-clear-btn:hover{background:rgba(224,82,82,0.1);}

/* ── BULK BAR ── */
.cp-bulk-bar{
  position:sticky;top:80px;z-index:500;
  display:flex;align-items:center;justify-content:space-between;gap:16px;
  padding:13px 40px;background:var(--dark3);border-bottom:2px solid var(--gold);
  box-shadow:0 8px 32px rgba(0,0,0,0.5);
  transform:translateY(-100%);opacity:0;pointer-events:none;
  transition:transform .3s cubic-bezier(0.22,1,0.36,1),opacity .3s ease;
  flex-wrap:wrap;
}
.cp-bulk-bar.visible{transform:translateY(0);opacity:1;pointer-events:all;}
.cp-bulk-left{display:flex;align-items:center;gap:14px;}
.cp-bulk-count{display:flex;align-items:baseline;gap:6px;}
.cp-bulk-num{font-family:'Cormorant Garamond',serif;font-size:28px;color:var(--gold);font-weight:400;line-height:1;}
.cp-bulk-lbl{font-size:10px;color:var(--muted);letter-spacing:.14em;text-transform:uppercase;}
.cp-bulk-val{font-family:'Cormorant Garamond',serif;font-size:18px;color:var(--gold);font-weight:400;}
.cp-bulk-desel{font-size:10px;color:var(--muted);background:none;border:1px solid var(--border);padding:5px 10px;cursor:pointer;letter-spacing:.1em;text-transform:uppercase;transition:all .2s;}
.cp-bulk-desel:hover{color:var(--text);border-color:var(--gold);}

.cp-bulk-actions{display:flex;gap:8px;flex-wrap:wrap;}
.cp-bulk-btn{display:flex;align-items:center;gap:8px;padding:10px 18px;border:none;cursor:pointer;font-family:'DM Sans',sans-serif;font-size:10px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;transition:all .25s;white-space:nowrap;}
.cp-bulk-btn:disabled{opacity:.45;cursor:not-allowed;}
.cp-bulk-btn--visit{background:var(--gold);color:#080808;}
.cp-bulk-btn--visit:hover:not(:disabled){background:var(--gold-light);transform:translateY(-1px);}
.cp-bulk-btn--wish{background:rgba(201,168,76,0.1);border:1px solid rgba(201,168,76,0.3);color:var(--gold);}
.cp-bulk-btn--wish:hover:not(:disabled){background:rgba(201,168,76,0.2);}
.cp-bulk-btn--remove{background:rgba(224,82,82,0.1);border:1px solid rgba(224,82,82,0.3);color:var(--red);}
.cp-bulk-btn--remove:hover:not(:disabled){background:rgba(224,82,82,0.22);}
.cp-bulk-btn--view{background:rgba(255,255,255,0.04);border:1px solid var(--border);color:var(--muted);}
.cp-bulk-btn--view:hover:not(:disabled){border-color:var(--gold);color:var(--gold);}

/* ── GRID ── */
.cp-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:20px;padding:32px 40px;}
.cp-list{grid-template-columns:1fr !important;gap:14px !important;}

/* ── CARD ── */
.cp-card{background:var(--dark2);border:1px solid var(--border);overflow:hidden;position:relative;transition:transform .3s ease,border-color .3s ease,box-shadow .3s ease;animation:cp-card-in .4s cubic-bezier(0.22,1,0.36,1) both;}
@keyframes cp-card-in{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
.cp-card:hover{transform:translateY(-4px);border-color:rgba(201,168,76,0.4);box-shadow:0 16px 50px rgba(0,0,0,0.4);}
.cp-card--selected{border-color:var(--gold)!important;box-shadow:0 0 0 2px rgba(201,168,76,0.3),0 16px 40px rgba(0,0,0,0.4)!important;}
.cp-card--list{display:flex;flex-direction:row;}
.cp-card--list .cp-card-img-wrap{width:220px;flex-shrink:0;aspect-ratio:auto;height:180px;}

.cp-card-check{position:absolute;top:12px;left:12px;z-index:10;width:22px;height:22px;background:rgba(0,0,0,0.7);border:1.5px solid rgba(201,168,76,0.5);display:flex;align-items:center;justify-content:center;font-size:11px;cursor:pointer;font-weight:700;transition:all .2s;}
.cp-card-check:hover{border-color:var(--gold);}
.cp-card-check.checked{background:var(--gold);border-color:var(--gold);color:#080808;}

.cp-card-img-wrap{position:relative;aspect-ratio:4/3;overflow:hidden;cursor:pointer;}
.cp-card-img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .5s ease;}
.cp-card:hover .cp-card-img{transform:scale(1.05);}
.cp-card-img-overlay{position:absolute;inset:0;background:rgba(0,0,0,0.5);display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity .3s;}
.cp-card:hover .cp-card-img-overlay{opacity:1;}
.cp-overlay-btn{padding:9px 20px;border:1px solid var(--gold);color:var(--gold);background:rgba(0,0,0,0.6);cursor:pointer;font-family:'DM Sans',sans-serif;font-size:10px;font-weight:500;letter-spacing:.14em;text-transform:uppercase;transition:all .2s;}
.cp-overlay-btn:hover{background:var(--gold);color:#080808;}

.cp-card-badge{position:absolute;bottom:12px;left:12px;font-size:8px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;padding:3px 8px;}
.cp-card-badge--buy{background:var(--gold);color:#080808;}
.cp-card-badge--rent{background:#3498db;color:#fff;}
.cp-card-featured{position:absolute;top:12px;right:12px;background:rgba(0,0,0,0.75);border:1px solid rgba(201,168,76,0.4);color:var(--gold);font-size:9px;padding:3px 8px;}

.cp-card-body{padding:18px;flex:1;}
.cp-card-row1{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;}
.cp-card-type{font-size:9px;letter-spacing:.2em;text-transform:uppercase;color:var(--gold);}
.cp-card-added-date,.cp-card-added{font-size:9px;color:#5a5040;letter-spacing:.04em;}
.cp-card-title{font-family:'Cormorant Garamond',serif;font-size:17px;color:var(--text);font-weight:500;line-height:1.3;margin-bottom:6px;cursor:pointer;}
.cp-card-title:hover{color:var(--gold);}
.cp-card-loc{font-size:11px;color:var(--muted);margin-bottom:7px;}
.cp-card-specs{display:flex;gap:12px;font-size:10px;color:var(--muted);margin-bottom:8px;flex-wrap:wrap;}
.cp-card-price{font-family:'Cormorant Garamond',serif;font-size:20px;color:var(--gold);font-weight:400;}
.cp-card-divider{height:1px;background:var(--border);margin:12px 0;}

.cp-card-actions{display:flex;align-items:center;justify-content:space-between;gap:8px;}
.cp-card-actions--list{flex-direction:column;align-items:stretch;padding:18px 18px 18px 0;gap:7px;justify-content:center;min-width:150px;}
.cp-card-icons{display:flex;gap:6px;}

.cp-btn-gold-sm{padding:7px 14px;background:var(--gold);color:#080808;font-family:'DM Sans',sans-serif;font-size:10px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;border:none;cursor:pointer;transition:background .2s;text-decoration:none;white-space:nowrap;display:inline-block;}
.cp-btn-gold-sm:hover{background:var(--gold-light);}
.cp-btn-outline-sm{padding:7px 14px;background:transparent;border:1px solid var(--border);color:var(--muted);font-family:'DM Sans',sans-serif;font-size:10px;letter-spacing:.1em;text-transform:uppercase;text-decoration:none;white-space:nowrap;transition:all .2s;display:inline-block;}
.cp-btn-outline-sm:hover{border-color:var(--gold);color:var(--gold);}
.cp-btn-wish{padding:7px 14px;background:rgba(201,168,76,0.08);border:1px solid rgba(201,168,76,0.25);color:var(--gold);font-family:'DM Sans',sans-serif;font-size:10px;letter-spacing:.1em;text-transform:uppercase;cursor:pointer;transition:all .2s;white-space:nowrap;}
.cp-btn-wish.wished{color:var(--red);border-color:rgba(224,82,82,0.3);background:rgba(224,82,82,0.06);cursor:default;}
.cp-btn-wish:hover:not(.wished){background:rgba(201,168,76,0.18);}
.cp-btn-remove-sm{padding:7px 14px;background:none;border:1px solid rgba(224,82,82,0.3);color:var(--red);font-family:'DM Sans',sans-serif;font-size:10px;letter-spacing:.1em;text-transform:uppercase;cursor:pointer;transition:all .2s;white-space:nowrap;}
.cp-btn-remove-sm:hover{background:rgba(224,82,82,0.1);}
.cp-icon-btn{width:34px;height:34px;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,0.04);border:1px solid var(--border);color:var(--muted);font-size:14px;cursor:pointer;transition:all .2s;}
.cp-icon-btn--wish:hover{border-color:rgba(201,168,76,0.5);color:var(--gold);}
.cp-icon-btn--wish.wished{color:var(--red);border-color:rgba(224,82,82,0.3);background:rgba(224,82,82,0.06);}
.cp-icon-btn--remove:hover{border-color:rgba(224,82,82,0.5);color:var(--red);}

/* ── SIDEBAR ── */
.cp-sidebar{
  border-left:1px solid var(--border);
  position:sticky;top:130px;
  max-height:calc(100vh - 130px);
  overflow-y:auto;
  scrollbar-width:thin;scrollbar-color:var(--border) transparent;
}
.cp-summary{padding:32px;}
.cp-summary-title{font-family:'Cormorant Garamond',serif;font-size:20px;color:var(--text);font-weight:500;letter-spacing:.04em;margin-bottom:24px;display:flex;align-items:center;gap:10px;}
.cp-summary-icon{color:var(--gold);}

.cp-summary-rows{display:flex;flex-direction:column;gap:0;}
.cp-summary-row{display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid rgba(201,168,76,0.07);font-size:12px;color:var(--muted);}
.cp-summary-row span:last-child{color:var(--text);font-weight:500;}
.cp-summary-row--highlight span{color:var(--gold)!important;}
.cp-summary-sep{height:1px;background:var(--border);margin:18px 0;}

.cp-summary-total{text-align:center;}
.cp-summary-total-lbl{font-size:9px;letter-spacing:.2em;text-transform:uppercase;color:var(--muted);margin-bottom:8px;}
.cp-summary-total-val{font-family:'Cormorant Garamond',serif;font-size:32px;color:var(--gold);font-weight:400;}
.cp-summary-sel-val{font-size:11px;color:var(--muted);margin-top:4px;}

.cp-summary-props-title{font-size:9px;letter-spacing:.18em;text-transform:uppercase;color:var(--muted);margin-bottom:12px;}
.cp-summary-prop{display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid rgba(201,168,76,0.07);cursor:pointer;transition:background .2s;border-radius:0;}
.cp-summary-prop:last-of-type{border-bottom:none;}
.cp-summary-prop:hover{background:rgba(201,168,76,0.04);}
.cp-summary-prop--sel{background:rgba(201,168,76,0.06);}
.cp-summary-check{width:16px;height:16px;border:1px solid rgba(201,168,76,0.3);background:transparent;display:flex;align-items:center;justify-content:center;font-size:9px;flex-shrink:0;color:var(--gold);}
.cp-summary-check.checked{background:var(--gold);border-color:var(--gold);color:#080808;}
.cp-summary-prop-info{flex:1;min-width:0;}
.cp-summary-prop-title{font-size:12px;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.cp-summary-prop-price{font-size:11px;color:var(--gold);margin-top:1px;}
.cp-summary-more{font-size:10px;color:var(--muted);text-align:center;padding:8px 0;letter-spacing:.06em;}

.cp-btn-visit{width:100%;padding:14px;background:var(--gold);color:#080808;border:none;cursor:pointer;font-family:'DM Sans',sans-serif;font-size:11px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;display:flex;align-items:center;justify-content:center;gap:10px;position:relative;overflow:hidden;transition:background .3s,transform .2s;margin-bottom:10px;}
.cp-btn-visit::before{content:'';position:absolute;inset:0;background:linear-gradient(105deg,transparent 40%,rgba(255,255,255,0.15) 50%,transparent 60%);transform:translateX(-100%);transition:transform .55s ease;}
.cp-btn-visit:hover::before{transform:translateX(100%);}
.cp-btn-visit:hover{background:var(--gold-light);transform:translateY(-1px);}
.cp-visit-arrow{font-size:16px;transition:transform .25s;}
.cp-btn-visit:hover .cp-visit-arrow{transform:translateX(4px);}

.cp-btn-wishlist-all{width:100%;padding:11px;background:transparent;border:1px solid rgba(201,168,76,0.25);color:var(--muted);cursor:pointer;font-family:'DM Sans',sans-serif;font-size:10px;letter-spacing:.14em;text-transform:uppercase;transition:all .25s;margin-bottom:16px;}
.cp-btn-wishlist-all:hover{border-color:var(--gold);color:var(--gold);}

.cp-summary-note{font-size:10px;color:#5a5040;line-height:1.6;letter-spacing:.04em;display:flex;align-items:flex-start;gap:6px;}
.cp-summary-note span{flex-shrink:0;margin-top:1px;}

/* ── EMPTY ── */
.cp-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:80px 40px;text-align:center;grid-column:1/-1;}
.cp-empty-icon{font-size:52px;color:rgba(201,168,76,0.2);margin-bottom:20px;}
.cp-empty-title{font-family:'Cormorant Garamond',serif;font-size:26px;color:var(--text);font-weight:400;margin-bottom:10px;}
.cp-empty-sub{font-size:13px;color:var(--muted);margin-bottom:28px;}

/* ── BUTTONS ── */
.cp-btn-gold{padding:11px 24px;background:var(--gold);color:#080808;font-family:'DM Sans',sans-serif;font-size:11px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;text-decoration:none;display:inline-block;border:none;cursor:pointer;transition:background .25s,transform .2s;}
.cp-btn-gold:hover{background:var(--gold-light);transform:translateY(-1px);}
.cp-btn-outline{padding:11px 22px;background:transparent;border:1px solid var(--border);color:var(--muted);font-family:'DM Sans',sans-serif;font-size:11px;letter-spacing:.14em;text-transform:uppercase;text-decoration:none;display:inline-block;cursor:pointer;transition:all .25s;}
.cp-btn-outline:hover{border-color:var(--gold);color:var(--gold);}

/* ── SKELETON ── */
.cp-skeleton{pointer-events:none;}
.cp-skel-line{border-radius:2px;background:linear-gradient(90deg,var(--dark4) 25%,#222 50%,var(--dark4) 75%);background-size:200% 100%;animation:cp-shimmer 1.4s ease infinite;}
@keyframes cp-shimmer{from{background-position:200% 0}to{background-position:-200% 0}}

/* ── SPINNER ── */
.cp-spinner{width:13px;height:13px;border:2px solid rgba(8,8,8,0.3);border-top-color:#080808;border-radius:50%;animation:cp-spin .7s linear infinite;display:inline-block;flex-shrink:0;}
@keyframes cp-spin{to{transform:rotate(360deg)}}

/* ── TOAST ── */
.cp-toast{position:fixed;bottom:28px;right:28px;z-index:9999;display:flex;align-items:center;gap:10px;padding:13px 20px;background:var(--dark2);border:1px solid var(--border);box-shadow:0 20px 50px rgba(0,0,0,0.6);font-family:'DM Sans',sans-serif;font-size:13px;color:var(--text);max-width:320px;animation:cp-tin .3s cubic-bezier(0.22,1,0.36,1) both;}
.cp-toast--success{border-left:3px solid var(--gold);}
.cp-toast--error{border-left:3px solid var(--red);}
.cp-toast--info{border-left:3px solid var(--blue);}
.cp-toast-icon{font-size:14px;flex-shrink:0;}
.cp-toast--success .cp-toast-icon{color:var(--gold);}
.cp-toast--error .cp-toast-icon{color:var(--red);}
.cp-toast--info .cp-toast-icon{color:var(--blue);}
@keyframes cp-tin{from{opacity:0;transform:translateX(16px)}to{opacity:1;transform:translateX(0)}}

/* ── CONFIRM MODAL ── */
.cp-modal-bg{position:fixed;inset:0;z-index:9998;background:rgba(0,0,0,0.75);display:flex;align-items:center;justify-content:center;animation:cp-fade .2s ease;}
@keyframes cp-fade{from{opacity:0}to{opacity:1}}
.cp-modal{background:var(--dark2);border:1px solid var(--border);padding:40px;max-width:420px;width:90%;text-align:center;box-shadow:0 40px 100px rgba(0,0,0,0.8);animation:cp-modal-in .3s cubic-bezier(0.22,1,0.36,1) both;}
@keyframes cp-modal-in{from{opacity:0;transform:scale(0.93)}to{opacity:1;transform:scale(1)}}
.cp-modal-icon{font-size:32px;color:var(--gold);margin-bottom:14px;}
.cp-modal-title{font-family:'Cormorant Garamond',serif;font-size:22px;color:var(--text);font-weight:400;margin-bottom:10px;}
.cp-modal-msg{font-size:13px;color:var(--muted);line-height:1.7;margin-bottom:28px;}
.cp-modal-actions{display:flex;gap:12px;justify-content:center;}
.cp-modal-cancel{padding:10px 24px;background:none;border:1px solid var(--border);color:var(--muted);cursor:pointer;font-family:'DM Sans',sans-serif;font-size:11px;letter-spacing:.12em;text-transform:uppercase;transition:all .2s;}
.cp-modal-cancel:hover{border-color:var(--gold);color:var(--gold);}
.cp-modal-ok{padding:10px 24px;border:none;cursor:pointer;font-family:'DM Sans',sans-serif;font-size:11px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;transition:all .2s;}
.cp-modal-ok--danger{background:var(--red);color:#fff;}
.cp-modal-ok--danger:hover{background:#c0392b;}
.cp-modal-ok--gold{background:var(--gold);color:#080808;}
.cp-modal-ok--gold:hover{background:var(--gold-light);}

/* ── RESPONSIVE ── */
@media(max-width:1100px){.cp-body{grid-template-columns:1fr;}.cp-sidebar{position:static;max-height:none;border-left:none;border-top:1px solid var(--border);}}
@media(max-width:768px){
  .cp-hero,.cp-toolbar,.cp-bulk-bar,.cp-grid,.cp-summary{padding-left:24px;padding-right:24px;}
  .cp-grid{grid-template-columns:1fr;}
  .cp-card--list{flex-direction:column;}
  .cp-card--list .cp-card-img-wrap{width:100%;height:200px;}
  .cp-hero-stats{flex-wrap:wrap;}
  .cp-bulk-bar{top:0;}
}
`;