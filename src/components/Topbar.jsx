import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

export default function Topbar() {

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

    <div style={{
      height: "65px",
      background: "#ffffff",
      display: "flex",
      justifyContent: "flex-end",
      alignItems: "center",
      padding: "0 30px",
      boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
      position: "sticky",
      fontFamily: "sans-serif"
    }}>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          cursor: "pointer",
          padding: "8px 12px",
          borderRadius: "8px",
          transition: "0.3s"
        }}
        onClick={() => setOpen(!open)}
      >

        <img
          src="https://i.pravatar.cc/40"
          alt="profile"
          style={{
            borderRadius: "50%",
            marginRight: "10px",
            width: "40px",
            height: "40px",
            border: "2px solid #e5e7eb"
          }}
        />

        <span style={{
          fontWeight: "500",
          color: "#374151"
        }}>
          {user ? user.name : "User"}
        </span>

      </div>

      {open && (

        <div style={{
          position: "absolute",
          top: "70px",
          right: "30px",
          background: "#ffffff",
          borderRadius: "10px",
          boxShadow: "0 6px 20px rgba(0,0,0,0.15)",
          width: "180px",
          overflow: "hidden"
        }}>

          <div
            style={{
              padding: "12px 15px",
              cursor: "pointer",
              borderBottom: "1px solid #eee",
              transition: "0.2s"
            }}
            onClick={() => navigate("/profile")}
          >
            👤 Profile
          </div>

          <div
            style={{
              padding: "12px 15px",
              cursor: "pointer",
              color: "#ef4444",
              fontWeight: "500"
            }}
            onClick={logout}
          >
            🚪 Logout
          </div>

        </div>

      )}

    </div>

  );
}