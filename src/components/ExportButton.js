import React from "react";
import * as XLSX from "xlsx";

export default function ExportButton({ fileName = "export.xlsx", rows = [], sheetName = "Sheet1" }) {
  function exportXlsx() {
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    XLSX.writeFile(wb, fileName); // modern .xlsx
  }
  return (
    <button className="btn btn-outline-success" onClick={exportXlsx}>
      Download Excel (.xlsx)
    </button>
  );
}
