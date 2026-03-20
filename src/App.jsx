import { Routes, Route, useLocation, Navigate } from "react-router-dom";
import { useEffect, useState } from "react";

import Header from "./components/Header";
import PropertyModal from "./components/PropertyModal";
import { usePropertyModal } from "./context/PropertyModalContext";
import RealTimeChat from "./components/RealTimeChat";

/* ── MAIN PAGES ── */
import PropertyPage     from "./pages/PropertyPage";
import PropertyDetails  from "./pages/PropertyDetails";
import Properties       from "./pages/Properties";
import Contact          from "./pages/Contact";
import Buy              from "./pages/Buy";
import Rent             from "./pages/Rent";
import Login            from "./pages/Login";
import Signup           from "./pages/Signup";
import Profile          from "./pages/Profile";
import Settings         from "./pages/Settings";
import WishlistPage     from "./pages/WishlistPage";
import { CartPage }     from "./pages/CartPage";
import VisitRequestPage from "./pages/VisitRequestPage";
import Chatbot          from "./pages/Chatbot";
import AdminDashboard   from "./pages/admin/AdminDashboard";
import AgentDashboard   from "./pages/agent/AgentDashboard";
import SellerDashboard  from "./pages/seller/SellerDashboard";

// ═══════════════════════════════════════════════════════════
// HELPER — read current user from localStorage
// ═══════════════════════════════════════════════════════════
function getUser() {
  try { return JSON.parse(localStorage.getItem("user")) || null; }
  catch { return null; }
}

// ═══════════════════════════════════════════════════════════
// PROTECTED ROUTE
//   allowedRoles: string[]  — which roles can access
//   Not logged in  → /login
//   Wrong role     → /  (home)
// ═══════════════════════════════════════════════════════════
function ProtectedRoute({ element, allowedRoles }) {
  const user = getUser();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return element;
}

// ═══════════════════════════════════════════════════════════
// MAIN APP WRAPPER
// ═══════════════════════════════════════════════════════════
function AppWrapper() {
  const location = useLocation();
  const { selectedProperty, closeProperty } = usePropertyModal();

  /* ── Hide header on dashboards + auth ── */
  const hideHeader =
    location.pathname.startsWith("/admin")  ||
    location.pathname.startsWith("/agent")  ||
    location.pathname.startsWith("/seller") ||
    location.pathname === "/login"          ||
    location.pathname === "/signup";

  /* ── Hide floating chat on auth pages ── */
  const hideChat =
    location.pathname === "/login" ||
    location.pathname === "/signup";

  /* ── WISHLIST ── */
  const [wishlist, setWishlist] = useState(() => {
    try { return JSON.parse(localStorage.getItem("wishlist") || "[]"); }
    catch { return []; }
  });
  useEffect(() => {
    localStorage.setItem("wishlist", JSON.stringify(wishlist));
  }, [wishlist]);

  /* ── CART ── */
  const [cart, setCart] = useState(() => {
    try { return JSON.parse(localStorage.getItem("cart") || "[]"); }
    catch { return []; }
  });
  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(cart));
  }, [cart]);

  /* ── Body theme per route ── */
  useEffect(() => {
    document.body.classList.remove("theme-rent", "theme-buy", "theme-dark");
    if (location.pathname === "/rent") document.body.classList.add("theme-rent");
  }, [location.pathname]);

  /* ── Scroll to top on navigate ── */
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [location.pathname]);

  const listingProps = { wishlist, setWishlist, cart, setCart };

  return (
    <>
      {!hideHeader && <Header />}

      <Routes>

        {/* ══ PUBLIC — anyone can visit ══ */}
        <Route path="/"             element={<PropertyPage {...listingProps} />} />
        <Route path="/properties"   element={<Properties {...listingProps} />} />
        <Route path="/property/:id" element={<PropertyDetails />} />
        <Route path="/buy"          element={<Buy {...listingProps} />} />
        <Route path="/rent"         element={<Rent {...listingProps} />} />
        <Route path="/contact"      element={<Contact />} />
        <Route path="/chatbot"      element={<Chatbot />} />

        {/* ══ AUTH — redirect to home if already logged in ══ */}
        <Route path="/login"  element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        {/* ══ USER PAGES — any logged-in role ══ */}
        <Route path="/profile"
          element={
            <ProtectedRoute
              element={<Profile />}
              allowedRoles={["buyer","seller","agent","admin"]}
            />
          }
        />
        <Route path="/settings"
          element={
            <ProtectedRoute
              element={<Settings />}
              allowedRoles={["buyer","seller","agent","admin"]}
            />
          }
        />
        <Route path="/wishlist"
          element={
            <ProtectedRoute
              element={<WishlistPage {...listingProps} />}
              allowedRoles={["buyer","seller","agent","admin"]}
            />
          }
        />
        <Route path="/cart"
          element={
            <ProtectedRoute
              element={
                <CartPage
                  cart={cart}         setCart={setCart}
                  wishlist={wishlist} setWishlist={setWishlist}
                />
              }
              allowedRoles={["buyer","seller","agent","admin"]}
            />
          }
        />
        <Route path="/visit-request"
          element={
            <ProtectedRoute
              element={<VisitRequestPage cart={cart} />}
              allowedRoles={["buyer","seller","agent","admin"]}
            />
          }
        />

        {/* ══ ROLE-PROTECTED DASHBOARDS ══════════════════════
            /admin  → only role "admin"
            /agent  → only role "agent"
            /seller → only role "seller"
            Anyone else gets bounced to /login (not logged in)
            or / (wrong role)
        ══════════════════════════════════════════════════ */}
        <Route path="/admin"
          element={
            <ProtectedRoute
              element={<AdminDashboard />}
              allowedRoles={["admin"]}
            />
          }
        />
        <Route path="/agent"
          element={
            <ProtectedRoute
              element={<AgentDashboard />}
              allowedRoles={["agent"]}
            />
          }
        />
        <Route path="/seller"
          element={
            <ProtectedRoute
              element={<SellerDashboard />}
              allowedRoles={["seller"]}
            />
          }
        />

        {/* ══ 404 FALLBACK ══ */}
        <Route path="*" element={
          <div style={{
            minHeight:"100vh", display:"flex", flexDirection:"column",
            alignItems:"center", justifyContent:"center",
            background:"#0D0D0D", fontFamily:"'DM Sans',sans-serif",
            paddingTop:"130px",
          }}>
            <div style={{ fontSize:80, color:"rgba(201,168,76,0.2)", marginBottom:24,
              fontFamily:"'Cormorant Garamond',serif" }}>404</div>
            <div style={{ fontSize:22, color:"#F5F0E8", marginBottom:10,
              fontFamily:"'Cormorant Garamond',serif", fontWeight:400 }}>
              Page Not Found
            </div>
            <div style={{ fontSize:13, color:"#A09880", marginBottom:36 }}>
              The page you're looking for doesn't exist.
            </div>
            <a href="/" style={{
              padding:"12px 28px", background:"#C9A84C", color:"#080808",
              textDecoration:"none", fontFamily:"'DM Sans',sans-serif",
              fontSize:11, fontWeight:600, letterSpacing:"0.18em", textTransform:"uppercase",
            }}>Back to Home</a>
          </div>
        } />

      </Routes>

      {/* Global property quick-view modal */}
      <PropertyModal
        selectedProperty={selectedProperty}
        setSelectedProperty={closeProperty}
        wishlist={wishlist} setWishlist={setWishlist}
        cart={cart}         setCart={setCart}
      />

      {/* Floating real-time chat (hidden on login/signup) */}
      {!hideChat && <RealTimeChat />}
    </>
  );
}

export default AppWrapper;