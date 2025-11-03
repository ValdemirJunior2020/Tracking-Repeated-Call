// src/components/AdminOnly.js
import { useAuth } from "../authContext";

export default function AdminOnly({ children, fallback = null }) {
  const { claims, loading } = useAuth();
  if (loading) return null; // or a spinner
  return claims?.admin ? children : fallback;
}
