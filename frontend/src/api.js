// frontend/src/api.js
import axios from "axios";

export const API_URL = "http://localhost:5001";

export const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export function isAuthed() {
  return !!localStorage.getItem("token");
}
export function currentUser() {
  const token = localStorage.getItem("token");
  if (!token) return null;
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return { id: Number(payload.sub), email: payload.email };
  } catch {
    return null;
  }
}
export function saveToken(t) {
  localStorage.setItem("token", t);
}
export function clearToken() {
  localStorage.removeItem("token");
}
