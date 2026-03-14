// frontend/src/pages/Search.jsx
import React, { useState } from "react";
import { api } from "../api";
import { Link } from "react-router-dom";

export default function Search() {
  const [qCountry, setQCountry] = useState("");
  const [qType, setQType] = useState("");
  const [items, setItems] = useState([]);
  const [err, setErr] = useState("");

  async function runSearch() {
    setErr("");
    try {
      const params = {};
      if (qCountry.trim()) params.country = qCountry.trim();
      if (qType) params.type = qType;
      const r = await api.get("/posts/feed", { params }); // reuse feed w/ filters
      setItems(r.data.items || []);
    } catch (e) {
      setErr(e?.response?.data?.detail || "Search failed");
    }
  }

  return (
    <div style={{ maxWidth: 720, margin: "24px auto" }}>
      <h2>Search</h2>
      <div style={{ display: "flex", gap: 8 }}>
        <input
          placeholder="Country (e.g. RO)"
          value={qCountry}
          onChange={e => setQCountry(e.target.value)}
          style={{ padding: 8, border: "1px solid #ccc", borderRadius: 6 }}
        />
        <select value={qType} onChange={e => setQType(e.target.value)}>
          <option value="">any type</option>
          <option value="text">text</option>
          <option value="image">image</option>
          <option value="video">video</option>
          <option value="link">link</option>
        </select>
        <button onClick={runSearch}>Search</button>
      </div>

      {err && <div style={{ color: "#b00020", marginTop: 12 }}>{err}</div>}

      <ul style={{ listStyle: "none", padding: 0, marginTop: 16 }}>
        {items.map(p => (
          <li key={p.id} style={{ border: "1px solid #eee", borderRadius: 8, padding: 12, margin: "10px 0" }}>
            <div style={{ fontSize: 13, color: "#666" }}>
              #{p.id} • <Link to={`/profile?id=${p.user_id}`}>@{p.author}</Link>
            </div>
            <div style={{ marginTop: 6, whiteSpace: "pre-wrap" }}>{p.text}</div>
            <div style={{ marginTop: 8, fontSize: 12, color: "#555" }}>
              {p.type} • {p.country || "—"} • Ratings {p.ratings_count ?? 0} • Likes {p.likes_count ?? 0}
            </div>
          </li>
        ))}
        {items.length === 0 && <div style={{ color: "#666", marginTop: 12 }}>No results yet.</div>}
      </ul>
    </div>
  );
}
