import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState, useRef, useCallback } from "react";
import axios from "axios";

/* ══════════════════════════════════════════════════════════════
   PropertyDetails.jsx — Persist Real Estate · Luxury Dark Gold
   Features:
   · Full image gallery with lightbox (keyboard nav)
   · Add to Cart / Wishlist (DB + localStorage sync)
   · Share (copy link / native share)
   · Compare: add up to 3 properties side-by-side modal
   · Similar property suggestions (same type/location)
   · Sticky action bar on scroll
   · Specs grid: beds/baths/area/garage/year/status
   · Amenity icons
   · Video player
   · Toast notifications
   · Skeleton loader
   · Recently viewed (localStorage)
   · EMI calculator
   · Visit request quick-link
══════════════════════════════════════════════════════════════ */

/* ── helpers ── */
const getUser  = () => { try { return JSON.parse(localStorage.getItem("user")); } catch { return null; } };
const fmtPrice = (p) => {
  if (!p && p !== 0) return "Price on Request";
  if (p >= 10000000) return `₹${(p / 10000000).toFixed(2)} Cr`;
  if (p >= 100000)   return `₹${(p / 100000).toFixed(2)} L`;
  return `₹${Number(p).toLocaleString("en-IN")}`;
};
const IMG  = (n) => n ? `http://localhost:5000/uploads/${n}`   : "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=900&auto=format&fit=crop&q=80";
const VID  = (n) => n ? `http://localhost:5000/videos/${n}`    : null;

const AMENITY_ICONS = {
  "Swimming Pool":"🏊","Gym":"🏋","Parking":"🚗","CCTV":"📷",
  "Lift":"🛗","Security":"🔒","Garden":"🌿","Wi-Fi":"📶",
  "Power Backup":"⚡","Clubhouse":"🏛","Playground":"🎡",
};

/* ══ MAIN COMPONENT ══ */
export default function PropertyDetails() {
  const { id }      = useParams();
  const navigate    = useNavigate();
  const user        = getUser();

  /* ── data ── */
  const [data,        setData]        = useState(null);
  const [loading,     setLoading]     = useState(true);
  const [similar,     setSimilar]     = useState([]);
  const [allProps,    setAllProps]    = useState([]);

  /* ── UI state ── */
  const [activeImg,   setActiveImg]   = useState(0);
  const [lightbox,    setLightbox]    = useState(false);
  const [lightIdx,    setLightIdx]    = useState(0);
  const [activeTab,   setActiveTab]   = useState("overview");
  const [stickyBar,   setStickyBar]   = useState(false);
  const [toast,       setToast]       = useState(null);

  /* ── wishlist / cart ── */
  const [inWishlist,  setInWishlist]  = useState(false);
  const [inCart,      setInCart]      = useState(false);
  const [wlLoading,   setWlLoading]   = useState(false);
  const [cartLoading, setCartLoading] = useState(false);

  /* ── compare ── */
  const [compareList, setCompareList] = useState(() => {
    try { return JSON.parse(localStorage.getItem("compare_list") || "[]"); } catch { return []; }
  });
  const [compareModal,setCompareModal]= useState(false);

  /* ── EMI calculator ── */
  const [emi, setEmi] = useState({ principal: "", rate: "8.5", tenure: "20", result: null });

  const heroRef  = useRef(null);

  /* ── fetch main property ── */
  useEffect(() => {
    setLoading(true);
    setActiveImg(0);
    axios.get(`http://localhost:5000/property/${id}`)
      .then(res => {
        setData(res.data);
        // check wishlist / cart from localStorage
        const wl = JSON.parse(localStorage.getItem("wishlist") || "[]");
        const ct = JSON.parse(localStorage.getItem("cart")     || "[]");
        setInWishlist(wl.some(x => (x.property_id||x.id) === Number(id)));
        setInCart(ct.some(x     => (x.property_id||x.id) === Number(id)));
        // save recently viewed
        saveRecentlyViewed(res.data.property);
      })
      .catch(() => {})
      .finally(() => setLoading(false));

    // fetch all for similar + compare
    axios.get("http://localhost:5000/properties")
      .then(r => setAllProps(Array.isArray(r.data) ? r.data : []))
      .catch(() => {});
  }, [id]);

  /* ── similar properties ── */
  useEffect(() => {
    if (!data || allProps.length === 0) return;
    const { property } = data;
    const sim = allProps
      .filter(p => p.id !== property.id && (p.type === property.type || p.location === property.location))
      .slice(0, 4);
    setSimilar(sim);
  }, [data, allProps]);

  /* ── sticky bar on scroll ── */
  useEffect(() => {
    const onScroll = () => setStickyBar(window.scrollY > 400);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /* ── keyboard for lightbox ── */
  useEffect(() => {
    if (!lightbox || !data) return;
    const imgs = data.images || [];
    const onKey = (e) => {
      if (e.key === "ArrowRight") setLightIdx(i => (i+1) % imgs.length);
      if (e.key === "ArrowLeft")  setLightIdx(i => (i-1+imgs.length) % imgs.length);
      if (e.key === "Escape")     setLightbox(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox, data]);

  /* ── toast ── */
  function showToast(msg, type = "success") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }

  /* ── recently viewed ── */
  function saveRecentlyViewed(prop) {
    try {
      const rv = JSON.parse(localStorage.getItem("recently_viewed") || "[]");
      const filtered = rv.filter(p => p.id !== prop.id);
      localStorage.setItem("recently_viewed", JSON.stringify([prop, ...filtered].slice(0, 6)));
    } catch {}
  }
  const recentlyViewed = (() => {
    try { return JSON.parse(localStorage.getItem("recently_viewed") || "[]").filter(p => p.id !== Number(id)); }
    catch { return []; }
  })();

  /* ── wishlist toggle ── */
  async function toggleWishlist() {
    if (!user) { navigate("/login"); return; }
    setWlLoading(true);
    try {
      if (inWishlist) {
        await axios.delete("http://localhost:5000/api/wishlist", { data: { user_id: user.id, property_id: Number(id) } });
        const wl = JSON.parse(localStorage.getItem("wishlist") || "[]").filter(x => (x.property_id||x.id) !== Number(id));
        localStorage.setItem("wishlist", JSON.stringify(wl));
        setInWishlist(false);
        showToast("Removed from wishlist");
      } else {
        await axios.post("http://localhost:5000/api/wishlist", { user_id: user.id, property_id: Number(id) });
        const wl = JSON.parse(localStorage.getItem("wishlist") || "[]");
        wl.push({ ...data.property, property_id: Number(id) });
        localStorage.setItem("wishlist", JSON.stringify(wl));
        setInWishlist(true);
        showToast("Added to wishlist ♡");
      }
    } catch { showToast("Failed to update wishlist", "error"); }
    setWlLoading(false);
  }

  /* ── cart toggle ── */
  async function toggleCart() {
    if (!user) { navigate("/login"); return; }
    setCartLoading(true);
    try {
      if (inCart) {
        await axios.delete("http://localhost:5000/cart", { data: { user_id: user.id, property_id: Number(id) } });
        const ct = JSON.parse(localStorage.getItem("cart") || "[]").filter(x => (x.property_id||x.id) !== Number(id));
        localStorage.setItem("cart", JSON.stringify(ct));
        setInCart(false);
        showToast("Removed from cart");
      } else {
        await axios.post("http://localhost:5000/cart", { user_id: user.id, property_id: Number(id) });
        const ct = JSON.parse(localStorage.getItem("cart") || "[]");
        ct.push({ ...data.property, property_id: Number(id) });
        localStorage.setItem("cart", JSON.stringify(ct));
        setInCart(true);
        showToast("Added to cart ◻");
      }
    } catch { showToast("Failed to update cart", "error"); }
    setCartLoading(false);
  }

  /* ── compare toggle ── */
  function toggleCompare(prop) {
    const exists = compareList.some(p => p.id === prop.id);
    let updated;
    if (exists) {
      updated = compareList.filter(p => p.id !== prop.id);
    } else {
      if (compareList.length >= 3) { showToast("You can compare up to 3 properties", "info"); return; }
      updated = [...compareList, prop];
    }
    setCompareList(updated);
    localStorage.setItem("compare_list", JSON.stringify(updated));
  }

  function addCurrentToCompare() {
    if (!data) return;
    toggleCompare(data.property);
    showToast(compareList.some(p => p.id === data.property.id) ? "Removed from compare" : "Added to compare ◈");
  }

  /* ── share ── */
  async function handleShare() {
    const url = window.location.href;
    if (navigator.share) {
      try { await navigator.share({ title: data.property.title, url }); return; } catch {}
    }
    navigator.clipboard.writeText(url);
    showToast("Link copied to clipboard!");
  }

  /* ── EMI calculator ── */
  function calcEMI() {
    const P = Number(emi.principal || data?.property?.price || 0);
    const r = Number(emi.rate) / 12 / 100;
    const n = Number(emi.tenure) * 12;
    if (!P || !r || !n) return;
    const E = P * r * Math.pow(1+r,n) / (Math.pow(1+r,n)-1);
    const total = E * n;
    setEmi(prev => ({ ...prev, result: { monthly: E, total, interest: total - P } }));
  }

  /* ─── LOADING ─── */
  if (loading) return (
    <>
      <style>{CSS}</style>
      <div className="pd-page">
        <div className="pd-skeleton-hero" />
        <div className="pd-skeleton-body">
          {[1,2,3,4].map(i => <div key={i} className="pd-skel-line" style={{ width:`${70+i*5}%`, height: i===1?28:14, marginBottom:14 }} />)}
        </div>
      </div>
    </>
  );

  if (!data) return (
    <>
      <style>{CSS}</style>
      <div className="pd-page pd-not-found">
        <div className="pd-nf-icon">⌂</div>
        <div className="pd-nf-title">Property not found</div>
        <a href="/properties" className="pd-btn-gold">Browse Properties</a>
      </div>
    </>
  );

  const { property, details, images = [], amenities = [], videos = [] } = data;
  const allImages = images.length > 0 ? images : [{ id: 0, image_url: property.image }];
  const isInCompare = compareList.some(p => p.id === property.id);

  /* ── compare data fetch for modal ── */
  const compareProps = compareList.map(cp => {
    const full = allProps.find(p => p.id === cp.id);
    return full || cp;
  });

  return (
    <>
      <style>{CSS}</style>

      {/* Toast */}
      {toast && (
        <div className={`pd-toast pd-toast--${toast.type}`}>
          <span>{toast.type==="success"?"✓":toast.type==="info"?"ℹ":"✕"}</span> {toast.msg}
        </div>
      )}

      {/* Compare floating badge */}
      {compareList.length > 0 && (
        <button className="pd-compare-fab" onClick={() => setCompareModal(true)}>
          ⊞ Compare ({compareList.length})
        </button>
      )}

      {/* Compare Modal */}
      {compareModal && (
        <div className="pd-cmp-overlay" onClick={() => setCompareModal(false)}>
          <div className="pd-cmp-modal" onClick={e => e.stopPropagation()}>
            <div className="pd-cmp-header">
              <div className="pd-cmp-title">Property Comparison</div>
              <button className="pd-cmp-close" onClick={() => setCompareModal(false)}>✕</button>
            </div>
            <div className="pd-cmp-body">
              <div className="pd-cmp-grid" style={{ gridTemplateColumns:`180px repeat(${compareList.length},1fr)` }}>
                {/* Labels col */}
                <div className="pd-cmp-col pd-cmp-labels">
                  <div className="pd-cmp-cell pd-cmp-cell--head" />
                  {["Price","Location","Type","Purpose","Bedrooms","Bathrooms","Area","Garage","Year Built","Status"].map(l => (
                    <div key={l} className="pd-cmp-cell pd-cmp-label">{l}</div>
                  ))}
                </div>
                {/* Property cols */}
                {compareList.map((cp, ci) => {
                  const full = allProps.find(p => p.id === cp.id) || cp;
                  const det  = null; // details not fetched for others — show N/A
                  return (
                    <div key={cp.id} className="pd-cmp-col">
                      <div className="pd-cmp-cell pd-cmp-cell--head">
                        <img className="pd-cmp-img" src={IMG(full.image)} alt={full.title} />
                        <div className="pd-cmp-prop-name">{full.title}</div>
                        <button className="pd-cmp-remove" onClick={() => toggleCompare(full)}>✕</button>
                      </div>
                      {[
                        fmtPrice(full.price),
                        full.location || "—",
                        full.type || "—",
                        full.purpose === "buy" ? "For Sale" : "For Rent",
                        "—", "—", "—", "—", "—", "—",
                      ].map((val, vi) => (
                        <div key={vi} className={`pd-cmp-cell${vi===0?" pd-cmp-cell--price":""}`}>{val}</div>
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="pd-cmp-footer">
              <button className="pd-btn-outline" onClick={() => { setCompareList([]); localStorage.removeItem("compare_list"); setCompareModal(false); }}>
                Clear All
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="pd-page">

        {/* ══ STICKY ACTION BAR ══ */}
        <div className={`pd-sticky-bar${stickyBar?" visible":""}`}>
          <div className="pd-sticky-info">
            <div className="pd-sticky-title">{property.title}</div>
            <div className="pd-sticky-price">{fmtPrice(property.price)}</div>
          </div>
          <div className="pd-sticky-actions">
            <button className={`pd-sticky-btn pd-sticky-btn--wish${inWishlist?" active":""}`} onClick={toggleWishlist}>
              {inWishlist ? "♥ Saved" : "♡ Save"}
            </button>
            <button className={`pd-sticky-btn pd-sticky-btn--cart${inCart?" active":""}`} onClick={toggleCart}>
              {inCart ? "✓ In Cart" : "◻ Add to Cart"}
            </button>
            <button className="pd-sticky-btn pd-sticky-btn--visit" onClick={() => navigate("/visit-request")}>
              📅 Visit
            </button>
          </div>
        </div>

        {/* ══ BREADCRUMB ══ */}
        <div className="pd-breadcrumb">
          <a href="/">Home</a> <span>›</span>
          <a href="/properties">Properties</a> <span>›</span>
          <span>{property.title}</span>
        </div>

        {/* ══ HERO GALLERY ══ */}
        <div className="pd-gallery" ref={heroRef}>
          {/* Main image */}
          <div className="pd-gallery-main" onClick={() => { setLightbox(true); setLightIdx(activeImg); }}>
            <img
              className="pd-gallery-main-img"
              src={IMG(allImages[activeImg]?.image_url || allImages[activeImg]?.image)}
              alt={property.title}
            />
            <div className="pd-gallery-main-overlay">
              <span className="pd-gallery-expand">⊞ View All Photos</span>
            </div>
            {/* Badges */}
            <div className="pd-gallery-badges">
              <div className={`pd-badge pd-badge--${property.purpose}`}>
                {property.purpose === "buy" ? "For Sale" : "For Rent"}
              </div>
              {property.featured === 1 && <div className="pd-badge pd-badge--featured">★ Featured</div>}
              {details?.status && <div className="pd-badge pd-badge--status">{details.status}</div>}
            </div>
          </div>

          {/* Thumbnails */}
          {allImages.length > 1 && (
            <div className="pd-gallery-thumbs">
              {allImages.slice(0, 5).map((img, i) => (
                <div
                  key={img.id || i}
                  className={`pd-gallery-thumb${activeImg===i?" active":""}`}
                  onClick={() => setActiveImg(i)}
                >
                  <img src={IMG(img.image_url || img.image)} alt="" />
                  {i === 4 && allImages.length > 5 && (
                    <div className="pd-gallery-more-overlay" onClick={() => setLightbox(true)}>
                      +{allImages.length - 5}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ══ LIGHTBOX ══ */}
        {lightbox && (
          <div className="pd-lightbox" onClick={() => setLightbox(false)}>
            <button className="pd-lb-close" onClick={() => setLightbox(false)}>✕</button>
            <button className="pd-lb-nav pd-lb-prev" onClick={e => { e.stopPropagation(); setLightIdx(i => (i-1+allImages.length)%allImages.length); }}>‹</button>
            <div className="pd-lb-img-wrap" onClick={e => e.stopPropagation()}>
              <img className="pd-lb-img" src={IMG(allImages[lightIdx]?.image_url || allImages[lightIdx]?.image)} alt="" />
              <div className="pd-lb-counter">{lightIdx+1} / {allImages.length}</div>
            </div>
            <button className="pd-lb-nav pd-lb-next" onClick={e => { e.stopPropagation(); setLightIdx(i => (i+1)%allImages.length); }}>›</button>
          </div>
        )}

        {/* ══ MAIN CONTENT ══ */}
        <div className="pd-content">

          {/* ── LEFT COLUMN ── */}
          <div className="pd-left">

            {/* Title + meta */}
            <div className="pd-title-block">
              <div className="pd-property-type">{property.type}</div>
              <h1 className="pd-title">{property.title}</h1>
              <div className="pd-meta-row">
                <span className="pd-location">📍 {property.location}</span>
                {details?.map_location && details.map_location !== property.location && (
                  <span className="pd-subloc">{details.map_location}</span>
                )}
              </div>
              <div className="pd-price-row">
                <div className="pd-price">{fmtPrice(property.price)}</div>
                {property.purpose === "rent" && <span className="pd-price-unit">/month</span>}
              </div>
            </div>

            {/* Quick specs */}
            <div className="pd-specs-grid">
              {[
                { icon:"🛏", label:"Bedrooms",  val: details?.bedrooms  || "—" },
                { icon:"🚿", label:"Bathrooms", val: details?.bathrooms || "—" },
                { icon:"📐", label:"Area",       val: details?.area      || "—" },
                { icon:"🚗", label:"Garage",     val: details?.garage    || "—" },
                { icon:"📅", label:"Year Built", val: details?.year_built|| "—" },
                { icon:"✦",  label:"Status",     val: details?.status    || "—" },
              ].map(s => (
                <div className="pd-spec-card" key={s.label}>
                  <div className="pd-spec-icon">{s.icon}</div>
                  <div className="pd-spec-val">{s.val}</div>
                  <div className="pd-spec-label">{s.label}</div>
                </div>
              ))}
            </div>

            {/* Tabs */}
            <div className="pd-tabs">
              {["overview","amenities","gallery","video","emi"].map(t => (
                <button key={t}
                  className={`pd-tab${activeTab===t?" active":""}`}
                  onClick={() => setActiveTab(t)}>
                  {t === "emi" ? "EMI Calculator" : t.charAt(0).toUpperCase()+t.slice(1)}
                </button>
              ))}
            </div>

            {/* ─── OVERVIEW TAB ─── */}
            {activeTab === "overview" && (
              <div className="pd-tab-content pd-anim">
                <div className="pd-section-title">Property Overview</div>
                <p className="pd-overview-text">
                  {details?.overview || "No description available for this property."}
                </p>
                {details?.map_location && (
                  <div className="pd-detail-list">
                    {[
                      { lbl:"Property Type",  val: property.type },
                      { lbl:"Purpose",        val: property.purpose === "buy" ? "For Sale" : "For Rent" },
                      { lbl:"Location",       val: property.location },
                      { lbl:"Status",         val: details.status },
                      { lbl:"Year Built",     val: details.year_built },
                      { lbl:"Area",           val: details.area },
                      { lbl:"Bedrooms",       val: details.bedrooms },
                      { lbl:"Bathrooms",      val: details.bathrooms },
                      { lbl:"Garage",         val: details.garage },
                    ].map(r => r.val ? (
                      <div className="pd-detail-row" key={r.lbl}>
                        <div className="pd-detail-lbl">{r.lbl}</div>
                        <div className="pd-detail-val">{r.val}</div>
                      </div>
                    ) : null)}
                  </div>
                )}
              </div>
            )}

            {/* ─── AMENITIES TAB ─── */}
            {activeTab === "amenities" && (
              <div className="pd-tab-content pd-anim">
                <div className="pd-section-title">Amenities & Features</div>
                {amenities.length === 0 ? (
                  <div className="pd-no-data">No amenities listed for this property.</div>
                ) : (
                  <div className="pd-amenities-grid">
                    {amenities.map((a, i) => (
                      <div className="pd-amenity-card" key={a.id || i}>
                        <div className="pd-amenity-icon">{AMENITY_ICONS[a.amenity] || AMENITY_ICONS[a.name] || "✦"}</div>
                        <div className="pd-amenity-name">{a.amenity || a.name}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ─── GALLERY TAB ─── */}
            {activeTab === "gallery" && (
              <div className="pd-tab-content pd-anim">
                <div className="pd-section-title">Photo Gallery <span className="pd-count-badge">{allImages.length}</span></div>
                <div className="pd-full-gallery">
                  {allImages.map((img, i) => (
                    <div className="pd-gallery-item" key={img.id||i}
                      onClick={() => { setLightIdx(i); setLightbox(true); }}>
                      <img src={IMG(img.image_url||img.image)} alt={`Photo ${i+1}`} />
                      <div className="pd-gallery-item-overlay">⊞</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ─── VIDEO TAB ─── */}
            {activeTab === "video" && (
              <div className="pd-tab-content pd-anim">
                <div className="pd-section-title">Property Videos</div>
                {videos.length === 0 ? (
                  <div className="pd-no-data">No videos available for this property.</div>
                ) : (
                  <div className="pd-videos-grid">
                    {videos.map((v, i) => (
                      <div className="pd-video-wrap" key={v.id||i}>
                        <video className="pd-video" controls preload="metadata">
                          <source src={VID(v.video_url)} type="video/mp4" />
                          Your browser does not support video.
                        </video>
                        <div className="pd-video-label">Video Tour {i+1}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ─── EMI CALCULATOR TAB ─── */}
            {activeTab === "emi" && (
              <div className="pd-tab-content pd-anim">
                <div className="pd-section-title">EMI Calculator</div>
                <div className="pd-emi-form">
                  <div className="pd-emi-field">
                    <label className="pd-emi-label">Loan Amount (₹)</label>
                    <div className="pd-emi-input-wrap">
                      <input className="pd-emi-input" type="number"
                        placeholder={property.price || "50,00,000"}
                        value={emi.principal}
                        onChange={e => setEmi(p => ({ ...p, principal: e.target.value, result: null }))} />
                    </div>
                    <button className="pd-emi-use-price" onClick={() => setEmi(p => ({ ...p, principal: property.price, result: null }))}>
                      Use property price ({fmtPrice(property.price)})
                    </button>
                  </div>
                  <div className="pd-emi-row">
                    <div className="pd-emi-field">
                      <label className="pd-emi-label">Interest Rate (% p.a.)</label>
                      <div className="pd-emi-input-wrap">
                        <input className="pd-emi-input" type="number" step="0.1"
                          value={emi.rate}
                          onChange={e => setEmi(p => ({ ...p, rate: e.target.value, result: null }))} />
                      </div>
                    </div>
                    <div className="pd-emi-field">
                      <label className="pd-emi-label">Tenure (Years)</label>
                      <div className="pd-emi-input-wrap">
                        <input className="pd-emi-input" type="number"
                          value={emi.tenure}
                          onChange={e => setEmi(p => ({ ...p, tenure: e.target.value, result: null }))} />
                      </div>
                    </div>
                  </div>
                  <button className="pd-btn-gold" onClick={calcEMI}>Calculate EMI</button>

                  {emi.result && (
                    <div className="pd-emi-result">
                      <div className="pd-emi-result-row pd-emi-result-row--main">
                        <div>Monthly EMI</div>
                        <div className="pd-emi-main-val">{fmtPrice(Math.round(emi.result.monthly))}</div>
                      </div>
                      <div className="pd-emi-result-row">
                        <div>Total Payment</div>
                        <div>{fmtPrice(Math.round(emi.result.total))}</div>
                      </div>
                      <div className="pd-emi-result-row">
                        <div>Total Interest</div>
                        <div>{fmtPrice(Math.round(emi.result.interest))}</div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

          </div>

          {/* ── RIGHT SIDEBAR ── */}
          <div className="pd-sidebar">

            {/* Price card */}
            <div className="pd-price-card">
              <div className="pd-price-card-top">
                <div className="pd-pc-price">{fmtPrice(property.price)}</div>
                {property.purpose === "rent" && <div className="pd-pc-unit">per month</div>}
                <div className={`pd-pc-badge pd-badge--${property.purpose}`}>
                  {property.purpose === "buy" ? "For Sale" : "For Rent"}
                </div>
              </div>

              {/* Primary CTA */}
              <button
                className={`pd-cta-btn pd-cta-cart${inCart?" active":""}`}
                onClick={toggleCart} disabled={cartLoading}>
                {cartLoading ? <span className="pd-spinner" /> : inCart ? "✓ Added to Cart" : "◻ Add to Cart"}
              </button>

              <button
                className="pd-cta-btn pd-cta-visit"
                onClick={() => navigate("/visit-request", { state: { propertyId: property.id } })}>
                📅 Request a Visit
              </button>

              {/* Secondary actions */}
              <div className="pd-sidebar-actions">
                <button className={`pd-sidebar-btn${inWishlist?" active-wish":""}`} onClick={toggleWishlist} disabled={wlLoading}>
                  {wlLoading ? <span className="pd-spinner pd-spinner--sm"/> : inWishlist ? "♥ Saved" : "♡ Wishlist"}
                </button>
                <button className={`pd-sidebar-btn${isInCompare?" active-cmp":""}`} onClick={addCurrentToCompare}>
                  {isInCompare ? "⊞ In Compare" : "⊞ Compare"}
                </button>
                <button className="pd-sidebar-btn" onClick={handleShare}>
                  ⬆ Share
                </button>
              </div>

              <div className="pd-price-card-sep" />

              {/* Quick details */}
              <div className="pd-pc-details">
                {details?.bedrooms  > 0 && <div className="pd-pc-row"><span>🛏 Bedrooms</span><span>{details.bedrooms}</span></div>}
                {details?.bathrooms > 0 && <div className="pd-pc-row"><span>🚿 Bathrooms</span><span>{details.bathrooms}</span></div>}
                {details?.area          && <div className="pd-pc-row"><span>📐 Area</span><span>{details.area}</span></div>}
                {details?.year_built    && <div className="pd-pc-row"><span>📅 Year Built</span><span>{details.year_built}</span></div>}
                {details?.status        && <div className="pd-pc-row"><span>✦ Status</span><span>{details.status}</span></div>}
              </div>

              {/* Contact agent stub */}
              <div className="pd-price-card-sep" />
              <div className="pd-agent-box">
                <div className="pd-agent-avatar">A</div>
                <div className="pd-agent-info">
                  <div className="pd-agent-name">Persist Agent</div>
                  <div className="pd-agent-role">Verified Agent</div>
                </div>
                <a href="tel:+917940001234" className="pd-agent-call">📞</a>
              </div>
            </div>

          </div>
        </div>

        {/* ══ SIMILAR PROPERTIES ══ */}
        {similar.length > 0 && (
          <div className="pd-similar">
            <div className="pd-similar-header">
              <div className="pd-section-tag">You May Also Like</div>
              <h2 className="pd-similar-h2">Similar Properties</h2>
            </div>
            <div className="pd-similar-grid">
              {similar.map(p => (
                <a key={p.id} href={`/property/${p.id}`} className="pd-sim-card">
                  <div className="pd-sim-img-wrap">
                    <img className="pd-sim-img" src={IMG(p.image)} alt={p.title} />
                    <div className={`pd-sim-badge pd-badge--${p.purpose}`}>
                      {p.purpose==="buy"?"For Sale":"For Rent"}
                    </div>
                    <div className="pd-sim-compare-btn"
                      onClick={e => { e.preventDefault(); toggleCompare(p); showToast("Added to compare"); }}>
                      ⊞
                    </div>
                  </div>
                  <div className="pd-sim-body">
                    <div className="pd-sim-type">{p.type}</div>
                    <div className="pd-sim-title">{p.title}</div>
                    <div className="pd-sim-loc">📍 {p.location}</div>
                    <div className="pd-sim-price">{fmtPrice(p.price)}</div>
                  </div>
                </a>
              ))}
            </div>
          </div>
        )}

        {/* ══ RECENTLY VIEWED ══ */}
        {recentlyViewed.length > 0 && (
          <div className="pd-similar pd-recent">
            <div className="pd-similar-header">
              <div className="pd-section-tag">History</div>
              <h2 className="pd-similar-h2">Recently Viewed</h2>
            </div>
            <div className="pd-similar-grid">
              {recentlyViewed.slice(0,4).map(p => (
                <a key={p.id} href={`/property/${p.id}`} className="pd-sim-card">
                  <div className="pd-sim-img-wrap">
                    <img className="pd-sim-img" src={IMG(p.image)} alt={p.title} />
                  </div>
                  <div className="pd-sim-body">
                    <div className="pd-sim-type">{p.type}</div>
                    <div className="pd-sim-title">{p.title}</div>
                    <div className="pd-sim-loc">📍 {p.location}</div>
                    <div className="pd-sim-price">{fmtPrice(p.price)}</div>
                  </div>
                </a>
              ))}
            </div>
          </div>
        )}

      </div>
    </>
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
  --red:#e05252;--green:#58d68d;
}

.pd-page{min-height:100vh;background:var(--dark);font-family:'DM Sans',sans-serif;padding-top:130px;padding-bottom:80px;}

/* ── SKELETON ── */
.pd-skeleton-hero{height:480px;background:var(--dark4);animation:pd-shim 1.4s ease infinite;}
.pd-skeleton-body{padding:40px 64px;}
.pd-skel-line{border-radius:2px;background:linear-gradient(90deg,var(--dark4) 25%,#222 50%,var(--dark4) 75%);background-size:200% 100%;animation:pd-shim 1.4s ease infinite;}
@keyframes pd-shim{from{background-position:200% 0}to{background-position:-200% 0}}

/* ── NOT FOUND ── */
.pd-not-found{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:120px 40px;text-align:center;}
.pd-nf-icon{font-size:64px;color:rgba(201,168,76,0.2);margin-bottom:20px;}
.pd-nf-title{font-family:'Cormorant Garamond',serif;font-size:32px;color:var(--text);font-weight:400;margin-bottom:28px;}

/* ── BREADCRUMB ── */
.pd-breadcrumb{padding:18px 64px;display:flex;align-items:center;gap:8px;font-size:11px;color:var(--muted);letter-spacing:.08em;text-transform:uppercase;border-bottom:1px solid var(--border);background:var(--dark2);}
.pd-breadcrumb a{color:var(--muted);text-decoration:none;transition:color .2s;}
.pd-breadcrumb a:hover{color:var(--gold);}
.pd-breadcrumb span:not(:last-child){color:#5a5040;}

/* ── STICKY BAR ── */
.pd-sticky-bar{
  position:fixed;top:80px;left:0;right:0;z-index:600;
  display:flex;align-items:center;justify-content:space-between;
  padding:12px 64px;
  background:var(--dark2);border-bottom:1px solid var(--border);
  box-shadow:0 8px 32px rgba(0,0,0,0.5);
  transform:translateY(-100%);opacity:0;
  transition:transform .3s cubic-bezier(0.22,1,0.36,1),opacity .3s;
}
.pd-sticky-bar.visible{transform:translateY(0);opacity:1;}
.pd-sticky-info{display:flex;align-items:center;gap:20px;}
.pd-sticky-title{font-family:'Cormorant Garamond',serif;font-size:18px;color:var(--text);font-weight:400;}
.pd-sticky-price{font-size:16px;color:var(--gold);font-family:'Cormorant Garamond',serif;font-weight:400;}
.pd-sticky-actions{display:flex;gap:8px;}
.pd-sticky-btn{padding:8px 16px;background:none;border:1px solid var(--border);color:var(--muted);font-family:'DM Sans',sans-serif;font-size:11px;letter-spacing:.1em;text-transform:uppercase;cursor:pointer;transition:all .2s;}
.pd-sticky-btn:hover{border-color:var(--gold);color:var(--gold);}
.pd-sticky-btn--wish.active{color:var(--red);border-color:rgba(224,82,82,.4);}
.pd-sticky-btn--cart.active{color:var(--green);border-color:rgba(88,214,141,.4);}
.pd-sticky-btn--visit{background:var(--gold);border-color:var(--gold);color:#080808;font-weight:600;}
.pd-sticky-btn--visit:hover{background:var(--gold-light);}

/* ── GALLERY ── */
.pd-gallery{display:grid;grid-template-columns:1fr 200px;gap:4px;height:480px;overflow:hidden;}
.pd-gallery-main{position:relative;overflow:hidden;cursor:pointer;height:100%;}
.pd-gallery-main-img{width:100%;height:100%;object-fit:cover;transition:transform .5s ease;}
.pd-gallery-main:hover .pd-gallery-main-img{transform:scale(1.03);}
.pd-gallery-main-overlay{position:absolute;inset:0;background:rgba(0,0,0,0);transition:background .3s;display:flex;align-items:flex-end;justify-content:flex-end;padding:20px;}
.pd-gallery-main:hover .pd-gallery-main-overlay{background:rgba(0,0,0,0.2);}
.pd-gallery-expand{padding:8px 16px;background:rgba(0,0,0,0.75);border:1px solid rgba(201,168,76,.4);color:var(--gold);font-size:11px;letter-spacing:.1em;text-transform:uppercase;opacity:0;transform:translateY(8px);transition:all .3s;}
.pd-gallery-main:hover .pd-gallery-expand{opacity:1;transform:translateY(0);}

.pd-gallery-thumbs{display:flex;flex-direction:column;gap:4px;height:100%;overflow:hidden;}
.pd-gallery-thumb{flex:1;overflow:hidden;cursor:pointer;position:relative;border:2px solid transparent;transition:border-color .2s;}
.pd-gallery-thumb.active{border-color:var(--gold);}
.pd-gallery-thumb img{width:100%;height:100%;object-fit:cover;transition:transform .3s;}
.pd-gallery-thumb:hover img{transform:scale(1.08);}
.pd-gallery-more-overlay{position:absolute;inset:0;background:rgba(0,0,0,0.6);display:flex;align-items:center;justify-content:center;font-family:'Cormorant Garamond',serif;font-size:22px;color:var(--text);}

.pd-gallery-badges{position:absolute;top:16px;left:16px;display:flex;gap:8px;flex-wrap:wrap;}
.pd-badge{font-size:9px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;padding:4px 10px;}
.pd-badge--buy{background:var(--gold);color:#080808;}
.pd-badge--rent{background:#3498db;color:#fff;}
.pd-badge--featured{background:rgba(0,0,0,0.75);border:1px solid rgba(201,168,76,.5);color:var(--gold);}
.pd-badge--status{background:rgba(0,0,0,0.7);color:var(--text);border:1px solid rgba(255,255,255,.15);}

/* ── LIGHTBOX ── */
.pd-lightbox{position:fixed;inset:0;z-index:9000;background:rgba(0,0,0,.95);display:flex;align-items:center;justify-content:center;}
.pd-lb-close{position:absolute;top:20px;right:24px;background:none;border:none;color:var(--muted);font-size:28px;cursor:pointer;transition:color .2s;z-index:2;}
.pd-lb-close:hover{color:var(--text);}
.pd-lb-nav{position:absolute;top:50%;transform:translateY(-50%);background:none;border:none;color:var(--muted);font-size:48px;cursor:pointer;transition:color .2s;padding:0 20px;z-index:2;}
.pd-lb-nav:hover{color:var(--text);}
.pd-lb-prev{left:0;}
.pd-lb-next{right:0;}
.pd-lb-img-wrap{max-width:90vw;max-height:90vh;position:relative;}
.pd-lb-img{max-width:100%;max-height:88vh;object-fit:contain;display:block;}
.pd-lb-counter{position:absolute;bottom:-30px;left:50%;transform:translateX(-50%);font-size:11px;color:var(--muted);letter-spacing:.14em;}

/* ── MAIN CONTENT LAYOUT ── */
.pd-content{display:grid;grid-template-columns:1fr 360px;gap:0;align-items:start;padding:0 0 0 0;}
.pd-left{padding:48px 64px;}
.pd-sidebar{padding:32px 40px 32px 0;position:sticky;top:160px;}

/* ── TITLE BLOCK ── */
.pd-property-type{font-size:9px;letter-spacing:.28em;text-transform:uppercase;color:var(--gold);margin-bottom:10px;display:flex;align-items:center;gap:10px;}
.pd-property-type::before{content:'';width:24px;height:1px;background:var(--gold);}
.pd-title{font-family:'Cormorant Garamond',serif;font-size:clamp(28px,4vw,46px);color:var(--text);font-weight:400;letter-spacing:.02em;line-height:1.1;margin-bottom:12px;}
.pd-meta-row{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-bottom:16px;}
.pd-location{font-size:13px;color:var(--muted);}
.pd-subloc{font-size:11px;color:#5a5040;}
.pd-price-row{display:flex;align-items:baseline;gap:8px;}
.pd-price{font-family:'Cormorant Garamond',serif;font-size:36px;color:var(--gold);font-weight:400;line-height:1;}
.pd-price-unit{font-size:12px;color:var(--muted);letter-spacing:.08em;}

/* ── SPECS GRID ── */
.pd-specs-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:1px;background:var(--border);border:1px solid var(--border);margin:28px 0;}
.pd-spec-card{background:var(--dark2);padding:20px 16px;text-align:center;transition:background .2s;}
.pd-spec-card:hover{background:rgba(201,168,76,0.05);}
.pd-spec-icon{font-size:20px;margin-bottom:8px;}
.pd-spec-val{font-family:'Cormorant Garamond',serif;font-size:22px;color:var(--text);font-weight:400;line-height:1;margin-bottom:4px;}
.pd-spec-label{font-size:9px;letter-spacing:.16em;text-transform:uppercase;color:var(--muted);}

/* ── TABS ── */
.pd-tabs{display:flex;gap:0;border:1px solid var(--border);border-bottom:none;overflow-x:auto;scrollbar-width:none;margin-top:32px;}
.pd-tabs::-webkit-scrollbar{display:none;}
.pd-tab{flex:1;min-width:100px;padding:13px 16px;background:none;border:none;border-right:1px solid var(--border);border-bottom:1px solid var(--border);cursor:pointer;font-family:'DM Sans',sans-serif;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);white-space:nowrap;transition:all .25s;}
.pd-tab:last-child{border-right:none;}
.pd-tab:hover{color:var(--text);background:rgba(201,168,76,0.04);}
.pd-tab.active{color:var(--gold);background:rgba(201,168,76,0.08);border-bottom-color:var(--gold);box-shadow:inset 0 -2px 0 var(--gold);}

/* ── TAB CONTENT ── */
.pd-tab-content{border:1px solid var(--border);border-top:none;padding:32px;}
.pd-anim{animation:pd-in .35s cubic-bezier(0.22,1,0.36,1) both;}
@keyframes pd-in{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
.pd-section-title{font-family:'Cormorant Garamond',serif;font-size:22px;color:var(--text);font-weight:500;letter-spacing:.04em;margin-bottom:20px;padding-bottom:14px;border-bottom:1px solid var(--border);}
.pd-count-badge{font-size:11px;color:var(--gold);background:rgba(201,168,76,0.12);padding:2px 8px;border:1px solid rgba(201,168,76,0.25);margin-left:8px;font-family:'DM Sans',sans-serif;vertical-align:middle;}
.pd-overview-text{font-size:14px;color:var(--muted);line-height:1.9;letter-spacing:.02em;margin-bottom:24px;}
.pd-no-data{font-size:13px;color:var(--muted);padding:20px 0;text-align:center;}

.pd-detail-list{display:flex;flex-direction:column;gap:0;}
.pd-detail-row{display:flex;justify-content:space-between;align-items:center;padding:11px 0;border-bottom:1px solid rgba(201,168,76,0.07);}
.pd-detail-row:last-child{border-bottom:none;}
.pd-detail-lbl{font-size:11px;color:var(--muted);letter-spacing:.08em;text-transform:uppercase;}
.pd-detail-val{font-size:13px;color:var(--text);}

/* ── AMENITIES ── */
.pd-amenities-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;}
.pd-amenity-card{background:var(--dark3);border:1px solid var(--border);padding:18px 12px;text-align:center;transition:all .25s;}
.pd-amenity-card:hover{border-color:rgba(201,168,76,.4);transform:translateY(-2px);}
.pd-amenity-icon{font-size:24px;margin-bottom:8px;}
.pd-amenity-name{font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);}

/* ── GALLERY GRID ── */
.pd-full-gallery{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;}
.pd-gallery-item{position:relative;aspect-ratio:4/3;overflow:hidden;cursor:pointer;}
.pd-gallery-item img{width:100%;height:100%;object-fit:cover;transition:transform .4s;}
.pd-gallery-item:hover img{transform:scale(1.06);}
.pd-gallery-item-overlay{position:absolute;inset:0;background:rgba(0,0,0,0.5);display:flex;align-items:center;justify-content:center;font-size:22px;color:var(--gold);opacity:0;transition:opacity .3s;}
.pd-gallery-item:hover .pd-gallery-item-overlay{opacity:1;}

/* ── VIDEOS ── */
.pd-videos-grid{display:flex;flex-direction:column;gap:20px;}
.pd-video-wrap{background:var(--dark3);border:1px solid var(--border);overflow:hidden;}
.pd-video{width:100%;display:block;max-height:400px;}
.pd-video-label{padding:10px 16px;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--muted);}

/* ── EMI CALCULATOR ── */
.pd-emi-form{display:flex;flex-direction:column;gap:20px;}
.pd-emi-row{display:grid;grid-template-columns:1fr 1fr;gap:16px;}
.pd-emi-field{display:flex;flex-direction:column;gap:8px;}
.pd-emi-label{font-size:9px;font-weight:600;letter-spacing:.22em;text-transform:uppercase;color:var(--muted);}
.pd-emi-input-wrap{background:var(--dark);border:1px solid rgba(201,168,76,.22);display:flex;transition:border-color .25s;}
.pd-emi-input-wrap:focus-within{border-color:var(--gold);}
.pd-emi-input{flex:1;background:transparent;border:none;outline:none;padding:11px 14px;color:var(--text);font-family:'DM Sans',sans-serif;font-size:14px;}
.pd-emi-input::-webkit-outer-spin-button,.pd-emi-input::-webkit-inner-spin-button{-webkit-appearance:none;}
.pd-emi-use-price{background:none;border:none;color:var(--gold);font-size:11px;letter-spacing:.06em;cursor:pointer;text-align:left;padding:0;transition:color .2s;}
.pd-emi-use-price:hover{color:var(--gold-light);}
.pd-emi-result{background:var(--dark3);border:1px solid var(--border);border-left:3px solid var(--gold);}
.pd-emi-result-row{display:flex;justify-content:space-between;align-items:center;padding:12px 20px;border-bottom:1px solid rgba(201,168,76,.07);font-size:13px;color:var(--muted);}
.pd-emi-result-row:last-child{border-bottom:none;}
.pd-emi-result-row--main{background:rgba(201,168,76,.05);}
.pd-emi-result-row--main div:first-child{color:var(--text);font-weight:500;}
.pd-emi-main-val{font-family:'Cormorant Garamond',serif;font-size:26px;color:var(--gold);font-weight:400;}

/* ── PRICE CARD ── */
.pd-price-card{background:var(--dark2);border:1px solid var(--border);padding:28px;}
.pd-price-card-top{margin-bottom:20px;}
.pd-pc-price{font-family:'Cormorant Garamond',serif;font-size:34px;color:var(--gold);font-weight:400;line-height:1;margin-bottom:4px;}
.pd-pc-unit{font-size:11px;color:var(--muted);letter-spacing:.06em;margin-bottom:10px;}
.pd-pc-badge{display:inline-block;margin-bottom:6px;}

.pd-cta-btn{width:100%;padding:13px;border:none;cursor:pointer;font-family:'DM Sans',sans-serif;font-size:11px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;display:flex;align-items:center;justify-content:center;gap:8px;transition:all .3s;margin-bottom:10px;}
.pd-cta-cart{background:rgba(201,168,76,0.1);border:1px solid rgba(201,168,76,.3) !important;color:var(--gold);border:none;}
.pd-cta-cart:hover{background:rgba(201,168,76,0.2);}
.pd-cta-cart.active{background:rgba(88,214,141,0.12);border:1px solid rgba(88,214,141,.3) !important;color:var(--green);}
.pd-cta-visit{background:var(--gold);color:#080808;position:relative;overflow:hidden;}
.pd-cta-visit::before{content:'';position:absolute;inset:0;background:linear-gradient(105deg,transparent 40%,rgba(255,255,255,.15) 50%,transparent 60%);transform:translateX(-100%);transition:transform .55s ease;}
.pd-cta-visit:hover::before{transform:translateX(100%);}
.pd-cta-visit:hover{background:var(--gold-light);}

.pd-sidebar-actions{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:20px;}
.pd-sidebar-btn{padding:9px 6px;background:none;border:1px solid var(--border);color:var(--muted);font-family:'DM Sans',sans-serif;font-size:10px;letter-spacing:.08em;text-transform:uppercase;cursor:pointer;transition:all .2s;text-align:center;}
.pd-sidebar-btn:hover{border-color:var(--gold);color:var(--gold);}
.pd-sidebar-btn.active-wish{color:var(--red);border-color:rgba(224,82,82,.4);background:rgba(224,82,82,.06);}
.pd-sidebar-btn.active-cmp{color:var(--gold);border-color:rgba(201,168,76,.5);background:rgba(201,168,76,.08);}

.pd-price-card-sep{height:1px;background:var(--border);margin:18px 0;}

.pd-pc-details{display:flex;flex-direction:column;gap:0;}
.pd-pc-row{display:flex;justify-content:space-between;align-items:center;padding:9px 0;border-bottom:1px solid rgba(201,168,76,.07);font-size:12px;}
.pd-pc-row:last-child{border-bottom:none;}
.pd-pc-row span:first-child{color:var(--muted);}
.pd-pc-row span:last-child{color:var(--text);}

.pd-agent-box{display:flex;align-items:center;gap:12px;}
.pd-agent-avatar{width:40px;height:40px;border-radius:50%;background:linear-gradient(135deg,var(--gold),#8B6914);display:flex;align-items:center;justify-content:center;font-family:'Cormorant Garamond',serif;font-size:16px;font-weight:600;color:#080808;flex-shrink:0;}
.pd-agent-info{flex:1;}
.pd-agent-name{font-size:13px;color:var(--text);font-weight:500;}
.pd-agent-role{font-size:9px;color:var(--gold);letter-spacing:.12em;text-transform:uppercase;margin-top:2px;}
.pd-agent-call{width:34px;height:34px;display:flex;align-items:center;justify-content:center;background:rgba(201,168,76,.1);border:1px solid rgba(201,168,76,.3);font-size:16px;text-decoration:none;transition:all .2s;}
.pd-agent-call:hover{background:rgba(201,168,76,.2);}

/* ── SIMILAR ── */
.pd-similar{padding:60px 64px;border-top:1px solid var(--border);}
.pd-recent{background:var(--dark2);}
.pd-similar-header{margin-bottom:32px;}
.pd-section-tag{font-size:9px;letter-spacing:.28em;text-transform:uppercase;color:var(--gold);margin-bottom:12px;display:flex;align-items:center;gap:10px;}
.pd-section-tag::before{content:'';width:24px;height:1px;background:var(--gold);}
.pd-similar-h2{font-family:'Cormorant Garamond',serif;font-size:32px;color:var(--text);font-weight:400;letter-spacing:.02em;}
.pd-similar-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:20px;}

.pd-sim-card{background:var(--dark2);border:1px solid var(--border);overflow:hidden;text-decoration:none;display:block;transition:transform .3s,border-color .3s;}
.pd-sim-card:hover{transform:translateY(-4px);border-color:rgba(201,168,76,.4);}
.pd-sim-img-wrap{position:relative;aspect-ratio:4/3;overflow:hidden;}
.pd-sim-img{width:100%;height:100%;object-fit:cover;transition:transform .4s;}
.pd-sim-card:hover .pd-sim-img{transform:scale(1.05);}
.pd-sim-badge{position:absolute;bottom:10px;left:10px;font-size:8px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;padding:3px 7px;}
.pd-sim-compare-btn{position:absolute;top:10px;right:10px;width:28px;height:28px;background:rgba(0,0,0,.7);border:1px solid rgba(201,168,76,.4);color:var(--gold);display:flex;align-items:center;justify-content:center;font-size:14px;cursor:pointer;transition:all .2s;}
.pd-sim-compare-btn:hover{background:var(--gold);color:#080808;}
.pd-sim-body{padding:16px;}
.pd-sim-type{font-size:9px;letter-spacing:.2em;text-transform:uppercase;color:var(--gold);margin-bottom:4px;}
.pd-sim-title{font-family:'Cormorant Garamond',serif;font-size:16px;color:var(--text);font-weight:500;margin-bottom:4px;line-height:1.3;}
.pd-sim-loc{font-size:11px;color:var(--muted);margin-bottom:8px;}
.pd-sim-price{font-family:'Cormorant Garamond',serif;font-size:18px;color:var(--gold);font-weight:400;}

/* ── COMPARE FAB ── */
.pd-compare-fab{position:fixed;bottom:28px;left:28px;z-index:800;padding:12px 20px;background:var(--dark2);border:1px solid var(--gold);color:var(--gold);font-family:'DM Sans',sans-serif;font-size:11px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;cursor:pointer;box-shadow:0 8px 30px rgba(0,0,0,0.5);transition:all .25s;}
.pd-compare-fab:hover{background:var(--gold);color:#080808;}

/* ── COMPARE MODAL ── */
.pd-cmp-overlay{position:fixed;inset:0;z-index:9000;background:rgba(0,0,0,.8);display:flex;align-items:center;justify-content:center;padding:20px;animation:pd-fade .2s ease;}
@keyframes pd-fade{from{opacity:0}to{opacity:1}}
.pd-cmp-modal{background:var(--dark2);border:1px solid var(--border);width:100%;max-width:900px;max-height:90vh;display:flex;flex-direction:column;animation:pd-in .3s cubic-bezier(0.22,1,0.36,1) both;}
.pd-cmp-header{display:flex;align-items:center;justify-content:space-between;padding:20px 28px;border-bottom:1px solid var(--border);}
.pd-cmp-title{font-family:'Cormorant Garamond',serif;font-size:22px;color:var(--text);font-weight:400;}
.pd-cmp-close{background:none;border:none;color:var(--muted);font-size:20px;cursor:pointer;transition:color .2s;}
.pd-cmp-close:hover{color:var(--text);}
.pd-cmp-body{overflow-x:auto;overflow-y:auto;flex:1;}
.pd-cmp-grid{display:grid;gap:0;}
.pd-cmp-col{display:flex;flex-direction:column;}
.pd-cmp-labels{background:var(--dark3);}
.pd-cmp-cell{padding:14px 16px;border-bottom:1px solid rgba(201,168,76,.07);font-size:12px;color:var(--muted);}
.pd-cmp-cell--head{height:140px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:12px;background:var(--dark3);border-bottom:1px solid var(--border);}
.pd-cmp-cell--price{font-family:'Cormorant Garamond',serif;font-size:18px;color:var(--gold);font-weight:400;}
.pd-cmp-label{font-weight:500;color:var(--muted);letter-spacing:.06em;text-transform:uppercase;font-size:10px;}
.pd-cmp-img{width:60px;height:45px;object-fit:cover;border:1px solid var(--border);}
.pd-cmp-prop-name{font-size:12px;color:var(--text);text-align:center;font-weight:500;}
.pd-cmp-remove{background:none;border:none;color:var(--red);font-size:12px;cursor:pointer;margin-top:4px;}
.pd-cmp-footer{padding:16px 28px;border-top:1px solid var(--border);display:flex;justify-content:flex-end;}

/* ── BUTTONS ── */
.pd-btn-gold{padding:12px 24px;background:var(--gold);color:#080808;border:none;cursor:pointer;font-family:'DM Sans',sans-serif;font-size:11px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;transition:background .25s,transform .2s;text-decoration:none;display:inline-block;}
.pd-btn-gold:hover{background:var(--gold-light);transform:translateY(-1px);}
.pd-btn-outline{padding:10px 22px;background:transparent;border:1px solid var(--border);color:var(--muted);font-family:'DM Sans',sans-serif;font-size:11px;letter-spacing:.14em;text-transform:uppercase;cursor:pointer;transition:all .25s;}
.pd-btn-outline:hover{border-color:var(--gold);color:var(--gold);}

/* ── SPINNER ── */
.pd-spinner{width:16px;height:16px;border:2px solid rgba(8,8,8,.3);border-top-color:#080808;border-radius:50%;animation:pd-spin .7s linear infinite;display:inline-block;}
.pd-spinner--sm{width:12px;height:12px;border-top-color:var(--gold);border-color:rgba(201,168,76,.2);}
@keyframes pd-spin{to{transform:rotate(360deg)}}

/* ── TOAST ── */
.pd-toast{position:fixed;bottom:28px;right:28px;z-index:9999;display:flex;align-items:center;gap:10px;padding:13px 20px;background:var(--dark2);border:1px solid var(--border);box-shadow:0 20px 50px rgba(0,0,0,.6);font-family:'DM Sans',sans-serif;font-size:13px;color:var(--text);max-width:320px;animation:pd-tin .3s cubic-bezier(0.22,1,0.36,1) both;}
.pd-toast--success{border-left:3px solid var(--gold);}
.pd-toast--error{border-left:3px solid var(--red);}
.pd-toast--info{border-left:3px solid #5dade2;}
.pd-toast--success span{color:var(--gold);}
.pd-toast--error span{color:var(--red);}
.pd-toast--info span{color:#5dade2;}
@keyframes pd-tin{from{opacity:0;transform:translateX(16px)}to{opacity:1;transform:translateX(0)}}

/* ── RESPONSIVE ── */
@media(max-width:1100px){
  .pd-content{grid-template-columns:1fr;}
  .pd-sidebar{padding:0 64px 40px;position:static;}
  .pd-similar-grid{grid-template-columns:repeat(2,1fr);}
  .pd-gallery{grid-template-columns:1fr 160px;}
}
@media(max-width:768px){
  .pd-gallery{grid-template-columns:1fr;height:280px;}
  .pd-gallery-thumbs{display:none;}
  .pd-left,.pd-sidebar,.pd-similar,.pd-breadcrumb,.pd-sticky-bar{padding-left:24px;padding-right:24px;}
  .pd-specs-grid{grid-template-columns:repeat(2,1fr);}
  .pd-amenities-grid{grid-template-columns:repeat(2,1fr);}
  .pd-full-gallery{grid-template-columns:repeat(2,1fr);}
  .pd-similar-grid{grid-template-columns:1fr 1fr;}
  .pd-emi-row{grid-template-columns:1fr;}
  .pd-sticky-bar{padding:12px 24px;}
}
`;