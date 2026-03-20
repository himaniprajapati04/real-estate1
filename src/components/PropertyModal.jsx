import { useNavigate, useLocation } from "react-router-dom";
import { useState } from "react";
import axios from "axios";
import { usePropertyModal } from "../context/PropertyModalContext";

/* ══════════════════════════════════════════════════════════════
   PropertyModal — Persist Real Estate · Luxury Dark Gold
   FIXES:
   · Image URL → /uploads/ (was /images/)
   · Video URL → /uploads/ (was /videos/)
   · Safe access: selectedProperty.property (not selectedProperty directly)
   · No alert() — silent error handling
   · Wishlist endpoint fixed → /api/wishlist
   · Escape key closes modal
   · Loading spinner while fetching
   · Backdrop click closes modal
══════════════════════════════════════════════════════════════ */

const IMG = (n) =>
  n ? `http://localhost:5000/uploads/${n}`
    : "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=900&auto=format&fit=crop&q=80";
const VID = (n) => n ? `http://localhost:5000/uploads/${n}` : null;

function fmtPrice(p) {
  if (!p && p !== 0) return "Price on Request";
  if (p >= 10000000) return `₹${(p / 10000000).toFixed(2)} Cr`;
  if (p >= 100000)   return `₹${(p / 100000).toFixed(2)} L`;
  return `₹${Number(p).toLocaleString("en-IN")}`;
}

const AMENITY_ICONS = {
  "Swimming Pool":"🏊","Gym":"🏋","Parking":"🚗","CCTV":"📷",
  "Lift":"🛗","Security":"🔒","Garden":"🌿","Wi-Fi":"📶",
};

export default function PropertyModal({ wishlist = [], setWishlist, cart = [], setCart }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { selectedProperty, closeProperty, loading } = usePropertyModal();

  const [activeTab, setActiveTab] = useState("overview");
  const [imgErr,    setImgErr]    = useState(false);
  const [activeImg, setActiveImg] = useState(0);

  // ── Escape key to close ──
  useState(() => {
    const handler = (e) => { if (e.key === "Escape") closeProperty(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  });

  // ── Loading spinner ──
  if (loading) return (
    <div style={overlayStyle} onClick={closeProperty}>
      <div style={spinnerWrapStyle}>
        <div style={spinnerStyle} />
      </div>
    </div>
  );

  if (!selectedProperty) return null;

  // ✅ FIX: safe destructure — API returns { property, details, images, amenities, videos }
  const { property, details, images = [], amenities = [], videos = [] } = selectedProperty;
  if (!property) return null;

  const allImages  = images.length > 0 ? images : [{ id: 0, image_url: property.image }];
  const isWishlisted = wishlist.some(i => (i.property_id || i.id) === property.id);
  const isInCart     = cart.some(i     => (i.property_id || i.id) === property.id);

  /* ── Wishlist ── */
  const handleWishlist = async (e) => {
    e.stopPropagation();
    const user = JSON.parse(localStorage.getItem("user"));
    if (!user) { navigate("/login", { state: { from: location.pathname } }); return; }
    try {
      if (isWishlisted) {
        // ✅ FIX: correct endpoint
        await axios.delete("http://localhost:5000/api/wishlist", {
          data: { user_id: user.id, property_id: property.id },
        });
        setWishlist(wishlist.filter(i => (i.property_id || i.id) !== property.id));
      } else {
        await axios.post("http://localhost:5000/api/wishlist", {
          user_id: user.id, property_id: property.id,
        });
        setWishlist([...wishlist, { ...property, property_id: property.id }]);
      }
    } catch (err) { console.error("Wishlist error:", err); }
  };

  /* ── Cart ── */
  const handleCart = async (e) => {
    e.stopPropagation();
    const user = JSON.parse(localStorage.getItem("user"));
    if (!user) { navigate("/login", { state: { from: location.pathname } }); return; }
    try {
      if (isInCart) {
        await axios.delete("http://localhost:5000/cart", {
          data: { user_id: user.id, property_id: property.id },
        });
        setCart(cart.filter(i => (i.property_id || i.id) !== property.id));
      } else {
        await axios.post("http://localhost:5000/cart", {
          user_id: user.id, property_id: property.id,
        });
        setCart([...cart, { ...property, property_id: property.id }]);
      }
    } catch (err) { console.error("Cart error:", err); }
  };

  const tabs = ["overview", "amenities", "video", "location"];

  return (
    <>
      <style>{CSS}</style>

      {/* Backdrop */}
      <div className="pm-overlay" onClick={closeProperty}>
        <div className="pm-modal" onClick={e => e.stopPropagation()}>

          {/* ── Close ── */}
          <button className="pm-close" onClick={closeProperty} aria-label="Close">✕</button>

          {/* ── Image gallery ── */}
          <div className="pm-gallery">
            <div className="pm-gallery-main" onClick={() => {}}>
              <img
                className="pm-main-img"
                src={imgErr ? IMG() : IMG(allImages[activeImg]?.image_url || allImages[activeImg]?.image || property.image)}
                alt={property.title}
                onError={() => setImgErr(true)}
              />
              {/* Badges */}
              <div className="pm-badges">
                <span className={`pm-badge pm-badge--${property.purpose}`}>
                  {property.purpose === "buy" ? "For Sale" : "For Rent"}
                </span>
                {property.featured === 1 && <span className="pm-badge pm-badge--feat">★ Featured</span>}
              </div>
              {/* Wishlist on image */}
              <button
                className={`pm-wish-btn${isWishlisted ? " active" : ""}`}
                onClick={handleWishlist}
                aria-label="Wishlist"
              >
                {isWishlisted ? "♥" : "♡"}
              </button>
            </div>

            {/* Thumbnails */}
            {allImages.length > 1 && (
              <div className="pm-thumbs">
                {allImages.slice(0, 4).map((img, i) => (
                  <div key={i}
                    className={`pm-thumb${activeImg === i ? " active" : ""}`}
                    onClick={() => setActiveImg(i)}>
                    <img src={IMG(img.image_url || img.image)} alt="" />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ── Content ── */}
          <div className="pm-content">

            {/* Left */}
            <div className="pm-left">
              <div className="pm-type">{property.type}</div>
              <h2 className="pm-title">{property.title || property.type}</h2>
              <div className="pm-location">
                <span className="pm-loc-dot" />
                {property.location}
              </div>

              {/* Quick specs */}
              <div className="pm-specs">
                {details?.bedrooms  > 0 && <div className="pm-spec"><span>🛏</span>{details.bedrooms} Bed</div>}
                {details?.bathrooms > 0 && <div className="pm-spec"><span>🚿</span>{details.bathrooms} Bath</div>}
                {details?.area          && <div className="pm-spec"><span>📐</span>{details.area}</div>}
                {details?.year_built    && <div className="pm-spec"><span>📅</span>{details.year_built}</div>}
              </div>

              {/* Tabs */}
              <div className="pm-tabs">
                {tabs.map(t => (
                  <button key={t}
                    className={`pm-tab${activeTab === t ? " active" : ""}`}
                    onClick={() => setActiveTab(t)}>
                    {t.charAt(0).toUpperCase() + t.slice(1)}
                  </button>
                ))}
              </div>

              {/* Tab: Overview */}
              {activeTab === "overview" && (
                <div className="pm-tab-body pm-anim">
                  <p className="pm-overview">{details?.overview || "No description available."}</p>
                  <div className="pm-detail-grid">
                    {[
                      { l:"Status",     v: details?.status },
                      { l:"Bedrooms",   v: details?.bedrooms },
                      { l:"Bathrooms",  v: details?.bathrooms },
                      { l:"Area",       v: details?.area },
                      { l:"Garage",     v: details?.garage },
                      { l:"Year Built", v: details?.year_built },
                    ].filter(r => r.v).map(r => (
                      <div key={r.l} className="pm-detail-row">
                        <span className="pm-detail-lbl">{r.l}</span>
                        <span className="pm-detail-val">{r.v}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Tab: Amenities */}
              {activeTab === "amenities" && (
                <div className="pm-tab-body pm-anim">
                  {amenities.length === 0 ? (
                    <p className="pm-no-data">No amenities listed.</p>
                  ) : (
                    <div className="pm-amenities">
                      {amenities.map((a, i) => (
                        <div key={i} className="pm-amenity">
                          <span>{AMENITY_ICONS[a.amenity] || "✦"}</span>
                          {a.amenity}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Tab: Video */}
              {activeTab === "video" && (
                <div className="pm-tab-body pm-anim">
                  {videos.length === 0 ? (
                    <p className="pm-no-data">No video available.</p>
                  ) : (
                    // ✅ FIX: /uploads/ not /videos/
                    <video className="pm-video" controls>
                      <source src={VID(videos[0]?.video_url)} type="video/mp4" />
                    </video>
                  )}
                </div>
              )}

              {/* Tab: Location Map */}
              {activeTab === "location" && (
                <div className="pm-tab-body pm-anim">
                  <iframe
                    className="pm-map"
                    title="Property Location"
                    src={`https://www.google.com/maps?q=${encodeURIComponent(property.location)}&output=embed`}
                    allowFullScreen loading="lazy"
                  />
                </div>
              )}
            </div>

            {/* Right: Price + Actions */}
            <div className="pm-right">
              <div className="pm-price-card">
                <div className="pm-price">{fmtPrice(property.price)}</div>
                {property.purpose === "rent" && <div className="pm-price-unit">per month</div>}

                {/* Cart CTA */}
                <button
                  className={`pm-cta-btn pm-cta-cart${isInCart ? " active" : ""}`}
                  onClick={handleCart}>
                  {isInCart ? "✓ Added to Cart" : "◻ Add to Cart"}
                </button>

                {/* Visit CTA */}
                <button
                  className="pm-cta-btn pm-cta-visit"
                  onClick={() => { closeProperty(); navigate("/visit-request"); }}>
                  📅 Request Visit
                </button>

                {/* Wishlist + Details */}
                <div className="pm-secondary-btns">
                  <button
                    className={`pm-sec-btn${isWishlisted ? " wished" : ""}`}
                    onClick={handleWishlist}>
                    {isWishlisted ? "♥ Saved" : "♡ Wishlist"}
                  </button>
                  <a
                    href={`/property/${property.id}`}
                    className="pm-sec-btn"
                    onClick={closeProperty}>
                    Full Details →
                  </a>
                </div>

                {/* Quick details */}
                <div className="pm-pc-details">
                  {[
                    { l:"Type",    v: property.type },
                    { l:"Purpose", v: property.purpose === "buy" ? "For Sale" : "For Rent" },
                    { l:"Status",  v: details?.status },
                    { l:"Area",    v: details?.area },
                  ].filter(r => r.v).map(r => (
                    <div key={r.l} className="pm-pc-row">
                      <span>{r.l}</span><span>{r.v}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </>
  );
}

/* ── inline styles for overlay/spinner (no className needed) ── */
const overlayStyle = {
  position:       "fixed", inset: 0, zIndex: 9000,
  background:     "rgba(0,0,0,0.85)",
  display:        "flex", alignItems: "center", justifyContent: "center",
};
const spinnerWrapStyle = {
  width: 60, height: 60,
  display: "flex", alignItems: "center", justifyContent: "center",
};
const spinnerStyle = {
  width: 40, height: 40,
  border: "3px solid rgba(201,168,76,0.2)",
  borderTopColor: "#C9A84C",
  borderRadius: "50%",
  animation: "pm-spin 0.8s linear infinite",
};

/* ══ CSS ══ */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;1,400&family=DM+Sans:wght@300;400;500;600&display=swap');

:root{--gold:#C9A84C;--gold-light:#E8CB7D;--dark:#0D0D0D;--dark2:#111111;--dark3:#161616;--text:#F5F0E8;--muted:#A09880;--border:rgba(201,168,76,0.18);}

@keyframes pm-spin{to{transform:rotate(360deg)}}
@keyframes pm-in{from{opacity:0;transform:scale(0.95) translateY(20px)}to{opacity:1;transform:scale(1) translateY(0)}}
@keyframes pm-anim{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}

.pm-overlay{
  position:fixed;inset:0;z-index:9000;
  background:rgba(0,0,0,0.85);
  display:flex;align-items:center;justify-content:center;
  padding:20px;
  animation:pm-anim .2s ease;
}

.pm-modal{
  position:relative;
  background:var(--dark2);
  border:1px solid var(--border);
  width:100%;max-width:960px;
  max-height:90vh;overflow-y:auto;
  scrollbar-width:thin;scrollbar-color:var(--border) transparent;
  box-shadow:0 40px 100px rgba(0,0,0,0.9);
  animation:pm-in .35s cubic-bezier(0.22,1,0.36,1) both;
}

.pm-close{
  position:sticky;top:12px;float:right;margin:12px 12px 0 0;
  width:32px;height:32px;
  background:rgba(0,0,0,0.7);border:1px solid var(--border);
  color:var(--muted);font-size:14px;cursor:pointer;
  display:flex;align-items:center;justify-content:center;
  transition:all .2s;z-index:10;
}
.pm-close:hover{border-color:var(--gold);color:var(--text);}

/* Gallery */
.pm-gallery{display:grid;grid-template-columns:1fr 80px;gap:4px;height:280px;clear:both;}
.pm-gallery-main{position:relative;overflow:hidden;height:100%;}
.pm-main-img{width:100%;height:100%;object-fit:cover;display:block;}
.pm-badges{position:absolute;top:12px;left:12px;display:flex;gap:8px;}
.pm-badge{font-size:8px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;padding:3px 9px;}
.pm-badge--buy{background:var(--gold);color:#080808;}
.pm-badge--rent{background:#3498db;color:#fff;}
.pm-badge--feat{background:rgba(0,0,0,0.75);border:1px solid rgba(201,168,76,.4);color:var(--gold);}

.pm-wish-btn{
  position:absolute;top:12px;right:12px;
  width:32px;height:32px;border-radius:50%;
  background:rgba(0,0,0,0.75);border:1px solid rgba(201,168,76,.3);
  color:var(--muted);font-size:15px;cursor:pointer;
  display:flex;align-items:center;justify-content:center;
  transition:all .25s;
}
.pm-wish-btn:hover{border-color:var(--gold);color:var(--gold);}
.pm-wish-btn.active{background:#dc2626;border-color:#dc2626;color:#fff;}

.pm-thumbs{display:flex;flex-direction:column;gap:4px;height:100%;overflow:hidden;}
.pm-thumb{flex:1;overflow:hidden;cursor:pointer;border:2px solid transparent;transition:border-color .2s;}
.pm-thumb.active{border-color:var(--gold);}
.pm-thumb img{width:100%;height:100%;object-fit:cover;}

/* Content layout */
.pm-content{display:grid;grid-template-columns:1fr 260px;gap:0;padding:0;}
.pm-left{padding:24px 28px;}
.pm-right{padding:24px 24px 24px 0;border-left:1px solid var(--border);}

.pm-type{font-size:9px;letter-spacing:.26em;text-transform:uppercase;color:var(--gold);margin-bottom:8px;display:flex;align-items:center;gap:8px;}
.pm-type::before{content:'';width:20px;height:1px;background:var(--gold);}
.pm-title{font-family:'Cormorant Garamond',serif;font-size:clamp(20px,3vw,30px);color:var(--text);font-weight:400;letter-spacing:.02em;margin-bottom:10px;line-height:1.2;}
.pm-location{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--muted);margin-bottom:14px;}
.pm-loc-dot{width:5px;height:5px;border-radius:50%;background:var(--gold);flex-shrink:0;}

.pm-specs{display:flex;gap:12px;flex-wrap:wrap;margin-bottom:18px;}
.pm-spec{display:flex;align-items:center;gap:5px;font-size:11px;color:var(--muted);background:var(--dark3);border:1px solid var(--border);padding:5px 10px;}
.pm-spec span{font-size:13px;}

/* Tabs */
.pm-tabs{display:flex;gap:0;border:1px solid var(--border);border-bottom:none;margin-bottom:0;}
.pm-tab{flex:1;padding:10px 8px;background:none;border:none;border-right:1px solid var(--border);border-bottom:1px solid var(--border);cursor:pointer;font-family:'DM Sans',sans-serif;font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);transition:all .2s;white-space:nowrap;}
.pm-tab:last-child{border-right:none;}
.pm-tab:hover{color:var(--text);}
.pm-tab.active{color:var(--gold);background:rgba(201,168,76,.07);border-bottom-color:var(--gold);}

.pm-tab-body{border:1px solid var(--border);border-top:none;padding:20px;}
.pm-anim{animation:pm-anim .3s ease both;}
.pm-overview{font-size:13px;color:var(--muted);line-height:1.8;margin-bottom:16px;}
.pm-no-data{font-size:12px;color:var(--muted);padding:12px 0;}

.pm-detail-grid{display:flex;flex-direction:column;}
.pm-detail-row{display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid rgba(201,168,76,.07);font-size:12px;}
.pm-detail-row:last-child{border-bottom:none;}
.pm-detail-lbl{color:var(--muted);letter-spacing:.06em;text-transform:uppercase;font-size:10px;}
.pm-detail-val{color:var(--text);}

.pm-amenities{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;}
.pm-amenity{display:flex;align-items:center;gap:8px;padding:8px 12px;background:var(--dark3);border:1px solid var(--border);font-size:11px;color:var(--muted);}

.pm-video{width:100%;display:block;max-height:200px;}
.pm-map{width:100%;height:200px;border:0;display:block;}

/* Price card */
.pm-price-card{background:var(--dark3);border:1px solid var(--border);padding:20px;}
.pm-price{font-family:'Cormorant Garamond',serif;font-size:28px;color:var(--gold);font-weight:400;line-height:1;margin-bottom:4px;}
.pm-price-unit{font-size:10px;color:var(--muted);letter-spacing:.08em;margin-bottom:16px;}

.pm-cta-btn{width:100%;padding:11px;border:none;cursor:pointer;font-family:'DM Sans',sans-serif;font-size:10px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;transition:all .25s;margin-bottom:8px;display:flex;align-items:center;justify-content:center;gap:6px;}
.pm-cta-cart{background:rgba(201,168,76,.1);border:1px solid rgba(201,168,76,.3)!important;color:var(--gold);}
.pm-cta-cart:hover{background:rgba(201,168,76,.2);}
.pm-cta-cart.active{background:rgba(88,214,141,.1);border:1px solid rgba(88,214,141,.3)!important;color:#58d68d;}
.pm-cta-visit{background:var(--gold);color:#080808;}
.pm-cta-visit:hover{background:var(--gold-light);}

.pm-secondary-btns{display:flex;gap:6px;margin-bottom:16px;}
.pm-sec-btn{flex:1;padding:8px 6px;background:none;border:1px solid var(--border);color:var(--muted);font-family:'DM Sans',sans-serif;font-size:9px;letter-spacing:.1em;text-transform:uppercase;cursor:pointer;text-align:center;text-decoration:none;display:flex;align-items:center;justify-content:center;transition:all .2s;}
.pm-sec-btn:hover{border-color:var(--gold);color:var(--gold);}
.pm-sec-btn.wished{color:#dc2626;border-color:rgba(220,38,38,.4);}

.pm-pc-details{}
.pm-pc-row{display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid rgba(201,168,76,.07);font-size:11px;}
.pm-pc-row:last-child{border-bottom:none;}
.pm-pc-row span:first-child{color:var(--muted);}
.pm-pc-row span:last-child{color:var(--text);}

@media(max-width:700px){
  .pm-content{grid-template-columns:1fr;}
  .pm-right{padding:0 20px 20px;border-left:none;border-top:1px solid var(--border);}
  .pm-gallery{grid-template-columns:1fr;height:220px;}
  .pm-thumbs{display:none;}
}
`;