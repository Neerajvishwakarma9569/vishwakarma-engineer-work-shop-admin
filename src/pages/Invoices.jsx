import React, { useCallback, useEffect, useState } from "react";
import {
  FileText,
  Search,
  Download,
  Printer,
  Calendar,
  Filter,
  RefreshCw,
  Eye,
  CheckCircle2,
  AlertCircle,
  IndianRupee,
  Layers,
  Clock,
  ShieldCheck,
  X,
  Trash2,
} from "lucide-react";
import api from "../services/api";
import "./Css/Invoices.css";

const money = (val) => Number(val || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const formatDate = (date) => (date ? new Date(date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—");

export default function Invoices() {
  const [invoices, setInvoices] = useState([]);
  const [summary, setSummary] = useState({ totalInvoices: 0, totalRevenue: 0, paidInvoices: 0, pendingInvoices: 0 });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [search, setSearch] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [sort, setSort] = useState("latest");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // Preview Invoice State
  const [previewInvoice, setPreviewInvoice] = useState(null);

  const loadInvoices = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/admin/invoices", {
        params: { search, paymentStatus, startDate, endDate, sort, page },
      });
      setInvoices(data.invoices || []);
      setSummary(data.summary || { totalInvoices: 0, totalRevenue: 0, paidInvoices: 0, pendingInvoices: 0 });
      setPagination(data.pagination || { total: 0, page: 1, pages: 1 });
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not load invoices.");
    } finally {
      setLoading(false);
    }
  }, [search, paymentStatus, startDate, endDate, sort, page]);

  useEffect(() => {
    loadInvoices();
  }, [loadInvoices]);

  const handleDownloadPdf = async (inv) => {
    try {
      const response = await api.get(`/invoices/${inv._id}/pdf`, { responseType: "blob" });
      const blob = new Blob([response.data], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `${inv.invoiceNumber}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch {
      window.alert("Could not download invoice PDF.");
    }
  };

  const handleGenerateMissing = async () => {
    setBusy("generate-missing");
    setNotice("");
    setError("");
    try {
      const { data } = await api.post("/admin/invoices/generate-missing");
      setNotice(data.message || `Generated ${data.count} missing invoices.`);
      await loadInvoices();
    } catch (err) {
      setError(err.response?.data?.message || "Could not generate missing invoices.");
    } finally {
      setBusy("");
    }
  };

  const handleDeleteInvoice = async (inv) => {
    if (!inv || !inv._id) return;
    const confirmDelete = window.confirm(
      `Are you sure you want to permanently delete Invoice "${inv.invoiceNumber}" from the database?\n\nOrder Ref: #${String(inv.order).slice(-8).toUpperCase()}\nCustomer: ${inv.customerDetails?.name || "Customer"}\nGrand Total: ₹${money(inv.priceSummary?.grandTotal)}\n\n⚠️ This will permanently remove the invoice from MongoDB.`
    );
    if (!confirmDelete) return;

    setBusy(`delete-${inv._id}`);
    setError("");
    setNotice("");

    try {
      const { data } = await api.delete(`/admin/invoices/${inv._id}`);
      setNotice(data.message || `Invoice ${inv.invoiceNumber} deleted from database successfully.`);
      if (previewInvoice && (previewInvoice._id === inv._id || previewInvoice.invoiceNumber === inv.invoiceNumber)) {
        setPreviewInvoice(null);
      }
      setInvoices((prev) => prev.filter((item) => item._id !== inv._id));
      await loadInvoices();
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete invoice from database.");
    } finally {
      setBusy("");
    }
  };

  return (
    <main className="admin-invoices-page container section">
      <div className="page-heading">
        <span className="eyebrow">BILLING & ACCOUNTS</span>
        <h1>Invoice Management</h1>
        <p>Automated GST and commercial invoices for Vishwakarma Engineer Workshop orders.</p>
      </div>

      {notice && (
        <div className="notice" role="status">
          <CheckCircle2 size={18} />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div className="error-message" role="alert">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Metrics Row */}
      <div className="invoices-summary-grid">
        <div className="inv-stat-card">
          <FileText size={24} className="icon-blue" />
          <div>
            <span>Total Invoices</span>
            <strong>{summary.totalInvoices}</strong>
          </div>
        </div>

        <div className="inv-stat-card">
          <IndianRupee size={24} className="icon-gold" />
          <div>
            <span>Total Invoiced Revenue</span>
            <strong>₹{money(summary.totalRevenue)}</strong>
          </div>
        </div>

        <div className="inv-stat-card">
          <CheckCircle2 size={24} className="icon-green" />
          <div>
            <span>Paid Invoices</span>
            <strong>{summary.paidInvoices}</strong>
          </div>
        </div>

        <div className="inv-stat-card">
          <Clock size={24} className="icon-amber" />
          <div>
            <span>Pending Invoices</span>
            <strong>{summary.pendingInvoices}</strong>
          </div>
        </div>
      </div>

      {/* Toolbar: Search, Filters, Generate Missing */}
      <div className="invoices-toolbar">
        <div className="toolbar-search-box">
          <Search size={16} />
          <input
            type="search"
            placeholder="Search by invoice #, order ID, customer name, phone, or email..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>

        <div className="toolbar-controls">
          <label>
            <Filter size={14} /> Status:
            <select
              value={paymentStatus}
              onChange={(e) => {
                setPaymentStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">All Payment Statuses</option>
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
            </select>
          </label>

          <label>
            <Calendar size={14} /> From:
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
            />
          </label>

          <label>
            To:
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
            />
          </label>

          <button
            type="button"
            className="btn btn-gold btn-sm"
            onClick={handleGenerateMissing}
            disabled={busy === "generate-missing"}
            title="Generate invoices for existing orders that do not have one yet"
          >
            <RefreshCw size={14} className={busy === "generate-missing" ? "spin" : ""} />
            {busy === "generate-missing" ? "Generating..." : "Generate Missing Invoices"}
          </button>
        </div>
      </div>

      {/* Invoices Table */}
      {loading ? (
        <p className="loading-state">Loading invoices...</p>
      ) : invoices.length === 0 ? (
        <div className="empty-state">
          <FileText size={36} />
          <p>No invoices match your current search or date range.</p>
        </div>
      ) : (
        <div className="invoices-table-card">
          <div className="table-responsive">
            <table className="admin-invoices-table">
              <thead>
                <tr>
                  <th>Invoice No & Date</th>
                  <th>Order Ref</th>
                  <th>Customer Details</th>
                  <th>Items</th>
                  <th>Taxable</th>
                  <th>GST (₹)</th>
                  <th>Grand Total</th>
                  <th>Payment Status</th>
                  <th className="center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv._id}>
                    <td>
                      <strong className="inv-num-cell">{inv.invoiceNumber}</strong>
                      <span className="inv-date-cell">{formatDate(inv.invoiceDate)}</span>
                    </td>
                    <td>
                      <span className="order-id-cell">#{String(inv.order).slice(-8).toUpperCase()}</span>
                    </td>
                    <td>
                      <strong>{inv.customerDetails?.name || "Customer"}</strong>
                      <small className="cust-meta-cell">
                        📞 {inv.customerDetails?.phone}
                        {inv.customerDetails?.state && ` · ${inv.customerDetails.state}`}
                      </small>
                    </td>
                    <td>{inv.items?.length || 0} items</td>
                    <td>₹{money(inv.priceSummary?.taxableAmount)}</td>
                    <td>₹{money(inv.priceSummary?.gstTotal)}</td>
                    <td>
                      <strong className="grand-total-cell">₹{money(inv.priceSummary?.grandTotal)}</strong>
                    </td>
                    <td>
                      <span className={`payment-pill ${inv.paymentDetails?.paymentStatus === "paid" ? "paid" : "pending"}`}>
                        {inv.paymentDetails?.paymentStatus === "paid" ? "PAID" : "PENDING"}
                      </span>
                    </td>
                    <td className="center actions-cell">
                      <button
                        type="button"
                        className="btn-icon-action"
                        onClick={() => setPreviewInvoice(inv)}
                        title="View & Print Invoice"
                      >
                        <Eye size={15} />
                      </button>
                      <button
                        type="button"
                        className="btn-icon-action"
                        onClick={() => handleDownloadPdf(inv)}
                        title="Download PDF"
                      >
                        <Download size={15} />
                      </button>
                      <button
                        type="button"
                        className="btn-icon-action btn-icon-danger"
                        onClick={() => handleDeleteInvoice(inv)}
                        disabled={busy === `delete-${inv._id}`}
                        title="Permanently Delete Invoice from Database"
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="invoices-pagination">
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            &larr; Previous
          </button>
          <span>
            Page {pagination.page} of {pagination.pages}
          </span>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={page >= pagination.pages}
            onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
          >
            Next &rarr;
          </button>
        </div>
      )}

      {/* Admin Invoice Preview Modal */}
      {previewInvoice && (
        <div className="admin-inv-modal-overlay" onClick={() => setPreviewInvoice(null)}>
          <div className="admin-inv-modal" onClick={(e) => e.stopPropagation()}>
            <header className="admin-inv-modal-header no-print">
              <h3>Invoice #{previewInvoice.invoiceNumber}</h3>
              <div className="modal-top-actions">
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => handleDownloadPdf(previewInvoice)}
                >
                  <Download size={14} /> Download PDF
                </button>
                <button
                  type="button"
                  className="btn btn-dark btn-sm"
                  onClick={() => window.print()}
                >
                  <Printer size={14} /> Print
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-danger-outline btn-sm"
                  onClick={() => handleDeleteInvoice(previewInvoice)}
                  disabled={busy === `delete-${previewInvoice._id}`}
                  title="Permanently Delete Invoice from Database"
                >
                  <Trash2 size={14} /> Delete
                </button>
                <button
                  type="button"
                  className="modal-close-btn"
                  onClick={() => setPreviewInvoice(null)}
                >
                  <X size={18} />
                </button>
              </div>
            </header>

            <div className="admin-inv-print-doc">
              <div className="doc-top-bar">
                <img src="/Images/vishlogo.png" alt="Vishwakarma Workshop" className="doc-logo" />
                <div className="doc-company-info">
                  <h2>{previewInvoice.companyDetails?.name || "VISHWAKARMA ENGINEER WORKSHOP"}</h2>
                  <p>{previewInvoice.companyDetails?.address}</p>
                  <p>
                    Phone: {previewInvoice.companyDetails?.phone} | Email: {previewInvoice.companyDetails?.email}
                    <br />
                    GSTIN: <b>{previewInvoice.companyDetails?.gstin}</b> | State: {previewInvoice.companyDetails?.state} (Code: {previewInvoice.companyDetails?.stateCode})
                  </p>
                </div>
                <div className="doc-badge-col">
                  <span className="badge-title">TAX INVOICE</span>
                  <strong>{previewInvoice.invoiceNumber}</strong>
                  <small>Date: {formatDate(previewInvoice.invoiceDate)}</small>
                </div>
              </div>

              <div className="doc-parties-strip">
                <div>
                  <span className="label">BILLED TO:</span>
                  <strong>{previewInvoice.customerDetails?.name}</strong>
                  <p>
                    {previewInvoice.customerDetails?.billingAddress}
                    <br />
                    Phone: {previewInvoice.customerDetails?.phone}
                    <br />
                    PIN: {previewInvoice.customerDetails?.pinCode} | State: {previewInvoice.customerDetails?.state}
                  </p>
                </div>
                <div>
                  <span className="label">ORDER & PAYMENT DETAILS:</span>
                  <p>
                    Order ID: <b>#{String(previewInvoice.order).slice(-8).toUpperCase()}</b>
                    <br />
                    Payment: <b>{previewInvoice.paymentDetails?.paymentMethod?.toUpperCase()}</b>
                    <br />
                    Status: <b style={{ color: previewInvoice.paymentDetails?.paymentStatus === 'paid' ? '#16a34a' : '#d97706' }}>
                      {previewInvoice.paymentDetails?.paymentStatus?.toUpperCase()}
                    </b>
                    <br />
                    Txn Ref: {previewInvoice.paymentDetails?.razorpayPaymentId || previewInvoice.paymentDetails?.transactionId || "COD / Direct"}
                  </p>
                </div>
              </div>

              <table className="doc-items-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Item Description</th>
                    <th>HSN</th>
                    <th>Qty</th>
                    <th>Unit Rate</th>
                    <th>Discount</th>
                    <th>Taxable</th>
                    <th>Total (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  {previewInvoice.items?.map((item, idx) => (
                    <tr key={idx}>
                      <td>{idx + 1}</td>
                      <td><b>{item.name}</b></td>
                      <td>{item.hsnCode || "7308"}</td>
                      <td>{item.quantity} {item.unit || "Nos"}</td>
                      <td>₹{money(item.unitPrice)}</td>
                      <td>{item.discountAmount > 0 ? `-₹${money(item.discountAmount)}` : "—"}</td>
                      <td>₹{money(item.taxableAmount)}</td>
                      <td><b>₹{money(item.totalAmount)}</b></td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="doc-totals-row">
                <div className="doc-bank-info">
                  <span className="label">BANK & UPI PAYMENT INFO:</span>
                  <p>
                    Bank: {previewInvoice.companyDetails?.bankDetails?.bankName} | A/C: {previewInvoice.companyDetails?.bankDetails?.accountNumber}
                    <br />
                    IFSC: {previewInvoice.companyDetails?.bankDetails?.ifscCode} | Branch: {previewInvoice.companyDetails?.bankDetails?.branch}
                    <br />
                    UPI: <b>{previewInvoice.companyDetails?.bankDetails?.upiId}</b>
                  </p>
                </div>
                <div className="doc-totals-summary">
                  <div className="t-row"><span>Subtotal:</span><span>₹{money(previewInvoice.priceSummary?.subtotal)}</span></div>
                  {previewInvoice.priceSummary?.discountTotal > 0 && (
                    <div className="t-row discount"><span>Discount:</span><span>-₹{money(previewInvoice.priceSummary?.discountTotal)}</span></div>
                  )}
                  <div className="t-row"><span>Taxable:</span><span>₹{money(previewInvoice.priceSummary?.taxableAmount)}</span></div>
                  {previewInvoice.priceSummary?.cgstTotal > 0 && (
                    <div className="t-row"><span>CGST (9%):</span><span>₹{money(previewInvoice.priceSummary?.cgstTotal)}</span></div>
                  )}
                  {previewInvoice.priceSummary?.sgstTotal > 0 && (
                    <div className="t-row"><span>SGST (9%):</span><span>₹{money(previewInvoice.priceSummary?.sgstTotal)}</span></div>
                  )}
                  {previewInvoice.priceSummary?.igstTotal > 0 && (
                    <div className="t-row"><span>IGST (18%):</span><span>₹{money(previewInvoice.priceSummary?.igstTotal)}</span></div>
                  )}
                  {previewInvoice.priceSummary?.shippingCharges > 0 && (
                    <div className="t-row"><span>Delivery:</span><span>₹{money(previewInvoice.priceSummary?.shippingCharges)}</span></div>
                  )}
                  <div className="t-row grand"><span>Grand Total:</span><strong>₹{money(previewInvoice.priceSummary?.grandTotal)}</strong></div>
                </div>
              </div>

              <div className="doc-words-banner">
                Amount in Words: <b>{previewInvoice.priceSummary?.amountInWords}</b>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
