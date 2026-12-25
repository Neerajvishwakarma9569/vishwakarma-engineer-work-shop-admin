import { useState } from "react";
import { FileSpreadsheet, Download, X, Calendar, Loader2 } from "lucide-react";
import api from "../services/api";
import {
  exportOfflineSalesExcel,
  exportOnlineSalesExcel,
  exportCombinedSalesExcel,
} from "../utils/salesExcelExport";
import "./Css/ExcelExportButton.css";

function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getMonthStartIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}-01`;
}

function getLast30DaysIso() {
  const now = new Date();
  now.setDate(now.getDate() - 30);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function ExcelExportButton({
  defaultMode = "combined",
  label = "Export Excel",
  ordersData = null,
  offlineData = null,
  archivedOrdersData = null,
  onSuccess,
  onError,
  className = "",
}) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState(defaultMode);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [includeArchived, setIncludeArchived] = useState(true);
  const [busy, setBusy] = useState(false);

  const openModal = () => {
    setMode(defaultMode);
    setOpen(true);
  };

  const applyPreset = (preset) => {
    const today = getTodayIso();
    if (preset === "all") {
      setFromDate("");
      setToDate("");
    } else if (preset === "today") {
      setFromDate(today);
      setToDate(today);
    } else if (preset === "month") {
      setFromDate(getMonthStartIso());
      setToDate(today);
    } else if (preset === "30days") {
      setFromDate(getLast30DaysIso());
      setToDate(today);
    }
  };

  const fetchOrdersIfNeeded = async () => {
    let activeOrders = ordersData;
    if (!Array.isArray(activeOrders)) {
      const { data } = await api.get("/admin/orders");
      activeOrders = Array.isArray(data) ? data : data.orders || [];
    }
    if (!includeArchived) return activeOrders;

    let archived = archivedOrdersData;
    if (!Array.isArray(archived)) {
      try {
        const { data } = await api.get("/orders/archived");
        archived = Array.isArray(data) ? data : [];
      } catch {
        archived = [];
      }
    }
    const existingIds = new Set(activeOrders.map((o) => String(o._id)));
    const merged = [...activeOrders];
    archived.forEach((o) => {
      if (!existingIds.has(String(o._id))) merged.push(o);
    });
    return merged;
  };

  const fetchOfflineIfNeeded = async () => {
    if (Array.isArray(offlineData)) return offlineData;
    const { data } = await api.get("/offline-earnings");
    return Array.isArray(data?.records) ? data.records : [];
  };

  const handleDownload = async (e) => {
    e.preventDefault();
    if (fromDate && toDate && fromDate > toDate) {
      onError?.("From Date cannot be after To Date.");
      return;
    }

    setBusy(true);
    try {
      let result;
      if (mode === "offline") {
        const records = await fetchOfflineIfNeeded();
        result = await exportOfflineSalesExcel(records, { fromDate, toDate });
        onSuccess?.(`Excel saved: ${result.filename} (${result.offlineCount} offline sales)`);
      } else if (mode === "online") {
        const orders = await fetchOrdersIfNeeded();
        result = await exportOnlineSalesExcel(orders, { fromDate, toDate });
        onSuccess?.(`Excel saved: ${result.filename} (${result.onlineCount} online orders)`);
      } else {
        const [orders, records] = await Promise.all([
          fetchOrdersIfNeeded(),
          fetchOfflineIfNeeded(),
        ]);
        result = await exportCombinedSalesExcel(orders, records, { fromDate, toDate });
        onSuccess?.(
          `Excel saved: ${result.filename} (${result.onlineCount} online + ${result.offlineCount} offline records)`
        );
      }
      setOpen(false);
    } catch (err) {
      console.error("Excel export error:", err);
      onError?.(err.response?.data?.message || err.message || "Could not export Excel file.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        className={`btn-excel-export ${className}`}
        onClick={openModal}
        title="Download Sales Data as Excel (.xlsx)"
      >
        <FileSpreadsheet size={16} />
        <span>{label}</span>
      </button>

      {open && (
        <div
          className="excel-export-backdrop"
          onClick={() => !busy && setOpen(false)}
        >
          <div
            className="excel-export-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="excel-export-header">
              <div className="excel-export-title">
                <span className="excel-icon-badge">
                  <FileSpreadsheet size={20} />
                </span>
                <div>
                  <h3>Export Sales to Excel (.xlsx)</h3>
                  <p>Save all data with dates, order/bill numbers &amp; full details</p>
                </div>
              </div>
              <button
                type="button"
                className="excel-close-btn"
                onClick={() => !busy && setOpen(false)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </header>

            <form onSubmit={handleDownload} className="excel-export-body">
              <div className="excel-field-group">
                <label className="excel-section-label">Select Data to Export</label>
                <div className="excel-mode-grid">
                  <button
                    type="button"
                    className={`excel-mode-btn ${mode === "combined" ? "active" : ""}`}
                    onClick={() => setMode("combined")}
                  >
                    <strong>All Sales (Combined)</strong>
                    <small>Online + Offline + Items + Payments + Materials</small>
                  </button>
                  <button
                    type="button"
                    className={`excel-mode-btn ${mode === "online" ? "active" : ""}`}
                    onClick={() => setMode("online")}
                  >
                    <strong>Online Sales Only</strong>
                    <small>Orders, Customer, GST, Razorpay &amp; Items</small>
                  </button>
                  <button
                    type="button"
                    className={`excel-mode-btn ${mode === "offline" ? "active" : ""}`}
                    onClick={() => setMode("offline")}
                  >
                    <strong>Offline Sales Only</strong>
                    <small>Projects, Dates, Dimensions, Materials &amp; Payments</small>
                  </button>
                </div>
              </div>

              <div className="excel-field-group">
                <label className="excel-section-label">
                  <Calendar size={13} /> Date Filter (Optional)
                </label>
                <div className="excel-presets">
                  <button type="button" onClick={() => applyPreset("all")}>All Data</button>
                  <button type="button" onClick={() => applyPreset("today")}>Today</button>
                  <button type="button" onClick={() => applyPreset("month")}>This Month</button>
                  <button type="button" onClick={() => applyPreset("30days")}>Last 30 Days</button>
                </div>
                <div className="excel-date-row">
                  <label>
                    From Date
                    <input
                      type="date"
                      value={fromDate}
                      onChange={(e) => setFromDate(e.target.value)}
                    />
                  </label>
                  <label>
                    To Date
                    <input
                      type="date"
                      value={toDate}
                      onChange={(e) => setToDate(e.target.value)}
                    />
                  </label>
                </div>
              </div>

              {mode !== "offline" && (
                <label className="excel-checkbox-row">
                  <input
                    type="checkbox"
                    checked={includeArchived}
                    onChange={(e) => setIncludeArchived(e.target.checked)}
                  />
                  <span>Include archived/cancelled online orders</span>
                </label>
              )}

              <div className="excel-included-note">
                Designed Excel layout: <strong>1 Customer = 1 Single Line</strong>, bold titled
                frozen headers, color-coded status badges, auto-filters, zebra striping &amp;
                <strong> SUM totals row</strong>. Combined report includes{" "}
                <strong>All Customers Sales</strong>, <strong>Online Sales</strong>,{" "}
                <strong>Offline Sales</strong>, items, payments, materials &amp; summary dashboard.
              </div>

              <footer className="excel-export-footer">
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setOpen(false)}
                  disabled={busy}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-excel-download"
                  disabled={busy}
                >
                  {busy ? (
                    <>
                      <Loader2 size={16} className="excel-spin" />
                      <span>Generating Excel...</span>
                    </>
                  ) : (
                    <>
                      <Download size={16} />
                      <span>Download Excel (.xlsx)</span>
                    </>
                  )}
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
