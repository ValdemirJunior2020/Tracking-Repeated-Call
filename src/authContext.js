// src/authContext.js
import { createContext, useContext, useEffect, useState } from "react";
import { auth } from "./firebase";
import { onIdTokenChanged, getIdTokenResult } from "firebase/auth";

const AuthCtx = createContext({ user: null, claims: {}, loading: true });

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [claims, setClaims] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fires on sign-in, sign-out, and token refreshes
    const unsub = onIdTokenChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        try {
          // Force-refresh once on change so new custom claims appear
          const res = await getIdTokenResult(u, true);
          setClaims(res.claims || {});
        } catch {
          setClaims({});
        }
      } else {
        setClaims({});
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  // Optional: manual refresh if you ever need it in UI
  async function refreshClaims() {
    if (!auth.currentUser) return;
    const res = await getIdTokenResult(auth.currentUser, true);
    setClaims(res.claims || {});
  }

  return (
    <AuthCtx.Provider value={{ user, claims, loading, refreshClaims }}>
      {children}
    </AuthCtx.Provider>
  );
}

export function useAuth() {
  return useContext(AuthCtx);
}
