// frontend/src/pages/Profile.jsx
import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { api, currentUser, isAuthed } from "../api";

function useQuery() {
  return new URLSearchParams(useLocation().search);
}

export default function Profile() {
  const me = currentUser();
  const query = useQuery();
  const targetId = query.get("id") || (me ? String(me.id) : null);

  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    setErr("");
    setData(null);

    if (!isAuthed()) {
      setErr("Please login first.");
      setLoading(false);
      return;
    }
    if (!targetId) {
      setErr("No user selected.");
      setLoading(false);
      return;
    }

    try {
      // ✅ correct route — your API serves profile here
      const r = await api.get(`/users/${targetId}/profile`);
      setData(r.data);
    } catch (e) {
      console.error(e);
      setErr(
        e?.response?.data?.detail ||
          `Failed to load profile for user ${targetId}`
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetId]);

  if (loading) return <div style={{ padding: 16 }}>Loading…</div>;
  if (err) return <div style={{ padding: 16, color: "#b00020" }}>{err}</div>;
  if (!data) return <div style={{ padding: 16 }}>No data.</div>;

  const isMe = me && data.user?.id === me.id;

  return (
    <div style={{ maxWidth: 780, margin: "24px auto" }}>
      <h2>Profile</h2>

      <div style={{ border: "1px solid #eee", borderRadius: 8, padding: 12 }}>
        <div>
          <b>{data.user?.email}</b>
          {isMe && <span style={{ marginLeft: 8, color: "#888" }}>(you)</span>}
        </div>
        <div>User ID: {data.user?.id}</div>
        {data.followers != null && <div>Followers: {data.followers}</div>}
        {data.following != null && <div>Following: {data.following}</div>}
      </div>

      <h3 style={{ marginTop: 20 }}>Posts</h3>
      <ul style={{ listStyle: "none", padding: 0 }}>
        {(data.posts || []).map((p) => (
          <li
            key={p.id}
            style={{
              border: "1px solid #eee",
              borderRadius: 8,
              padding: 10,
              margin: "8px 0",
            }}
          >
            #{p.id} — {p.text}
            <div style={{ fontSize: 12, color: "#666" }}>
              F {Number(p.factuality_avg ?? 0).toFixed(1)} • A{" "}
              {Number(p.agreeability_avg ?? 0).toFixed(1)} • R{" "}
              {p.ratings_count ?? 0}
            </div>
          </li>
        ))}
        {(!data.posts || data.posts.length === 0) && <div>No posts yet.</div>}
      </ul>
    </div>
  );
}
