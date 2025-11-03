// src/pages/Assignments.js
import React, { useEffect, useMemo, useState, useCallback } from "react";
import { db } from "../firebase";
import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp,
  query,
  where,
} from "firebase/firestore";
import { useAuth } from "../authContext";
import ExportButton from "../components/ExportButton";

const CENTERS = ["Buwelo", "WNS", "Concentrix", "TEP"];
const STATUSES = ["Pending", "In Progress", "Completed", "Unable to Reach"];
const REASONS = [
  "Refund",
  "Cancel",
  "Change Dates",
  "Use Voucher / Voucher Question",
  "Requesting Voucher to rebook",
  "Declined Voucher / Requested Refund",
  "Confirm Itinerary",
  "Early Check-in",
  "Add/Change Name",
  "Add a Guest",
  "Change Hotel / Room Type",
  "Virtual card payment failure at check-in",
  "Reservation not found",
  "Supervisor request",
  "Other (free text)",
];

function calcPriority(n) {
  const x = Number(n || 0);
  if (x >= 10) return "High";
  if (x >= 5) return "Medium";
  return "Low";
}

export default function Assignments() {
  const { user, claims } = useAuth();

  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  const [agents, setAgents] = useState([]);
  const [rows, setRows] = useState([]);

  // admin create form
  const [guestName, setGuestName] = useState("");
  const [itinerary, setItinerary] = useState("");
  const [phone, setPhone] = useState("");
  const [totalCalls, setTotalCalls] = useState(1);
  const [callCenter, setCallCenter] = useState(CENTERS[0]);
  const [assignedEmail, setAssignedEmail] = useState("");

  const [reason, setReason] = useState(REASONS[0]);
  const [reasonOther, setReasonOther] = useState("");

  // filters
  const [centerFilter, setCenterFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [agentFilter, setAgentFilter] = useState("All");
  const [q, setQ] = useState("");

  // Load agents (no `db` in deps)
  const loadAgents = useCallback(async () => {
    const colRef = collection(db, "HP NAMES");
    const snap = await getDocs(colRef);
    const list = [];
    snap.forEach((d) => {
      const a = d.data();
      const isActive = typeof a.active === "boolean" ? a.active : true;
      if (isActive) list.push({ id: d.id, ...a });
    });
    list.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    setAgents(list);
    if (!assignedEmail && list[0]) setAssignedEmail(list[0].email);
  }, [assignedEmail]); // ← cleaned deps

  // Load assignments (depend only on primitives that actually change)
  const loadAssignments = useCallback(async () => {
    setLoading(true);
    setErr("");
    try {
      let snap;
      const colRef = collection(db, "assignments");
      if (claims.admin) {
        snap = await getDocs(colRef);
      } else {
        const onlyMine = query(
          colRef,
          where("assignedUserEmail", "==", user?.email || "")
        );
        snap = await getDocs(onlyMine);
      }
      const list = [];
      snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
      list.sort(
        (a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)
      );
      setRows(list);
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }, [claims.admin, user?.email]); // ← cleaned deps

  useEffect(() => {
    (async () => {
      try {
        await loadAgents();
        await loadAssignments();
      } catch (e) {
        setErr(String(e));
        setLoading(false);
      }
    })();
  }, [loadAgents, loadAssignments]);

  async function createAssignment(e) {
    e.preventDefault();
    if (!claims.admin) return;

    const callsNum = Math.max(1, Math.min(20, Number(totalCalls) || 1));
    const finalReason =
      reason === "Other (free text)" ? (reasonOther || "Other").trim() : reason;

    try {
      const colRef = collection(db, "assignments");
      await addDoc(colRef, {
        guestName: guestName.trim(),
        itinerary: itinerary.trim(),
        phone: phone.trim(),
        totalCalls: callsNum,
        priority: calcPriority(callsNum),
        callCenter,
        primaryReason: finalReason,
        status: "Pending",
        notes: "",
        assignedUserEmail: assignedEmail,
        createdAt: serverTimestamp(),
        createdBy: user?.email || "",
      });
      setGuestName("");
      setItinerary("");
      setPhone("");
      setTotalCalls(1);
      setReason(REASONS[0]);
      setReasonOther("");
      await loadAssignments();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function updateMine(id, newStatus, newNotes) {
    try {
      await updateDoc(doc(db, "assignments", id), {
        status: newStatus,
        notes: newNotes,
      });
      await loadAssignments();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function removeAssignment(id) {
    if (!claims.admin) return;
    if (!window.confirm("Delete this assignment?")) return;
    try {
      await deleteDoc(doc(db, "assignments", id));
      await loadAssignments();
    } catch (e) {
      setErr(e.message);
    }
  }

  const filtered = useMemo(() => {
    const qLower = q.trim().toLowerCase();
    return rows.filter((r) => {
      const byCenter = centerFilter === "All" || r.callCenter === centerFilter;
      const byStatus = statusFilter === "All" || r.status === statusFilter;
      const byAgent =
        agentFilter === "All" || r.assignedUserEmail === agentFilter;
      const textPool = `${r.guestName || ""} ${r.itinerary || ""} ${
        r.phone || ""
      } ${r.assignedUserEmail || ""} ${r.primaryReason || ""}`.toLowerCase();
      const byQuery = !qLower || textPool.includes(qLower);
      return byCenter && byStatus && byAgent && byQuery;
    });
  }, [rows, centerFilter, statusFilter, agentFilter, q]);

  const exportRows = useMemo(() => {
    return filtered.map((r) => ({
      "Guest Name": r.guestName || "",
      Itinerary: r.itinerary || "",
      Phone: r.phone || "",
      "# Calls": r.totalCalls ?? "",
      Priority: r.priority || calcPriority(r.totalCalls),
      "Call Center": r.callCenter || "",
      Reason: r.primaryReason || "",
      "Assigned To (Email)": r.assignedUserEmail || "",
      Status: r.status || "",
      Notes: r.notes || "",
      "Created By": r.createdBy || "",
      "Created At (sec)": r.createdAt?.seconds || "",
    }));
  }, [filtered]);

  const priorityClass = (p) =>
    p === "High"
      ? "bg-danger"
      : p === "Medium"
      ? "bg-warning text-dark"
      : "bg-success";

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h3 className="mb-0">Assignments</h3>
        <ExportButton
          rows={exportRows}
          fileName="assignments.xlsx"
          sheetName="Assignments"
        />
      </div>

      {err && <div className="alert alert-danger">{err}</div>}
      {loading && <div className="alert alert-secondary">Loading…</div>}

      {claims.admin && (
        <form className="card card-body mb-3" onSubmit={createAssignment}>
          <h5 className="mb-3">Create Assignment</h5>
          <div className="row g-2">
            <div className="col-md-3">
              <input
                className="form-control"
                placeholder="Guest Name"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
              />
            </div>
            <div className="col-md-2">
              <input
                className="form-control"
                placeholder="Itinerary"
                value={itinerary}
                onChange={(e) => setItinerary(e.target.value)}
              />
            </div>
            <div className="col-md-2">
              <input
                className="form-control"
                placeholder="Phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <div className="col-md-2">
              <input
                className="form-control"
                type="number"
                min="1"
                max="20"
                placeholder="# Calls"
                value={totalCalls}
                onChange={(e) => setTotalCalls(e.target.value)}
              />
              <small className="text-muted">
                Priority: <b>{calcPriority(totalCalls)}</b>
              </small>
            </div>
            <div className="col-md-3">
              <select
                className="form-select"
                value={callCenter}
                onChange={(e) => setCallCenter(e.target.value)}
              >
                {CENTERS.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="col-md-5 mt-2">
              <select
                className="form-select"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              >
                {REASONS.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </div>
            <div className="col-md-4 mt-2">
              <input
                className="form-control"
                placeholder="If 'Other', type the reason…"
                value={reasonOther}
                onChange={(e) => setReasonOther(e.target.value)}
                disabled={reason !== "Other (free text)"}
              />
            </div>

            <div className="col-md-3 mt-2">
              <select
                className="form-select"
                value={assignedEmail}
                onChange={(e) => setAssignedEmail(e.target.value)}
              >
                {agents.map((a) => (
                  <option key={a.id} value={a.email}>
                    {a.name} — {a.center}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-md-3 d-grid mt-2">
              <button className="btn btn-primary" type="submit">
                Assign
              </button>
            </div>
          </div>
          <small className="text-muted mt-2">
            Assigns by <b>agent email</b> and sets <b>reason</b> + <b>priority</b>.
          </small>
        </form>
      )}

      <div className="card card-body mb-3">
        <div className="row g-2">
          <div className="col-md-3">
            <select
              className="form-select"
              value={centerFilter}
              onChange={(e) => setCenterFilter(e.target.value)}
            >
              <option>All</option>
              {CENTERS.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="col-md-3">
            <select
              className="form-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option>All</option>
              {STATUSES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="col-md-3">
            <select
              className="form-select"
              value={agentFilter}
              onChange={(e) => setAgentFilter(e.target.value)}
            >
              <option value="All">All Agents</option>
              {agents.map((a) => (
                <option key={a.id} value={a.email}>
                  {a.name} — {a.center}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-3">
            <input
              className="form-control"
              placeholder="Search (guest, itinerary, phone, agent, reason)…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
        </div>
      </div>

      {!loading && (
        <div className="table-responsive">
          <table className="table table-striped table-hover align-middle">
            <thead>
              <tr>
                <th>Guest</th>
                <th>Itinerary</th>
                <th>Phone</th>
                <th># Calls</th>
                <th>Priority</th>
                <th>Center</th>
                <th>Reason</th>
                <th>Assigned To</th>
                <th>Status</th>
                <th>Notes</th>
                {claims.admin && <th style={{ width: 110 }}>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <AssignmentRow
                  key={r.id}
                  r={r}
                  isMine={claims.admin || r.assignedUserEmail === user?.email}
                  onUpdate={(s, n) => updateMine(r.id, s, n)}
                  onDelete={() => removeAssignment(r.id)}
                  isAdmin={claims.admin}
                  priorityClass={priorityClass}
                />
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={11} className="text-muted">
                    No matches.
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

function AssignmentRow({ r, isMine, onUpdate, onDelete, isAdmin, priorityClass }) {
  const [status, setStatus] = useState(r.status || "Pending");
  const [notes, setNotes] = useState(r.notes || "");
  const priority = r.priority || calcPriority(r.totalCalls);

  useEffect(() => {
    setStatus(r.status || "Pending");
    setNotes(r.notes || "");
  }, [r.id, r.status, r.notes]);

  const canEdit = isMine;

  return (
    <tr>
      <td>{r.guestName}</td>
      <td>{r.itinerary}</td>
      <td>
        <a href={`tel:${r.phone}`}>{r.phone}</a>
      </td>
      <td>{r.totalCalls}</td>
      <td>
        <span className={`badge ${priorityClass(priority)}`}>{priority}</span>
      </td>
      <td>{r.callCenter}</td>
      <td>{r.primaryReason}</td>
      <td>{r.assignedUserEmail}</td>
      <td style={{ minWidth: 160 }}>
        <select
          className="form-select form-select-sm"
          value={status}
          disabled={!canEdit}
          onChange={(e) => setStatus(e.target.value)}
        >
          {STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </td>
      <td style={{ minWidth: 220 }}>
        <input
          className="form-control form-control-sm"
          value={notes}
          disabled={!canEdit}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Call back time / outcome…"
        />
        {canEdit && (
          <button
            className="btn btn-sm btn-outline-success mt-1"
            onClick={() => onUpdate(status, notes)}
          >
            Save
          </button>
        )}
      </td>
      {isAdmin && (
        <td>
          <button className="btn btn-sm btn-outline-danger" onClick={onDelete}>
            Delete
          </button>
        </td>
      )}
    </tr>
  );
}
