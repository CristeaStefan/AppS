import React from 'react';
import { api, isAuthed } from '../api';

export default function RatingControls({ postId, onRated }) {
  async function rate(v) {
    if (!isAuthed()) return alert('Please login to rate.');
    await api.post(`/posts/${postId}/rate`, { agreeability: v, factuality: v });
    onRated?.();
  }

  return (
    <div style={{marginTop:8}}>
      Rate:
      {[1,2,3,4,5].map(v => (
        <button key={v} onClick={()=>rate(v)} style={{marginLeft:6}}>{v}</button>
      ))}
    </div>
  );
}
