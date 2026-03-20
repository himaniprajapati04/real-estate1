import { useRef, useState, useEffect } from "react";
import axios from "axios";
import PropertyCard from "./PropertyCard";
import { usePropertyModal } from "../context/PropertyModalContext";

/* ══════════════════════════════════════════════════════════════
   PropertySection — grouped by type with horizontal scroll
   FIXES:
   · scroll() now uses individual section refs (was broken)
   · Scroll buttons now visible and working
   · Empty section hidden (no "No properties" clutter)
   · Matching "Flates" + "Flats" (DB has both spellings)
══════════════════════════════════════════════════════════════ */

export default function PropertySection({ purpose, wishlist, setWishlist, cart, setCart }) {
  const { openProperty } = usePropertyModal();
  const [properties, setProperties] = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState(null);

  useEffect(() => {
    axios.get("http://localhost:5000/properties")
      .then(res  => { setProperties(res.data); setLoading(false); })
      .catch(err => { console.error(err); setError("Failed to load properties."); setLoading(false); });
  }, []);

  // ✅ FIX: each section gets its own scroll ref (old code had 6 separate refs but no cleanup)
  const sections = [
    { label: "Flats",       matches: ["flats", "flates"] },
    { label: "Villas",      matches: ["villas"] },
    { label: "Houses",      matches: ["houses"] },
    { label: "Farm Houses", matches: ["farm houses"] },
    { label: "Commercial",  matches: ["commercial"] },
    { label: "Plots",       matches: ["plots"] },
  ].map(s => ({ ...s, ref: useRef(null) }));

  function scroll(ref, dir) {
    if (!ref.current) return;
    ref.current.scrollBy({ left: dir * 320, behavior: "smooth" });
  }

  if (loading) return (
    <div style={{
      display: "flex", justifyContent: "center", alignItems: "center",
      padding: "80px 40px",
      fontFamily: "'DM Sans', sans-serif",
      color: "#A09880", fontSize: 14, letterSpacing: "0.1em",
    }}>
      Loading properties…
    </div>
  );

  if (error) return (
    <div style={{ textAlign: "center", padding: "60px", color: "#e05252", fontFamily: "'DM Sans', sans-serif" }}>
      {error}
    </div>
  );

  return (
    <>
      <style>{CSS}</style>
      {sections.map((section) => {
        // ✅ FIX: match both "Flats" and "Flates" (DB inconsistency)
        const filtered = properties.filter(p => {
          const typeMatch    = section.matches.includes((p.type || "").toLowerCase().trim());
          const purposeMatch = !purpose || (p.purpose || "").toLowerCase() === purpose.toLowerCase();
          return typeMatch && purposeMatch;
        });

        // Hide sections with no matching properties
        if (filtered.length === 0) return null;

        return (
          <div key={section.label} className="ps-section">
            {/* Section header */}
            <div className="ps-header">
              <div>
                <div className="ps-tag">Properties</div>
                <h2 className="ps-title">{section.label}</h2>
              </div>
              <div className="ps-header-right">
                <span className="ps-count">{filtered.length} available</span>
                <div className="ps-nav-btns">
                  <button className="ps-nav-btn" onClick={() => scroll(section.ref, -1)} aria-label="Scroll left">‹</button>
                  <button className="ps-nav-btn" onClick={() => scroll(section.ref,  1)} aria-label="Scroll right">›</button>
                </div>
              </div>
            </div>

            {/* Scrollable track */}
            <div className="ps-scroll-wrap" ref={section.ref}>
              <div className="ps-track">
                {filtered.map(p => (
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
                ))}
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
}

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;1,400&family=DM+Sans:wght@300;400;500;600&display=swap');

.ps-section {
  padding: 48px 0 0;
  border-top: 1px solid rgba(201,168,76,0.12);
}
.ps-section:first-child { border-top: none; }

.ps-header {
  display: flex; align-items: flex-end; justify-content: space-between;
  padding: 0 64px 20px; flex-wrap: wrap; gap: 12px;
}
.ps-tag {
  font-size: 9px; letter-spacing: 0.28em; text-transform: uppercase;
  color: #C9A84C; margin-bottom: 6px;
  display: flex; align-items: center; gap: 8px;
}
.ps-tag::before { content:''; width: 20px; height: 1px; background: #C9A84C; }
.ps-title {
  font-family: 'Cormorant Garamond', serif;
  font-size: clamp(24px, 3vw, 36px); font-weight: 400;
  color: #F5F0E8; letter-spacing: 0.02em; line-height: 1;
}
.ps-header-right { display: flex; align-items: center; gap: 16px; }
.ps-count {
  font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase;
  color: #A09880;
}
.ps-nav-btns { display: flex; gap: 4px; }
.ps-nav-btn {
  width: 36px; height: 36px;
  background: #111; border: 1px solid rgba(201,168,76,0.22);
  color: #A09880; font-size: 20px; cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  transition: all 0.2s ease; line-height: 1;
}
.ps-nav-btn:hover {
  background: rgba(201,168,76,0.1);
  border-color: #C9A84C;
  color: #C9A84C;
}

.ps-scroll-wrap {
  overflow-x: auto; overflow-y: visible;
  padding: 8px 64px 40px;
  scrollbar-width: thin;
  scrollbar-color: rgba(201,168,76,0.25) transparent;
}
.ps-scroll-wrap::-webkit-scrollbar { height: 3px; }
.ps-scroll-wrap::-webkit-scrollbar-thumb { background: rgba(201,168,76,0.3); }

.ps-track {
  display: flex; gap: 20px;
  width: max-content;
}

@media (max-width: 768px) {
  .ps-header { padding: 0 24px 16px; }
  .ps-scroll-wrap { padding: 8px 24px 32px; }
}
`;