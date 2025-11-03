// src/pages/Dashboard.js
import React, { useEffect, useMemo, useState } from "react";
import ExportButton from "../components/ExportButton";
import { useAuth } from "../authContext";
import { fetchSheetRows, normalizeRow } from "../utils/sheets";

export default function Dashboard() {
  const { claims } = useAuth();
  const [center, setCenter] = useState("All");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        setErr("");
        const raw = await fetchSheetRows({});
        const data = raw.map(normalizeRow);

        // Optional: compute priority/aging client-side
        const withExtras = data.map((r) => {
          const total = Number(r["Total Calls"] || 0);
          const priority = total >= 10 ? "High" : total >= 5 ? "Medium" : "Low";
          return { ...r, Priority: priority };
        });

        if (mounted) setRows(withExtras);
      } catch (e) {
        if (mounted) setErr(e.message);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  const data = useMemo(() => {
    if (center === "All") return rows;
    return rows.filter(r => r["Call Center"] === center);
  }, [center, rows]);

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h3 className="mb-0">Dashboard</h3>
        <div className="d-flex gap-2">
          <select className="form-select" style={{width: 220}} value={center} onChange={e => setCenter(e.target.value)}>
            <option>All</option>
            <option>Buwelo</option>
            <option>WNS</option>
            <option>Concentrix</option>
            <option>TEP</option>
          </select>
          <ExportButton rows={data} />
        </div>
      </div>

      {loading && <div className="alert alert-secondary">Loading Google Sheet…</div>}
      {err && <div className="alert alert-danger">{err}</div>}

      {!claims.admin && !loading && (
        <div className="alert alert-info">
          Logged in as general user. You can view and work your assignments only.
        </div>
      )}

      {!loading && !err && (
        <div className="table-responsive">
          <table className="table table-striped table-hover">
            <thead>
              <tr>
                <th>Guest Name</th>
                <th>Itinerary</th>
                <th>Phone</th>
                <th>Email</th>
                <th>Total Calls</th>
                <th>Last Call Date</th>
                <th>Call Center</th>
                <th>Status</th>
                <th>Priority</th>
              </tr>
            </thead>
            <tbody>
              {data.map((r, i) => (
                <tr key={i} className={r.Priority === "High" ? "table-danger" : r.Priority === "Medium" ? "table-warning" : ""}>
                  <td>{r["Guest Name"]}</td>
                  <td>{r["Itinerary"]}</td>
                  <td><a href={`tel:${r["Phone"]}`}>{r["Phone"]}</a></td>
                  <td><a href={`mailto:${r["Email"]}`}>{r["Email"]}</a></td>
                  <td>{r["Total Calls"]}</td>
                  <td>{r["Last Call Date"]}</td>
                  <td>{r["Call Center"]}</td>
                  <td>{r["Status"]}</td>
                  <td>{r["Priority"]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {claims.admin && !loading && !err && (
        <div className="alert alert-warning mt-3">
          Manager view: you can assign, edit, and delete records in the Assignments & Agents pages.
        </div>
      )}
    </div>
  );
}
