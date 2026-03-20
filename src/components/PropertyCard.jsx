import React, { useState, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";

/* ════════════════════════════════════════════════════════
   PropertyCard — Luxury 3D · Gold / Dark · Persist Theme
   FIXES:
   · Image URL → /uploads/ (was /images/)
   · Wishlist add  → POST /api/wishlist  (was /api/wishlist/add)
   · Wishlist remove → DELETE /api/wishlist  (was /api/wishlist/remove)
   · isWishlisted / isInCart now checks property_id OR id
   · Price formatted with fmtPrice helper
════════════════════════════════════════════════════════ */

function fmtPrice(p) {
  if (!p && p !== 0) return "Price on Request";
  if (p >= 10000000) return `₹${(p / 10000000).toFixed(2)} Cr`;
  if (p >= 100000)   return `₹${(p / 100000).toFixed(2)} L`;
  return `₹${Number(p).toLocaleString("en-IN")}`;
}

const IMG = (n) =>
  n ? `http://localhost:5000/uploads/${n}`
    : "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=600&auto=format&fit=crop&q=70";

export default function PropertyCard({
  property,
  onClick,
  wishlist = [],
  setWishlist,
  cart     = [],
  setCart,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const cardRef  = useRef(null);
  const imgRef   = useRef(null);

  const [hovered,  setHovered]  = useState(false);
  const [cartAnim, setCartAnim] = useState(false);
  const [wishAnim, setWishAnim] = useState(false);
  const [imgErr,   setImgErr]   = useState(false);

  // ✅ FIX: check both property_id and id (DB returns property_id in joined queries)
  const isWishlisted = wishlist.some(i => (i.property_id || i.id) === property.id);
  const isInCart     = cart.some(i     => (i.property_id || i.id) === property.id);

  /* ── 3D tilt on mouse move ── */
  const onMouseMove = (e) => {
    if (!cardRef.current) return;
    const r  = cardRef.current.getBoundingClientRect();
    const dx = ((e.clientX - r.left)  / r.width  - 0.5) * 2;
    const dy = ((e.clientY - r.top)   / r.height - 0.5) * 2;
    cardRef.current.style.transform = `
      perspective(900px)
      rotateY(${dx * 9}deg)
      rotateX(${-dy * 6}deg)
      translateZ(30px)
      translateY(-14px)
      scale(1.04)
    `;
    if (imgRef.current) imgRef.current.style.transform = "scale(1.1)";
  };

  const onMouseEnter = () => {
    setHovered(true);
    if (!cardRef.current) return;
    cardRef.current.style.borderColor = "#C9A84C";
    cardRef.current.style.boxShadow = `
      0 50px 100px rgba(0,0,0,0.9),
      0  0    0  1px #C9A84C,
      0 24px 40px rgba(201,168,76,0.15),
      inset 0 1px 0 rgba(201,168,76,0.22)
    `;
  };

  const onMouseLeave = () => {
    setHovered(false);
    if (!cardRef.current) return;
    cardRef.current.style.transform   = "perspective(900px) rotateX(0) rotateY(0) translateZ(0) translateY(0) scale(1)";
    cardRef.current.style.boxShadow   = "";
    cardRef.current.style.borderColor = "";
    if (imgRef.current) imgRef.current.style.transform = "scale(1)";
  };

  /* ── Wishlist handler ── */
  const handleWishlist = async (e) => {
    e.stopPropagation();
    const user = JSON.parse(localStorage.getItem("user"));
    if (!user) { navigate("/login", { state: { from: location.pathname } }); return; }

    setWishAnim(true);
    setTimeout(() => setWishAnim(false), 420);

    try {
      if (isWishlisted) {
        // ✅ FIX: correct endpoint
        await axios.delete("http://localhost:5000/api/wishlist", {
          data: { user_id: user.id, property_id: property.id },
        });
        setWishlist(wishlist.filter(i => (i.property_id || i.id) !== property.id));
      } else {
        // ✅ FIX: correct endpoint
        await axios.post("http://localhost:5000/api/wishlist", {
          user_id: user.id, property_id: property.id,
        });
        setWishlist([...wishlist, { ...property, property_id: property.id }]);
      }
    } catch (err) {
      console.error("Wishlist error:", err);
    }
  };

  /* ── Cart handler ── */
  const handleCart = async (e) => {
    e.stopPropagation();
    const user = JSON.parse(localStorage.getItem("user"));
    if (!user) { navigate("/login", { state: { from: location.pathname } }); return; }

    setCartAnim(true);
    setTimeout(() => setCartAnim(false), 420);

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
    } catch (err) {
      console.error("Cart error:", err);
    }
  };

  /* ═══════════════ RENDER ═══════════════ */
  return (
    <div
      ref={cardRef}
      className="property-card"
      // ✅ FIX: onClick is passed from parent (openProperty) — must be called here
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      onMouseMove={onMouseMove}
      style={{
        position:       "relative",
        width:          "300px",
        minWidth:       "300px",
        maxWidth:       "300px",
        flex:           "0 0 300px",
        background:     "#131313",
        border:         "1px solid rgba(201,168,76,0.22)",
        overflow:       "visible",
        cursor:         "pointer",
        perspective:    "900px",
        transformStyle: "preserve-3d",
        transition:     "transform 0.5s cubic-bezier(0.23,1,0.32,1), box-shadow 0.5s ease, border-color 0.3s ease",
        willChange:     "transform",
      }}
    >
      {/* Gold floor glow */}
      <div style={{
        position:      "absolute",
        bottom:        "-18px",
        left:          "15%",
        right:         "15%",
        height:        "20px",
        background:    "radial-gradient(ellipse at center, rgba(201,168,76,0.26) 0%, transparent 70%)",
        opacity:       hovered ? 1 : 0,
        transition:    "opacity 0.5s ease",
        zIndex:        -1,
        filter:        "blur(6px)",
        pointerEvents: "none",
      }} />

      {/* ══ IMAGE BLOCK ══ */}
      <div style={{
        width:        "100%",
        height:       "200px",
        overflow:     "hidden",
        position:     "relative",
        borderBottom: "1px solid rgba(201,168,76,0.22)",
      }}>
        {/* ✅ FIX: /uploads/ not /images/ */}
        <img
          ref={imgRef}
          src={imgErr ? IMG() : IMG(property.image)}
          alt={property.title || property.type}
          onError={() => setImgErr(true)}
          style={{
            width:      "100%",
            height:     "100%",
            objectFit:  "cover",
            display:    "block",
            transition: "transform 0.7s cubic-bezier(0.23,1,0.32,1)",
          }}
        />

        {/* Type badge */}
        <span style={{
          position:      "absolute",
          top:           "14px",
          left:          "14px",
          background:    property.purpose === "rent" ? "#3498db" : "#C9A84C",
          color:         "#080808",
          fontSize:      "8px",
          fontWeight:    "700",
          letterSpacing: "0.24em",
          textTransform: "uppercase",
          padding:       "4px 11px",
          zIndex:        5,
          fontFamily:    "'DM Sans', sans-serif",
          pointerEvents: "none",
        }}>
          {property.purpose === "rent" ? "For Rent" : "For Sale"}
        </span>

        {/* Property type pill */}
        {property.type && (
          <span style={{
            position:      "absolute",
            bottom:        "12px",
            left:          "12px",
            background:    "rgba(0,0,0,0.75)",
            border:        "1px solid rgba(201,168,76,0.3)",
            color:         "#C9A84C",
            fontSize:      "8px",
            fontWeight:    "500",
            letterSpacing: "0.18em",
            textTransform: "uppercase",
            padding:       "3px 8px",
            zIndex:        5,
            fontFamily:    "'DM Sans', sans-serif",
            pointerEvents: "none",
          }}>
            {property.type}
          </span>
        )}

        {/* Featured badge */}
        {property.featured === 1 && (
          <span style={{
            position:      "absolute",
            top:           "14px",
            left:          property.purpose ? "80px" : "14px",
            background:    "rgba(0,0,0,0.8)",
            border:        "1px solid rgba(201,168,76,0.5)",
            color:         "#C9A84C",
            fontSize:      "8px",
            fontWeight:    "600",
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            padding:       "4px 10px",
            zIndex:        5,
            fontFamily:    "'DM Sans', sans-serif",
            pointerEvents: "none",
          }}>
            ★ Featured
          </span>
        )}

        {/* Wishlist heart button */}
        <button
          onClick={handleWishlist}
          aria-label={isWishlisted ? "Remove from wishlist" : "Save to wishlist"}
          style={{
            position:       "absolute",
            top:            "12px",
            right:          "12px",
            zIndex:         6,
            width:          "34px",
            height:         "34px",
            borderRadius:   "50%",
            background:     isWishlisted ? "#dc2626" : "rgba(8,8,8,0.78)",
            border:         isWishlisted
                              ? "1px solid #dc2626"
                              : "1px solid rgba(201,168,76,0.3)",
            color:          isWishlisted ? "#fff" : "#A09880",
            fontSize:       "15px",
            display:        "flex",
            alignItems:     "center",
            justifyContent: "center",
            cursor:         "pointer",
            backdropFilter: "blur(6px)",
            transition:     "all 0.3s ease",
            transform:      wishAnim ? "scale(1.38)" : "scale(1)",
            outline:        "none",
          }}
        >
          {isWishlisted ? "♥" : "♡"}
        </button>

        {/* Hover vignette */}
        <div style={{
          position:      "absolute",
          inset:         0,
          background:    "linear-gradient(180deg, transparent 45%, rgba(8,8,8,0.65) 100%)",
          opacity:       hovered ? 1 : 0,
          transition:    "opacity 0.4s ease",
          pointerEvents: "none",
        }} />
      </div>

      {/* ══ CONTENT BLOCK ══ */}
      <div style={{
        padding:       "20px 18px 22px",
        display:       "flex",
        flexDirection: "column",
        background:    "#131313",
        position:      "relative",
      }}>
        {/* Shimmer line on hover */}
        <div style={{
          position:      "absolute",
          top:           0,
          left:          "18px",
          right:         "18px",
          height:        "1px",
          background:    "linear-gradient(90deg, transparent, #C9A84C 50%, transparent)",
          opacity:       hovered ? 1 : 0,
          transition:    "opacity 0.4s ease",
          pointerEvents: "none",
        }} />

        {/* Title */}
        <h3 style={{
          fontFamily:    "'Cormorant Garamond', serif",
          fontSize:      "19px",
          fontWeight:    "400",
          color:         hovered ? "#E8CB7D" : "#F5F0E8",
          lineHeight:    "1.25",
          marginBottom:  "8px",
          letterSpacing: "0.01em",
          transition:    "color 0.25s ease",
          whiteSpace:    "nowrap",
          overflow:      "hidden",
          textOverflow:  "ellipsis",
        }}>
          {property.title || property.type}
        </h3>

        {/* Location */}
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(property.location)}`}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => e.stopPropagation()}
          style={{
            display:        "inline-flex",
            alignItems:     "center",
            gap:            "5px",
            fontSize:       "11px",
            color:          "#A09880",
            letterSpacing:  "0.05em",
            textDecoration: "none",
            fontFamily:     "'DM Sans', sans-serif",
            transition:     "color 0.25s ease",
            marginBottom:   "0",
          }}
          onMouseEnter={(e) => e.currentTarget.style.color = "#C9A84C"}
          onMouseLeave={(e) => e.currentTarget.style.color = "#A09880"}
        >
          <span style={{
            width:        "5px",
            height:       "5px",
            borderRadius: "50%",
            background:   "#C9A84C",
            flexShrink:   0,
            display:      "inline-block",
          }} />
          {property.location}
        </a>

        {/* Divider */}
        <span style={{
          display:    "block",
          width:      "100%",
          height:     "1px",
          background: "rgba(201,168,76,0.22)",
          margin:     "14px 0",
        }} />

        {/* Price — ✅ FIX: formatted price */}
        <p style={{
          fontFamily:    "'Cormorant Garamond', serif",
          fontSize:      "24px",
          fontWeight:    "400",
          color:         hovered ? "#E8CB7D" : "#C9A84C",
          letterSpacing: "0.02em",
          lineHeight:    "1",
          marginBottom:  "16px",
          transition:    "color 0.25s ease",
        }}>
          {fmtPrice(property.price)}
        </p>

        {/* Cart button */}
        <CartButton
          isInCart={isInCart}
          cartAnim={cartAnim}
          onClick={handleCart}
        />
      </div>
    </div>
  );
}

/* ════ CartButton ════ */
function CartButton({ isInCart, cartAnim, onClick }) {
  const [hover, setHover] = useState(false);

  const base = {
    width:         "100%",
    padding:       "11px 14px",
    fontFamily:    "'DM Sans', sans-serif",
    fontSize:      "9px",
    fontWeight:    "500",
    letterSpacing: "0.22em",
    textTransform: "uppercase",
    cursor:        "pointer",
    border:        "1px solid",
    outline:       "none",
    transition:    "all 0.3s ease",
    transform:     cartAnim ? "scale(1.06)" : hover ? "translateY(-2px)" : "scale(1)",
  };

  if (isInCart) {
    return (
      <button
        onClick={onClick}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        style={{
          ...base,
          background:  hover ? "rgba(220,38,38,0.14)" : "rgba(15,31,17,0.9)",
          color:       hover ? "#ff7070"               : "#4ade80",
          borderColor: hover ? "rgba(220,38,38,0.45)"  : "rgba(74,222,128,0.28)",
          boxShadow:   hover ? "0 4px 16px rgba(220,38,38,0.2)" : "none",
        }}
      >
        {hover ? "✕  Remove" : "✓  In Cart"}
      </button>
    );
  }

  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        ...base,
        background:  hover ? "#C9A84C"                         : "transparent",
        color:       hover ? "#080808"                         : "#C9A84C",
        borderColor: hover ? "#C9A84C"                         : "rgba(201,168,76,0.22)",
        boxShadow:   hover ? "0 8px 24px rgba(201,168,76,0.3)" : "none",
      }}
    >
      {hover ? "Add to Cart  →" : "◻  Add to Cart"}
    </button>
  );
}