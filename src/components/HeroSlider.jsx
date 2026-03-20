import { useEffect, useState, useCallback, useRef } from "react";
import { usePropertyModal } from "../context/PropertyModalContext";
import axios from "axios";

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

  /* ── Slider wrap ── */
  .hs-wrap {
    position: relative;
    width: 100%;
    height: 100vh;
    min-height: 560px;
    max-height: 780px;
    overflow: hidden;
    background: var(--dark);
    font-family: 'DM Sans', sans-serif;
  }

  /* ── Slides ── */
  .hs-slide {
    position: absolute;
    inset: 0;
    background-size: cover;
    background-position: center;
    opacity: 0;
    transform: scale(1.05);
    transition: opacity 0.9s ease, transform 0.9s ease;
    cursor: pointer;
    user-select: none;
  }
  .hs-slide.active {
    opacity: 1;
    transform: scale(1);
  }

  /* ── Overlay ── */
  .hs-overlay {
    position: absolute;
    inset: 0;
    background: linear-gradient(
      105deg,
      rgba(13, 13, 13, 0.90) 0%,
      rgba(13, 13, 13, 0.55) 55%,
      rgba(13, 13, 13, 0.18) 100%
    );
  }

  /* ── Gold vertical accent bar ── */
  .hs-accent-bar {
    position: absolute;
    left: 48px;
    top: 50%;
    transform: translateY(-50%);
    width: 2px;
    height: 0;
    background: var(--gold);
    transition: height 0.8s 0.4s ease;
  }
  .hs-slide.active .hs-accent-bar { height: 130px; }

  /* ── Content block ── */
  .hs-content {
    position: absolute;
    left: 80px;
    top: 50%;
    transform: translateY(-50%);
    z-index: 2;
    max-width: 520px;
  }

  /* ── Badge ── */
  .hs-badge {
    display: inline-block;
    font-size: 9px;
    font-weight: 500;
    letter-spacing: 0.28em;
    text-transform: uppercase;
    color: var(--dark);
    background: var(--gold);
    padding: 5px 14px;
    margin-bottom: 18px;
    opacity: 0;
    transform: translateY(12px);
    transition: opacity 0.6s 0.3s ease, transform 0.6s 0.3s ease;
  }
  .hs-slide.active .hs-badge { opacity: 1; transform: translateY(0); }

  /* ── Tags ── */
  .hs-tags {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    margin-bottom: 16px;
    opacity: 0;
    transform: translateY(8px);
    transition: opacity 0.5s 0.38s ease, transform 0.5s 0.38s ease;
  }
  .hs-slide.active .hs-tags { opacity: 1; transform: translateY(0); }
  .hs-tag {
    font-size: 9px;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: var(--muted);
    border: 1px solid var(--border);
    padding: 4px 10px;
  }

  /* ── Title ── */
  .hs-title {
    font-family: 'Cormorant Garamond', serif;
    font-size: 52px;
    font-weight: 400;
    line-height: 1.1;
    color: var(--text);
    letter-spacing: 0.02em;
    margin-bottom: 14px;
    opacity: 0;
    transform: translateY(18px);
    transition: opacity 0.7s 0.45s ease, transform 0.7s 0.45s ease;
  }
  .hs-slide.active .hs-title { opacity: 1; transform: translateY(0); }

  /* ── Location ── */
  .hs-location {
    font-size: 13px;
    font-weight: 300;
    letter-spacing: 0.1em;
    color: var(--muted);
    margin-bottom: 22px;
    display: flex;
    align-items: center;
    gap: 10px;
    opacity: 0;
    transform: translateY(12px);
    transition: opacity 0.6s 0.55s ease, transform 0.6s 0.55s ease;
  }
  .hs-slide.active .hs-location { opacity: 1; transform: translateY(0); }
  .hs-location::before {
    content: '';
    display: inline-block;
    width: 18px;
    height: 1px;
    background: var(--gold);
    flex-shrink: 0;
  }

  /* ── Price ── */
  .hs-price {
    font-family: 'Cormorant Garamond', serif;
    font-size: 34px;
    font-weight: 500;
    color: var(--gold);
    letter-spacing: 0.04em;
    margin-bottom: 34px;
    opacity: 0;
    transform: translateY(12px);
    transition: opacity 0.6s 0.62s ease, transform 0.6s 0.62s ease;
  }
  .hs-slide.active .hs-price { opacity: 1; transform: translateY(0); }

  /* ── Actions ── */
  .hs-actions {
    display: flex;
    align-items: center;
    gap: 16px;
    flex-wrap: wrap;
    opacity: 0;
    transform: translateY(12px);
    transition: opacity 0.6s 0.72s ease, transform 0.6s 0.72s ease;
  }
  .hs-slide.active .hs-actions { opacity: 1; transform: translateY(0); }

  .hs-btn-primary {
    font-family: 'DM Sans', sans-serif;
    font-size: 11px;
    font-weight: 500;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    background: var(--gold);
    color: var(--dark);
    border: none;
    padding: 13px 30px;
    cursor: pointer;
    transition: background 0.3s, transform 0.2s;
  }
  .hs-btn-primary:hover { background: var(--gold-light); transform: translateY(-2px); }

  .hs-btn-secondary {
    font-family: 'DM Sans', sans-serif;
    font-size: 11px;
    font-weight: 400;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    background: transparent;
    color: var(--muted);
    border: 1px solid var(--border);
    padding: 13px 30px;
    cursor: pointer;
    transition: color 0.3s, border-color 0.3s, background 0.3s;
  }
  .hs-btn-secondary:hover { color: var(--text); border-color: rgba(201,168,76,0.5); background: rgba(201,168,76,0.05); }
  .hs-btn-secondary.wishlisted { color: var(--gold); border-color: var(--gold); }

  /* ── Slide counter (top-right) ── */
  .hs-counter {
    position: absolute;
    right: 52px;
    top: 50%;
    transform: translateY(-50%);
    z-index: 4;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    pointer-events: none;
  }
  .hs-count-current {
    font-family: 'Cormorant Garamond', serif;
    font-size: 46px;
    font-weight: 300;
    color: var(--text);
    line-height: 1;
    opacity: 0.85;
  }
  .hs-count-sep { width: 1px; height: 44px; background: var(--border); }
  .hs-count-total {
    font-family: 'DM Sans', sans-serif;
    font-size: 11px;
    font-weight: 300;
    color: var(--muted);
    letter-spacing: 0.1em;
  }

  /* ── Bottom nav: dots + arrows ── */
  .hs-nav {
    position: absolute;
    bottom: 36px;
    left: 80px;
    z-index: 4;
    display: flex;
    align-items: center;
    gap: 24px;
  }
  .hs-dots { display: flex; gap: 8px; align-items: center; }
  .hs-dot {
    width: 22px;
    height: 1px;
    background: rgba(201, 168, 76, 0.3);
    cursor: pointer;
    transition: width 0.4s ease, background 0.4s ease;
    border: none;
    padding: 0;
  }
  .hs-dot.active { width: 44px; background: var(--gold); }

  .hs-arrows { display: flex; gap: 8px; }
  .hs-arrow {
    width: 42px;
    height: 42px;
    border: 1px solid var(--border);
    background: rgba(13, 13, 13, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: border-color 0.3s, background 0.3s, color 0.3s;
    color: var(--muted);
    font-size: 16px;
    line-height: 1;
  }
  .hs-arrow:hover { border-color: var(--gold); color: var(--gold); background: rgba(13,13,13,0.8); }

  /* ── Auto-play progress bar ── */
  .hs-progress {
    position: absolute;
    bottom: 0;
    left: 0;
    height: 2px;
    background: var(--gold);
    width: 0%;
    z-index: 5;
    opacity: 0.8;
  }
  .hs-progress.running {
    animation: hs-progressFill 5s linear forwards;
  }
  @keyframes hs-progressFill { from { width: 0%; } to { width: 100%; } }

  /* ── Skeleton loader state ── */
  .hs-skeleton {
    position: absolute;
    inset: 0;
    background: var(--dark2);
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: center;
    padding: 0 80px;
    gap: 16px;
  }
  .hs-skel-bar {
    background: rgba(201,168,76,0.08);
    border-radius: 0;
    animation: hs-shimmer 1.5s ease infinite;
  }
  @keyframes hs-shimmer {
    0%,100% { opacity: 0.4; }
    50%      { opacity: 0.8; }
  }

  /* ── Responsive ── */
  @media (max-width: 900px) {
    .hs-counter { display: none; }
    .hs-content { left: 56px; max-width: calc(100% - 80px); }
    .hs-accent-bar { left: 24px; }
    .hs-nav { left: 56px; }
    .hs-title { font-size: 38px; }
  }
  @media (max-width: 600px) {
    .hs-content { left: 24px; max-width: calc(100% - 48px); }
    .hs-nav { left: 24px; bottom: 24px; }
    .hs-title { font-size: 30px; }
    .hs-price { font-size: 26px; }
    .hs-actions { flex-direction: column; align-items: flex-start; }
    .hs-btn-primary, .hs-btn-secondary { width: 100%; text-align: center; }
  }
`;

/* ─────────────────────────── HELPERS ─────────────────────────── */
function pad(n) { return n < 10 ? `0${n}` : `${n}`; }

/* ─────────────────────────── COMPONENT ─────────────────────────── */
export default function HeroSlider({ wishlist = [], setWishlist, cart = [], setCart }) {
  const [slides, setSlides]       = useState([]);
  const [index, setIndex]         = useState(0);
  const [progKey, setProgKey]     = useState(0); // forces progress bar restart
  const { openProperty }          = usePropertyModal();
  const intervalRef               = useRef(null);

  /* ── Fetch slides ── */
  useEffect(() => {
    axios
      .get("http://localhost:5000/featured-properties")
      .then((res) => setSlides(res.data))
      .catch((err) => console.error(err));
  }, []);

  /* ── Auto-play ── */
  const goTo = useCallback((n) => {
    setIndex(n);
    setProgKey((k) => k + 1); // restart progress animation
  }, []);

  useEffect(() => {
    if (!slides.length) return;
    clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      goTo((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(intervalRef.current);
  }, [slides, goTo]);

  /* ── Wishlist toggle ── */
  const toggleWishlist = useCallback((e, slide) => {
    e.stopPropagation();
    setWishlist?.((prev) =>
      prev.some((p) => p.id === slide.id)
        ? prev.filter((p) => p.id !== slide.id)
        : [...prev, slide]
    );
  }, [setWishlist]);

  /* ── Skeleton ── */
  if (!slides.length) {
    return (
      <>
        <style>{styles}</style>
        <div className="hs-wrap">
          <div className="hs-skeleton">
            <div className="hs-skel-bar" style={{ width: 80,  height: 20 }} />
            <div className="hs-skel-bar" style={{ width: 340, height: 52 }} />
            <div className="hs-skel-bar" style={{ width: 200, height: 16 }} />
            <div className="hs-skel-bar" style={{ width: 160, height: 34 }} />
            <div style={{ display: "flex", gap: 12, marginTop: 8 }}>
              <div className="hs-skel-bar" style={{ width: 130, height: 44 }} />
              <div className="hs-skel-bar" style={{ width: 130, height: 44 }} />
            </div>
          </div>
        </div>
      </>
    );
  }

  const prev = () => goTo((index - 1 + slides.length) % slides.length);
  const next = () => goTo((index + 1) % slides.length);

  return (
    <>
      <style>{styles}</style>
      <section className="hs-wrap" aria-label="Featured Properties">

        {/* ── Slides ── */}
        {slides.map((slide, i) => {
          const isWishlisted = wishlist.some((p) => p.id === slide.id);
          return (
            <div
              key={slide.id}
              className={`hs-slide ${i === index ? "active" : ""}`}
              style={{ backgroundImage: `url(http://localhost:5000/images/${slide.image})` }}
              onClick={() => openProperty(slide.id)}
              role="button"
              tabIndex={i === index ? 0 : -1}
              onKeyDown={(e) => e.key === "Enter" && openProperty(slide.id)}
              aria-label={`View ${slide.title}`}
            >
              <div className="hs-overlay" />
              <div className="hs-accent-bar" />

              <div className="hs-content">
                {/* Badge */}
                {slide.badge && (
                  <div className="hs-badge">{slide.badge}</div>
                )}

                {/* Tags */}
                {slide.tags?.length > 0 && (
                  <div className="hs-tags">
                    {slide.tags.map((tag) => (
                      <div key={tag} className="hs-tag">{tag}</div>
                    ))}
                  </div>
                )}

                {/* Title */}
                <h2 className="hs-title">{slide.title}</h2>

                {/* Location */}
                <p className="hs-location">{slide.location}</p>

                {/* Price */}
                <div className="hs-price">₹ {slide.price}</div>

                {/* Actions */}
                <div className="hs-actions" onClick={(e) => e.stopPropagation()}>
                  <button
                    className="hs-btn-primary"
                    onClick={() => openProperty(slide.id)}
                  >
                    View Property
                  </button>
                  <button
                    className={`hs-btn-secondary${isWishlisted ? " wishlisted" : ""}`}
                    onClick={(e) => toggleWishlist(e, slide)}
                  >
                    {isWishlisted ? "✦ Wishlisted" : "Add to Wishlist"}
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        {/* ── Slide counter ── */}
        <div className="hs-counter" aria-hidden="true">
          <div className="hs-count-current">{pad(index + 1)}</div>
          <div className="hs-count-sep" />
          <div className="hs-count-total">{pad(slides.length)}</div>
        </div>

        {/* ── Bottom nav ── */}
        <div className="hs-nav">
          {/* Dots */}
          <div className="hs-dots" role="tablist" aria-label="Slide navigation">
            {slides.map((_, i) => (
              <button
                key={i}
                className={`hs-dot ${i === index ? "active" : ""}`}
                onClick={() => goTo(i)}
                role="tab"
                aria-selected={i === index}
                aria-label={`Go to slide ${i + 1}`}
              />
            ))}
          </div>

          {/* Arrows */}
          <div className="hs-arrows">
            <button className="hs-arrow" onClick={prev} aria-label="Previous slide">&#8592;</button>
            <button className="hs-arrow" onClick={next} aria-label="Next slide">&#8594;</button>
          </div>
        </div>

        {/* ── Auto-play progress bar ── */}
        <div
          key={progKey}
          className="hs-progress running"
          aria-hidden="true"
        />
      </section>
    </>
  );
}