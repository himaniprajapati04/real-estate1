import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";

export default function Navbar() {

  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const data = localStorage.getItem("user");
    if (data) {
      setUser(JSON.parse(data));
    }
  }, []);

  const logout = () => {
    localStorage.removeItem("user");
    navigate("/login");
  };

  return (
    <nav style={{
      height: "70px",
      background: "#ffffff",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      padding: "0 40px",
      boxShadow: "0 2px 10px rgba(0,0,0,0.08)",
      position: "sticky",
      top: "0",
      zIndex: "100"
    }}>

      {/* Logo */}
      <div
        style={{
          fontSize: "22px",
          fontWeight: "bold",
          color: "#2563eb",
          cursor: "pointer"
        }}
        onClick={() => navigate("/")}
      >
        RealEstate
      </div>

      {/* Navigation Links */}
      <div style={{
        display: "flex",
        gap: "30px",
        fontWeight: "500"
      }}>
        <Link to="/" style={linkStyle}>Home</Link>
        <Link to="/properties" style={linkStyle}>Properties</Link>
        <Link to="/add-property" style={linkStyle}>Add Property</Link>
        <Link to="/contact" style={linkStyle}>Contact</Link>
      </div>

      {/* Right Section */}
      <div style={{
        display: "flex",
        alignItems: "center",
        gap: "20px",
        position: "relative"
      }}>

        {/* Search */}
        <input
          type="text"
          placeholder="Search property..."
          style={{
            padding: "8px 12px",
            borderRadius: "6px",
            border: "1px solid #ddd",
            outline: "none"
          }}
        />

        {/* Profile */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            cursor: "pointer"
          }}
          onClick={() => setOpen(!open)}
        >

          <img
            src="https://i.pravatar.cc/40"
            alt="profile"
            style={{
              width: "40px",
              height: "40px",
              borderRadius: "50%",
              marginRight: "8px"
            }}
          />

          <span style={{ fontWeight: "500" }}>
            {user ? user.name : "User"}
          </span>

        </div>

        {/* Dropdown */}
        {open && (
          <div style={{
            position: "absolute",
            top: "60px",
            right: "0",
            background: "white",
            borderRadius: "8px",
            boxShadow: "0 6px 20px rgba(0,0,0,0.15)",
            width: "160px"
          }}>

            <div
              style={dropdownItem}
              onClick={() => navigate("/profile")}
            >
              Profile
            </div>

            <div
              style={{ ...dropdownItem, color: "red" }}
              onClick={logout}
            >
              Logout
            </div>

          </div>
        )}

      </div>

    </nav>
  );
}

/* Styles */

const linkStyle = {
  textDecoration: "none",
  color: "#374151"
};

const dropdownItem = {
  padding: "12px",
  cursor: "pointer",
  borderBottom: "1px solid #eee"
};