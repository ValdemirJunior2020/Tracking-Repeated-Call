// src/pages/Agents.js
import React, { useEffect, useState, useCallback } from "react";
import { db } from "../firebase";
import {
  collection, getDocs, addDoc, updateDoc, deleteDoc, doc, serverTimestamp
} from "firebase/firestore";
import { useAuth } from "../authContext";

const CENTERS = ["Buwelo", "WNS", "Concentrix", "TEP"];

export default function Agents() {
  const { claims } = useAuth();
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [agents, setAgents] = useState([]);

  // form state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [center, setCenter] = useState(CENTERS[0]);

  // No `db` in deps (module singleton); create refs inside callback
  const load = useCallback(async () => {
    try {
      setLoading(true);
      setErr("");
      const colRef = collection(db, "HP NAMES");
      const snap = await getDocs(colRef);
      const list = [];
      snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
      list.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
      setAgents(list);
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }, []); // ← cleaned deps

  useEffect(() => {
    load();
  }, [load]);

  async function addAgent(e) {
    e.preventDefault();
    if (!claims.admin) return;
    if (!name.trim() || !email.trim()) return;
    try {
      const colRef = collection(db, "HP NAMES");
      await addDoc(colRef, {
        name: name.trim(),
        email: email.trim(),
        center,
        active: true,
        createdAt: serverTimestamp(),
      });
      setName("");
      setEmail("");
      setCenter(CENTERS[0]);
      await load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function toggleActive(a) {
    if (!claims.admin) return;
    try {
      await updateDoc(doc(db, "HP NAMES", a.id), { active: !a.active });
      await load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function removeAgent(a) {
    if (!claims.admin) return;
    if (!window.confirm(`Delete ${a.name}?`)) return;
    try {
      await deleteDoc(doc(db, "HP NAMES", a.id));
      await load();
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <div>
      <h3>Agents (Admin · HP NAMES)</h3>

      {err && <div className="alert alert-danger">{err}</div>}
      {loading && <div className="alert alert-secondary">Loading agents…</div>}

      {claims.admin && (
        <form className="card card-body mb-3" onSubmit={addAgent}>
          <h5 className="mb-3">Add Agent</h5>
          <div className="row g-2">
            <div className="col-md-3">
              <input
                className="form-control"
                placeholder="Agent name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="col-md-3">
              <input
                className="form-control"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="col-md-3">
              <select
                className="form-select"
                value={center}
                onChange={(e) => setCenter(e.target.value)}
              >
                {CENTERS.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="col-md-3 d-grid">
              <button className="btn btn-primary" type="submit">
                Add
              </button>
            </div>
          </div>
          <small className="text-muted mt-2">
            Saved to collection <code>HP NAMES</code>.
          </small>
        </form>
      )}

      {!loading && (
        <div className="table-responsive">
          <table className="table table-striped table-hover align-middle">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Call Center</th>
                <th>Active</th>
                {claims.admin && <th style={{ width: 160 }}>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {agents.map((a) => (
                <tr key={a.id}>
                  <td>{a.name}</td>
                  <td>{a.email}</td>
                  <td>{a.center}</td>
                  <td>
                    <span className={`badge ${a.active ? "bg-success" : "bg-secondary"}`}>
                      {a.active ? "Yes" : "No"}
                    </span>
                  </td>
                  {claims.admin && (
                    <td className="d-flex gap-2">
                      <button
                        className="btn btn-sm btn-outline-warning"
                        onClick={() => toggleActive(a)}
                      >
                        {a.active ? "Deactivate" : "Activate"}
                      </button>
                      <button
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => removeAgent(a)}
                      >
                        Delete
                      </button>
                    </td>
                  )}
                </tr>
              ))}
              {agents.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-muted">
                    No agents yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
