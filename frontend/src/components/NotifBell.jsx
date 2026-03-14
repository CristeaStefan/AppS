// frontend/src/components/NotifBell.jsx
import React, { useEffect, useState } from "react";
import { api } from "../api";

function formatItem(n) {
  const when = new Date(n.created_at).toLocaleString();
  const who = n.actor_email || n.actor || "someone";
  const pid = n.post_id ? ` #${n.post_id}` : "";

  switch (n.type) {
    case "like":
      return { title: `${who} liked your post${pid}`, when };
    case "comment":
      return { title: `${who} commented on your post${pid}`, when, extra: n.payload?.text };
    case "rating":
      return {
        title: `${who} rated your post${pid}`,
        when,
        extra: `A:${n.payload?.agreeability ?? "?"} F:${n.payload?.factuality ?? "?"}`,
      };
    case "follow":
      return { title: `${who} followed you`, when };
    default:
      return { title: `${n.type} — ${JSON.stringify(n.payload || {})}`, when };
  }
}

export default function NotifBell() {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const unread = items.filter(i => !i.is_read).length;

  async function load() {
    try {
      const r = await api.get("/notifications");
      setItems(r.data.items || []);
    } catch (e) {
      console.error(e);
    }
  }
  async function markAllRead() {
    try {
      await api.post("/notifications/read-all");
      load();
    } catch (e) {
      console.error(e);
    }
  }

  useEffect(() => { load(); }, []);

  return (
    <div style={{ position: "relative" }}>
      <button onClick={() => setOpen(v => !v)}>🔔 {unread}</button>
      {open && (
        <div
          style={{
            position: "absolute",
            right: 0,
            top: 34,
            width: 360,
            maxHeight: 420,
            overflow: "auto",
            background: "#fff",
            border: "1px solid #eee",
            borderRadius: 10,
            boxShadow: "0 10px 30px rgba(0,0,0,.08)",
            padding: 10,
          }}
        >
          {items.length === 0 && <div style={{ color: "#666" }}>No notifications</div>}
          <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {items.map(n => {
              const f = formatItem(n);
              return (
                <li key={n.id} style={{ padding: "6px 0", borderBottom: "1px solid #f0f0f0" }}>
                  <div style={{ fontSize: 12, color: "#666" }}>
                    {n.is_read ? "" : "• "} {f.when}
                  </div>
                  <div style={{ whiteSpace: "pre-wrap" }}>{f.title}</div>
                  {f.extra && <div style={{ fontSize: 12, color: "#444", marginTop: 2 }}>{f.extra}</div>}
                </li>
              );
            })}
          </ul>
          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
            <button onClick={load}>Refresh</button>
            <button onClick={markAllRead}>Mark all read</button>
          </div>
        </div>
      )}
    </div>
  );
}
