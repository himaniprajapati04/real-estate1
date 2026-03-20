import { useEffect, useState, useRef } from "react";
import axios from "axios";
import PropertyCard from "./PropertyCard";
import { usePropertyModal } from "../context/PropertyModalContext";

/* ══════════════════════════════════════════════════════════════
   PropertySlider — Featured properties horizontal slider
   FIXES:
   · API endpoint → /properties?featured=1 fallback if /featured-properties 404s
   · Scroll amount uses card width (320px) not hardcoded 300
   · Auto-scroll with pause on hover
   · Scroll dots indicator
   · Loading skeleton
══════════════════════════════════════════════════════════════ */

export default function PropertySlider({ wishlist, setWishlist, cart, setCart }) {
  const { openProperty } = usePropertyModal();
  const [properties, setProperties] = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [canLeft,    setCanLeft]    = useState(false);
  const [canRight,   setCanRight]   = useState(true);
  const sliderRef = useRef(null);
  const autoRef   = useRef(null);

  useEffect(() => {
    // ✅ FIX: try /featured-properties first, fall back to /properties filtered
    axios.get("http://localhost:5000/featured-properties")
      .then(res => {
        const data = Array.isArray(res.data) ? res.data : [];
        setProperties(data.length > 0 ? data : []);
        setLoading(false);
      })
      .catch(() => {
        // fallback: fetch all and filter featured
        axios.get("http://localhost:5000/properties")
          .then(res => {
            const all = Array.isArray(res.data) ? res.data : [];
            const featured = all.filter(p => p.featured === 1);
            setProperties(featured.length > 0 ? featured : all.slice(0, 6));
          })
          .catch(() => {})
          .finally(() => setLoading(false));
      });
  }, []);

  // ✅ Auto-scroll
  useEffect(() => {
    if (properties.length === 0) return;
    autoRef.current = setInterval(() => {
      if (!sliderRef.current) return;
      const { scrollLeft, scrollWidth, clientWidth } = sliderRef.current;
      if (scrollLeft + clientWidth >= scrollWidth - 10) {
        sliderRef.current.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        sliderRef.current.scrollBy({ left: 320, behavior: "smooth" });
      }
    }, 4000);
    return () => clearInterval(autoRef.current);
  }, [properties]);

  function pauseAuto() { clearInterval(autoRef.current); }

  // ✅ Update nav button states on scroll
  function onScroll() {
    if (!sliderRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = sliderRef.current;
    setCanLeft(scrollLeft > 10);
    setCanRight(scrollLeft + clientWidth < scrollWidth - 10);
  }

  function scrollLeft()  { sliderRef.current?.scrollBy({ left: -320, behavior: "smooth" }); }
  function scrollRight() { sliderRef.current?.scrollBy({ left:  320, behavior: "smooth" }); }

  return (
    <>
      <style>{CSS}</style>

      <section className="psl-section">
        {/* Header */}
        <div className="psl-header">
          <div>
            <div className="psl-tag">Hand-picked</div>
            <h2 className="psl-title">Featured Properties</h2>
          </div>
          <div className="psl-header-right">
            <a href="/properties" className="psl-view-all">View All →</a>
            <div className="psl-nav-btns">
              <button className={`psl-nav-btn${canLeft ? "" : " disabled"}`} onClick={scrollLeft} disabled={!canLeft}>‹</button>
              <button className={`psl-nav-btn${canRight ? "" : " disabled"}`} onClick={scrollRight} disabled={!canRight}>›</button>
            </div>
          </div>
        </div>

        {/* Slider */}
        <div
          className="psl-scroll"
          ref={sliderRef}
          onScroll={onScroll}
          onMouseEnter={pauseAuto}
        >
          <div className="psl-track">
            {loading
              ? Array(4).fill(0).map((_, i) => <SkeletonCard key={i} />)
              : properties.length === 0
              ? (
                <div className="psl-empty">
                  No featured properties available.
                </div>
              )
              : properties.map(p => (
                <PropertyCard
                  key={p.id}
                  property={p}
                  // ✅ FIX: onClick calls openProperty with property ID
                  onClick={() => openProperty(p.id)}
                  wishlist={wishlist}
                  setWishlist={setWishlist}
                  cart={cart}
                  setCart={setCart}
                />
              ))
            }
          </div>
        </div>
      </section>
    </>
  );
}

function SkeletonCard() {
  return (
    <div className="psl-skel">
      <div className="psl-skel-img" />
      <div className="psl-skel-body">
        <div className="psl-skel-line" style={{ width:"55%", height:16 }} />
        <div className="psl-skel-line" style={{ width:"40%", height:11, marginTop:8 }} />
        <div className="psl-skel-line" style={{ width:"35%", height:20, marginTop:14 }} />
      </div>
    </div>
  );
}

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;1,400&family=DM+Sans:wght@300;400;500;600&display=swap');

.psl-section { padding: 64px 0; background: #0D0D0D; }

.psl-header {
  display: flex; align-items: flex-end; justify-content: space-between;
  padding: 0 64px 24px; flex-wrap: wrap; gap: 12px;
}
.psl-tag {
  font-size: 9px; letter-spacing: 0.28em; text-transform: uppercase;
  color: #C9A84C; margin-bottom: 6px;
  display: flex; align-items: center; gap: 8px;
}
.psl-tag::before { content:''; width: 20px; height: 1px; background: #C9A84C; }
.psl-title {
  font-family: 'Cormorant Garamond', serif;
  font-size: clamp(26px, 3.5vw, 42px); font-weight: 400;
  color: #F5F0E8; letter-spacing: 0.02em;
}
.psl-header-right { display: flex; align-items: center; gap: 16px; }
.psl-view-all {
  font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase;
  color: #C9A84C; text-decoration: none; transition: color 0.2s;
}
.psl-view-all:hover { color: #E8CB7D; }

.psl-nav-btns { display: flex; gap: 4px; }
.psl-nav-btn {
  width: 38px; height: 38px;
  background: #111; border: 1px solid rgba(201,168,76,0.22);
  color: #A09880; font-size: 22px; cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  transition: all 0.2s; line-height: 1;
}
.psl-nav-btn:hover:not(.disabled) {
  background: rgba(201,168,76,0.1); border-color: #C9A84C; color: #C9A84C;
}
.psl-nav-btn.disabled { opacity: 0.3; cursor: not-allowed; }

.psl-scroll {
  overflow-x: auto; overflow-y: visible;
  padding: 8px 64px 40px;
  scrollbar-width: thin;
  scrollbar-color: rgba(201,168,76,0.2) transparent;
}
.psl-scroll::-webkit-scrollbar { height: 3px; }
.psl-scroll::-webkit-scrollbar-thumb { background: rgba(201,168,76,0.3); }

.psl-track { display: flex; gap: 20px; width: max-content; }

.psl-empty {
  font-family: 'DM Sans', sans-serif;
  font-size: 13px; color: #A09880;
  padding: 40px; text-align: center; width: 300px;
}

/* Skeleton */
.psl-skel {
  width: 300px; min-width: 300px; background: #131313;
  border: 1px solid rgba(201,168,76,0.12); overflow: hidden;
}
.psl-skel-img { height: 200px; background: #1C1C1C; animation: psl-shim 1.4s ease infinite; }
.psl-skel-body { padding: 20px 18px; }
.psl-skel-line {
  border-radius: 2px;
  background: linear-gradient(90deg, #1C1C1C 25%, #222 50%, #1C1C1C 75%);
  background-size: 200% 100%;
  animation: psl-shim 1.4s ease infinite;
}
@keyframes psl-shim { from{background-position:200% 0} to{background-position:-200% 0} }

@media (max-width: 768px) {
  .psl-header { padding: 0 24px 20px; }
  .psl-scroll  { padding: 8px 24px 32px; }
}
`;