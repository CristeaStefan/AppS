// frontend/src/pages/Feed.jsx
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, isAuthed, currentUser } from "../api";

function PostCard({ p, onRefresh }) {
  const me = currentUser();
  const isMine = me && p.user_id === me.id;

  // comments
  const [open, setOpen] = useState(false);
  const [comments, setComments] = useState([]);
  const [cText, setCText] = useState("");

  async function loadComments() {
    const r = await api.get(`/posts/${p.id}/comments`);
    setComments(r.data.items || []);
  }

  async function addComment() {
    if (!cText.trim()) return;
    const local = { id: `tmp-${Date.now()}`, author: me?.email, text: cText };
    setComments([local, ...comments]);
    setCText("");
    try {
      await api.post(`/posts/${p.id}/comments`, { text: local.text });
      onRefresh?.();
      loadComments();
    } catch {
      setComments(comments);
    }
  }

  async function rate(v) {
    await api.post(`/posts/${p.id}/rate`, { agreeability: v, factuality: v });
    onRefresh?.();
  }

  async function likeToggle() {
    const iLiked = p.i_liked === true;
    const prev = { ...p };
    p.i_liked = !iLiked;
    p.likes_count = (p.likes_count || 0) + (iLiked ? -1 : +1);
    onRefresh?.(prev, p);

    try {
      if (iLiked) await api.post(`/posts/${p.id}/unlike`);
      else await api.post(`/posts/${p.id}/like`);
      onRefresh?.();
    } catch {
      Object.assign(p, prev);
      onRefresh?.();
    }
  }

  return (
    <li style={{ border: "1px solid #eee", borderRadius: 8, padding: 12, margin: "10px 0" }}>
      <div style={{ fontSize: 13, color: "#666" }}>
        #{p.id} • <Link to={`/profile?id=${p.user_id}`}>@{p.author}</Link>
        {!isMine && me && (
          <button
            onClick={async () => {
              await api.post(`/users/${p.user_id}/follow`);
              alert("Following");
            }}
            style={{ marginLeft: 8 }}
          >
            Follow
          </button>
        )}
      </div>

      <div style={{ marginTop: 6, whiteSpace: "pre-wrap" }}>{p.text}</div>

      <div style={{ marginTop: 8, fontSize: 12, color: "#555" }}>
        Factuality <b>{Number(p.factuality_avg ?? 0).toFixed(1)}</b> •{" "}
        Agreeability <b>{Number(p.agreeability_avg ?? 0).toFixed(1)}</b> •{" "}
        Ratings {p.ratings_count ?? 0} • Likes {p.likes_count ?? 0}
      </div>

      {isAuthed() && (
        <div style={{ marginTop: 8, display: "flex", gap: 8, alignItems: "center" }}>
          <span>Rate:</span>
          {[1, 2, 3, 4, 5].map((v) => (
            <button key={v} onClick={() => rate(v)}>{v}</button>
          ))}
          <button onClick={likeToggle}>
            {p.i_liked ? "💔 Unlike" : "❤️ Like"}
          </button>
        </div>
      )}

      <div style={{ marginTop: 10 }}>
        <button onClick={() => { const n = !open; setOpen(n); if (n) loadComments(); }}>
          {open ? "Hide" : "Show"} comments
        </button>
      </div>

      {open && (
        <div style={{ marginTop: 8 }}>
          {isAuthed() && (
            <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
              <input
                value={cText}
                onChange={(e) => setCText(e.target.value)}
                placeholder="Write a comment…"
                style={{ flex: 1, padding: 8, border: "1px solid #ccc", borderRadius: 6 }}
              />
              <button onClick={addComment}>Send</button>
            </div>
          )}
          <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
            {comments.map((c) => (
              <li key={c.id} style={{ borderTop: "1px solid #f0f0f0", padding: "6px 0" }}>
                <div style={{ fontSize: 12, color: "#666" }}>@{c.author || c.actor_email || "user"}</div>
                <div style={{ whiteSpace: "pre-wrap" }}>{c.text}</div>
              </li>
            ))}
            {comments.length === 0 && <div style={{ color: "#666" }}>No comments yet</div>}
          </ul>
        </div>
      )}
    </li>
  );
}

export default function Feed() {
  const [items, setItems] = useState([]);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [query, setQuery] = useState("");
  const [categories, setCategories] = useState([]);

  async function load() {
    try {
      let url = "/posts/feed";
      const params = new URLSearchParams();
      if (query) params.append("q", query);
      if (categories.length > 0) params.append("categories", categories.join(","));
      if ([...params].length > 0) url += `?${params.toString()}`;
      const r = await api.get(url);
      setItems(r.data.items || []);
    } catch (e) {
      setErr(e?.response?.data?.detail || "Failed to load feed");
    }
  }
  useEffect(() => { load(); }, [query, categories]);

  async function create() {
    setErr("");
    try {
      await api.post("/posts", { text, type: "text", media: [], visibility: "public", country: "RO" });
      setText("");
      load();
    } catch (e) {
      setErr(e?.response?.data?.detail || "Failed to post (are you logged in?)");
    }
  }

  function patchItem(prev, next) {
    if (!prev || !next) { load(); return; }
    setItems((arr) => arr.map((x) => (x.id === next.id ? { ...x, ...next } : x)));
  }

  function toggleCategory(c) {
    setCategories((arr) =>
      arr.includes(c) ? arr.filter((x) => x !== c) : [...arr, c]
    );
  }

  return (
    <div style={{ maxWidth: 680, margin: "32px auto" }}>
      <h2>Home Feed</h2>

      {/* Search + categories */}
      <div style={{ margin: "12px 0" }}>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search posts…"
          style={{ width: "100%", padding: 10, border: "1px solid #ccc", borderRadius: 6 }}
        />
        <div style={{ marginTop: 8, display: "flex", gap: 10 }}>
          {["Categ1", "Categ2", "Categ3", "Categ4"].map((c) => (
            <label key={c}>
              <input
                type="checkbox"
                checked={categories.includes(c)}
                onChange={() => toggleCategory(c)}
              />
              {c}
            </label>
          ))}
        </div>
      </div>

      {/* Create post */}
      <div style={{ display: "flex", gap: 8, margin: "12px 0" }}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={isAuthed() ? "Share something…" : "Login to post"}
          style={{ flex: 1, padding: 10, border: "1px solid #ccc", borderRadius: 6 }}
        />
        <button onClick={create} disabled={!isAuthed() || !text.trim()} style={{ padding: "10px 14px" }}>
          Post
        </button>
      </div>

      {err && <div style={{ color: "#b00020", marginBottom: 12 }}>{err}</div>}

      <ul style={{ listStyle: "none", padding: 0 }}>
        {items.map((p) => <PostCard key={p.id} p={p} onRefresh={patchItem} />)}
      </ul>
    </div>
  );
}
