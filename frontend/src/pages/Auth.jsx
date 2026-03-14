// frontend/src/pages/Auth.jsx
import React, { useState } from "react";
import { api, saveToken } from "../api";

export default function Auth() {
  const [tab, setTab] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");

  async function doLogin() {
    setMsg("");
    try {
      const r = await api.post("/auth/login", { email, password });
      saveToken(r.data.token);
      setMsg("Logged in! Reloading…");
      location.href = "/";
    } catch (e) {
      setMsg(e?.response?.data?.detail || "Login failed");
    }
  }

  async function doRegister() {
    setMsg("");
    try {
      const r = await api.post("/auth/register", { email, password });
      saveToken(r.data.token);
      setMsg("Registered! Reloading…");
      location.href = "/";
    } catch (e) {
      setMsg(e?.response?.data?.detail || "Register failed");
    }
  }

  return (
    <div style={{ maxWidth: 420, margin: "60px auto" }}>
      <h2>{tab === "login" ? "Login" : "Register"}</h2>
      <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
        <button onClick={() => setTab("login")} disabled={tab === "login"}>Login</button>
        <button onClick={() => setTab("register")} disabled={tab === "register"}>Register</button>
      </div>
      <div style={{ display: "grid", gap: 8 }}>
        <input placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        {tab === "login" ? (
          <button onClick={doLogin}>Login</button>
        ) : (
          <button onClick={doRegister}>Create account</button>
        )}
      </div>
      {msg && <div style={{ marginTop: 10, color: "#b00020" }}>{msg}</div>}
    </div>
  );
}
