// src/utils/sheets.js
export async function fetchSheetRows({
  sheetId = process.env.REACT_APP_SHEET_ID,
  range = process.env.REACT_APP_SHEET_RANGE,
  apiKey = process.env.REACT_APP_GOOGLE_SHEETS_API_KEY,
}) {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/${encodeURIComponent(range)}?key=${apiKey}`;
  const res = await fetch(url);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Sheets API error: ${res.status} ${text}`);
  }
  const data = await res.json();
  const values = data.values || [];
  if (values.length === 0) return [];

  const header = values[0];
  const rows = values.slice(1).map((arr) => {
    const obj = {};
    header.forEach((h, i) => (obj[h] = arr[i] ?? ""));
    return obj;
  });
  return rows;
}

/**
 * Optional: normalize columns used by the Dashboard
 * (keeps Export to Excel happy even if header wording changes slightly)
 */
export function normalizeRow(r) {
  return {
    "Guest Name": r["Guest Name"] || r["Name"] || "",
    "Itinerary": r["Itinerary"] || "",
    "Phone": r["Phone"] || "",
    "Email": r["Email"] || "",
    "Total Calls": r["Total Calls (1-20)"] || r["Total Calls"] || r["# of Calls"] || "",
    "First Call Date": r["First Call Date (YYYY-MM-DD)"] || r["First Call Date"] || "",
    "Last Call Date": r["Last Call Date (YYYY-MM-DD)"] || r["Last Call Date"] || "",
    "Call Center": r["Call Center (Buwelo|WNS|Concentrix|TEP)"] || r["Call Center"] || "",
    "Primary Reason": r["Primary Reason (free text)"] || r["Primary Reason"] || "",
    "Assigned Agent": r["Assigned Agent"] || "",
    "Assignment Date": r["Assignment Date (YYYY-MM-DD)"] || r["Assignment Date"] || "",
    "Status": r["Status (Pending|In Progress|Completed|Unable to Reach)"] || r["Status"] || "",
    "Notes": r["Notes"] || "",
  };
}
