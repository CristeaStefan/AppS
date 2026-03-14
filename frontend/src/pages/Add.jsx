// frontend/src/pages/Add.jsx
import React, { useState } from "react";
import { api, isAuthed } from "../api";

export default function Add() {
  const [text, setText] = useState("");
  const [type, setType] = useState("text");
  const [country, setCountry] = useState("RO");
  const [visibility, setVisibility] = useState("public");
  const [msg, setMsg] = useState("");

  async function submit() {
    setMsg("");
    try {
      await api.post("/posts", {
        text,
        type,
        media: [],
        country,
        visibility
      });
      setText("");
      setMsg("Posted!");
    } catch (e) {
      setMsg(e?.response?.data?.detail || "Failed to post.");
    }
  }

  if (!isAuthed()) return <div style={{ padding: 16 }}>Please login first.</div>;

  return (
    <div style={{ maxWidth: 680, margin: "24px auto" }}>
      <h2>Create Post</h2>

      <div style={{ display: "grid", gap: 10 }}>
        <label>
          Type:&nbsp;
          <select value={type} onChange={e => setType(e.target.value)}>
            <option value="text">text</option>
            <option value="image">image</option>
            <option value="video">video</option>
            <option value="link">link</option>
          </select>
        </label>

        <label>
          Country:&nbsp;
          <input value={country} onChange={e => setCountry(e.target.value)} style={{ padding: 6 }} />
        </label>

        <label>
          Visibility:&nbsp;
          <select value={visibility} onChange={e => setVisibility(e.target.value)}>
            <option value="public">public</option>
            <option value="followers">followers</option>
            <option value="private">private</option>
          </select>
        </label>

        <textarea
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder="Write your post…"
          rows={6}
          style={{ padding: 8, border: "1px solid #ccc", borderRadius: 6 }}
        />

        <button onClick={submit} disabled={!text.trim()}>Publish</button>
        {msg && <div>{msg}</div>}
      </div>
    </div>
  );
}
