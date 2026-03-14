// frontend/src/components/Navbar.jsx
import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { isAuthed, currentUser, clearToken } from "../api";
import NotifBell from "./NotifBell.jsx";

export default function Navbar() {
  const nav = useNavigate();
  const loc = useLocation();
  const me = currentUser();

  function logout() {
    clearToken();
    if (loc.pathname !== "/auth") nav("/auth");
    else nav(0);
  }

  const link = { textDecoration: "none", color: "#222", padding: "6px 10px", borderRadius: 6 };

  return (
    <div style={{
      position: "sticky", top: 0, zIndex: 10,
      display: "flex", alignItems: "center", gap: 12,
      padding: 12, background: "#fff", borderBottom: "1px solid #eee"
    }}>
      <Link to="/" style={{ ...link, fontWeight: 700 }}>FactCheck</Link>

      <Link to="/" style={link}>Home</Link>
      <Link to="/search" style={link}>Search</Link>
      <Link to="/add" style={link}>Add</Link>

      <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 10 }}>
        {isAuthed() && <NotifBell />}

        {isAuthed() ? (
          <>
            {/* ✅ Make sure this link points to /profile?id=<me.id> */}
            <Link to={`/profile?id=${me?.id || ""}`} style={link}>
              {me?.email ?? "Profile"}
            </Link>
            <button onClick={logout} style={{ padding: "6px 10px" }}>Logout</button>
          </>
        ) : (
          <Link to="/auth" style={link}>Login / Register</Link>
        )}
      </div>
    </div>
  );
}
