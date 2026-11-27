import React, { useState, useEffect } from "react";
import {
  RotateCcw,
  XCircle,
  CheckCircle2,
  Clock,
  Search,
  Filter,
  DollarSign,
  AlertTriangle,
  Eye,
  Check,
  X,
  CreditCard,
  MessageSquare,
  FileText,
  ShieldCheck,
  RefreshCw,
  ExternalLink,
} from "lucide-react";
import api from "../services/api";
import { useLanguage } from "../context/LanguageContext";
import "./Css/ReturnRefundManagement.css";

const formatPrice = (v) => Number(v || 0).toLocaleString("en-IN");
const formatDate = (v) => {
  if (!v) return "N/A";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? "N/A" : d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
};
const formatDateTime = (v) => {
  if (!v) return "N/A";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? "N/A" : d.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  });
};

export default function ReturnRefundManagement() {
  const { t } = useLanguage();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const [returns, setReturns] = useState([]);
  const [cancellations, setCancellations] = useState([]);
  const [refunds, setRefunds] = useState([]);

  // Filter & Search
  const [activeType, setActiveType] = useState("all"); // 'all' | 'returns' | 'cancellations' | 'refunds'
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Modals
  const [detailModalItem, setDetailModalItem] = useState(null);
  const [rejectModalItem, setRejectModalItem] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [rejecting, setRejecting] = useState(false);

  // Refund Modal
  const [refundModalItem, setRefundModalItem] = useState(null);
  const [refundAmount, setRefundAmount] = useState(0);
  const [refundNotes, setRefundNotes] = useState("");
  const [processingRefund, setProcessingRefund] = useState(false);

  // Internal Note Modal
  const [noteModalItem, setNoteModalItem] = useState(null);
  const [internalNoteText, setInternalNoteText] = useState("");
  const [savingNote, setSavingNote] = useState(false);

  // Lightbox for proof image
  const [lightboxImage, setLightboxImage] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");
      const [retRes, canRes, refRes] = await Promise.allSettled([
        api.get("/returns"),
        api.get("/cancellations"),
        api.get("/refunds"),
      ]);

      if (retRes.status === "fulfilled") {
        setReturns(Array.isArray(retRes.value.data) ? retRes.value.data : []);
      }
      if (canRes.status === "fulfilled") {
        setCancellations(Array.isArray(canRes.value.data) ? canRes.value.data : []);
      }
      if (refRes.status === "fulfilled") {
        setRefunds(Array.isArray(refRes.value.data) ? refRes.value.data : []);
      }
    } catch {
      setError("Failed to fetch return and refund data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Compute Metrics
  const totalReturnRequests = returns.length;
  const pendingRequests =
    returns.filter((r) => ["Return Requested", "Under Review", "Pending"].includes(r.status)).length +
    cancellations.filter((c) => ["Cancellation Requested", "Under Review", "Pending"].includes(c.status)).length;
  const approvedRequests =
    returns.filter((r) => ["Approved", "Refund Approved"].includes(r.status)).length +
    cancellations.filter((c) => ["Approved", "Refund Approved", "Cancelled"].includes(c.status)).length;
  const rejectedRequests =
    returns.filter((r) => r.status === "Rejected").length +
    cancellations.filter((c) => c.status === "Rejected").length;
  const refundPendingCount = refunds.filter((rf) =>
    ["Refund Requested", "Refund Approved", "Refund Processing"].includes(rf.status)
  ).length;
  const refundCompletedCount = refunds.filter((rf) => rf.status === "Refund Completed").length;
  const totalRefundAmount = refunds
    .filter((rf) => rf.status === "Refund Completed")
    .reduce((sum, rf) => sum + (Number(rf.amount) || 0), 0);

  // Build unified items list
  const combinedItems = [
    ...returns.map((r) => ({ ...r, kind: "return" })),
    ...cancellations.map((c) => ({ ...c, kind: "cancellation" })),
  ];

  // Filtering
  const filteredItems = combinedItems.filter((item) => {
    if (activeType === "returns" && item.kind !== "return") return false;
    if (activeType === "cancellations" && item.kind !== "cancellation") return false;

    if (statusFilter !== "all") {
      const s = (item.status || "").toLowerCase();
      if (!s.includes(statusFilter.toLowerCase())) return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const reqId = (item.requestId || "").toLowerCase();
      const custName = (item.customerName || item.user?.name || "").toLowerCase();
      const custPhone = (item.customerPhone || item.user?.phone || "").toLowerCase();
      const custEmail = (item.customerEmail || item.user?.email || "").toLowerCase();
      const orderId = (item.order?._id || item.order || "").toString().toLowerCase();

      return (
        reqId.includes(q) ||
        custName.includes(q) ||
        custPhone.includes(q) ||
        custEmail.includes(q) ||
        orderId.includes(q)
      );
    }

    return true;
  });

  // Action: Approve
  const handleApprove = async (item) => {
    if (!window.confirm(`Approve ${item.kind === "return" ? "Return" : "Cancellation"} Request #${item.requestId}?`)) {
      return;
    }

    try {
      setError("");
      setSuccessMsg("");
      const endpoint = item.kind === "return" ? `/returns/${item._id}/review` : `/cancellations/${item._id}/review`;
      const { data } = await api.patch(endpoint, { action: "approve" });
      setSuccessMsg(data.message || "Request approved successfully.");
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to approve request.");
    }
  };

  // Open Reject Modal
  const openRejectModal = (item) => {
    setRejectModalItem(item);
    setRejectionReason("");
    setError("");
  };

  // Action: Submit Rejection
  const handleConfirmReject = async (e) => {
    e.preventDefault();
    if (!rejectionReason.trim()) {
      setError("Rejection reason is mandatory.");
      return;
    }

    setRejecting(true);
    setError("");
    try {
      const endpoint =
        rejectModalItem.kind === "return"
          ? `/returns/${rejectModalItem._id}/review`
          : `/cancellations/${rejectModalItem._id}/review`;

      const { data } = await api.patch(endpoint, {
        action: "reject",
        rejectionReason: rejectionReason.trim(),
      });

      setSuccessMsg(data.message || "Request rejected.");
      setRejectModalItem(null);
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to reject request.");
    } finally {
      setRejecting(false);
    }
  };

  // Open Refund Modal
  const openRefundModal = (item) => {
    setRefundModalItem(item);
    const initialAmt = item.refund?.amount || item.requestedAmount || item.item?.price || item.order?.totalAmount || 0;
    setRefundAmount(initialAmt);
    setRefundNotes("");
    setError("");
  };

  // Action: Confirm Razorpay Refund
  const handleProcessRefund = async (e) => {
    e.preventDefault();
    if (!refundAmount || refundAmount <= 0) {
      setError("Please enter a valid refund amount.");
      return;
    }

    setProcessingRefund(true);
    setError("");
    try {
      const payload = {
        amount: Number(refundAmount),
        notes: refundNotes.trim(),
      };

      if (refundModalItem.refund?._id) {
        payload.refundId = refundModalItem.refund._id;
      } else if (refundModalItem.kind === "return") {
        payload.returnRequestId = refundModalItem._id;
      } else {
        payload.cancellationRequestId = refundModalItem._id;
      }

      const { data } = await api.post("/refunds/process", payload);
      setSuccessMsg(
        `Refund successfully processed via Razorpay! Refund ID: ${data.refund?.razorpayRefundId || "Generated"}`
      );
      setRefundModalItem(null);
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to process refund via Razorpay.");
    } finally {
      setProcessingRefund(false);
    }
  };

  // Open Note Modal
  const openNoteModal = (item) => {
    setNoteModalItem(item);
    setInternalNoteText("");
    setError("");
  };

  // Action: Save Internal Note
  const handleSaveInternalNote = async (e) => {
    e.preventDefault();
    if (!internalNoteText.trim()) return;

    setSavingNote(true);
    try {
      const { data } = await api.patch(`/returns/${noteModalItem._id}/internal-note`, {
        note: internalNoteText.trim(),
      });
      setSuccessMsg(data.message || "Internal note added.");
      setNoteModalItem(null);
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || "Could not save internal note.");
    } finally {
      setSavingNote(false);
    }
  };

  const getStatusClass = (status = "") => {
    const s = status.toLowerCase();
    if (s.includes("pending") || s.includes("requested")) return "pending";
    if (s.includes("approved")) return "approved";
    if (s.includes("rejected")) return "rejected";
    if (s.includes("processing")) return "refund-processing";
    if (s.includes("completed")) return "refund-completed";
    return "cancelled";
  };

  return (
    <div className="rr-page-container">
      {/* Page Header */}
      <div className="rr-page-header">
        <div className="rr-title-group">
          <h1>
            <RotateCcw size={24} color="var(--gold, #e5a900)" />
            {t("Return, Refund & Cancellation Management", "रिटर्न, रिफंड एवं रद्दीकरण प्रबंधन")}
          </h1>
          <p className="rr-subtitle">
            Review customer claims, inspect damaged proof photos, audit timelines, and disburse official Razorpay refunds.
          </p>
        </div>

        <button type="button" className="rr-refresh-btn" onClick={fetchData} title="Reload Data">
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {/* Global Alerts */}
      {error && (
        <div className="policy-callout-box" style={{ borderColor: "#ef4444", background: "#fef2f2", color: "#991b1b", marginBottom: "16px" }}>
          <strong>Error:</strong> {error}
        </div>
      )}
      {successMsg && (
        <div className="policy-callout-box" style={{ borderColor: "#22c55e", background: "#f0fdf4", color: "#166534", marginBottom: "16px" }}>
          <strong>Success:</strong> {successMsg}
        </div>
      )}

      {/* Metric Cards */}
      <div className="rr-metrics-grid">
        <div className="rr-metric-card">
          <div className="rr-metric-icon-wrap total">
            <RotateCcw size={22} />
          </div>
          <div className="rr-metric-info">
            <span>Total Returns</span>
            <strong>{totalReturnRequests}</strong>
          </div>
        </div>

        <div className="rr-metric-card">
          <div className="rr-metric-icon-wrap pending">
            <Clock size={22} />
          </div>
          <div className="rr-metric-info">
            <span>Pending Review</span>
            <strong>{pendingRequests}</strong>
          </div>
        </div>

        <div className="rr-metric-card">
          <div className="rr-metric-icon-wrap approved">
            <CheckCircle2 size={22} />
          </div>
          <div className="rr-metric-info">
            <span>Approved</span>
            <strong>{approvedRequests}</strong>
          </div>
        </div>

        <div className="rr-metric-card">
          <div className="rr-metric-icon-wrap rejected">
            <XCircle size={22} />
          </div>
          <div className="rr-metric-info">
            <span>Rejected</span>
            <strong>{rejectedRequests}</strong>
          </div>
        </div>

        <div className="rr-metric-card">
          <div className="rr-metric-icon-wrap refund-pending">
            <CreditCard size={22} />
          </div>
          <div className="rr-metric-info">
            <span>Refund Pending</span>
            <strong>{refundPendingCount}</strong>
          </div>
        </div>

        <div className="rr-metric-card">
          <div className="rr-metric-icon-wrap refund-completed">
            <ShieldCheck size={22} />
          </div>
          <div className="rr-metric-info">
            <span>Refund Completed</span>
            <strong>{refundCompletedCount}</strong>
          </div>
        </div>

        <div className="rr-metric-card">
          <div className="rr-metric-icon-wrap amount">
            <DollarSign size={22} />
          </div>
          <div className="rr-metric-info">
            <span>Total Refunded</span>
            <strong>₹{formatPrice(totalRefundAmount)}</strong>
          </div>
        </div>
      </div>

      {/* Toolbar / Search & Filters */}
      <div className="rr-toolbar">
        <div className="rr-type-tabs">
          <button
            type="button"
            className={`rr-type-btn ${activeType === "all" ? "active" : ""}`}
            onClick={() => setActiveType("all")}
          >
            All Requests ({combinedItems.length})
          </button>
          <button
            type="button"
            className={`rr-type-btn ${activeType === "returns" ? "active" : ""}`}
            onClick={() => setActiveType("returns")}
          >
            Returns ({returns.length})
          </button>
          <button
            type="button"
            className={`rr-type-btn ${activeType === "cancellations" ? "active" : ""}`}
            onClick={() => setActiveType("cancellations")}
          >
            Cancellations ({cancellations.length})
          </button>
          <button
            type="button"
            className={`rr-type-btn ${activeType === "refunds" ? "active" : ""}`}
            onClick={() => setActiveType("refunds")}
          >
            Refunds Ledger ({refunds.length})
          </button>
        </div>

        {activeType !== "refunds" && (
          <div className="rr-search-filters">
            <div className="rr-search-box">
              <Search size={15} color="#94a3b8" />
              <input
                type="text"
                placeholder="Search ID, Order, Customer, Phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <select
              className="rr-status-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="refund">Refund Statuses</option>
            </select>
          </div>
        )}
      </div>

      {/* TAB: REFUNDS LEDGER */}
      {activeType === "refunds" ? (
        <div className="rr-table-card">
          <table className="rr-table">
            <thead>
              <tr>
                <th>Refund ID</th>
                <th>Order Ref</th>
                <th>Customer</th>
                <th>Amount</th>
                <th>Razorpay Payment ID</th>
                <th>Razorpay Refund ID</th>
                <th>Status</th>
                <th>Processed At</th>
              </tr>
            </thead>
            <tbody>
              {refunds.length ? (
                refunds.map((rf) => (
                  <tr key={rf._id}>
                    <td className="rr-req-cell">
                      {rf.refundId || `#${rf._id.slice(-6).toUpperCase()}`}
                      <span className="rr-date-sub">{formatDate(rf.createdAt)}</span>
                    </td>
                    <td>
                      #{rf.order?._id ? rf.order._id.slice(-6).toUpperCase() : (rf.order || "").toString().slice(-6).toUpperCase()}
                    </td>
                    <td className="rr-customer-cell">
                      <strong>{rf.user?.name || "Customer"}</strong>
                      <span>{rf.user?.phone || rf.user?.email || ""}</span>
                    </td>
                    <td>
                      <strong>₹{formatPrice(rf.amount)}</strong>
                    </td>
                    <td style={{ fontFamily: "monospace", fontSize: "12px", color: "#475569" }}>
                      {rf.razorpayPaymentId || "N/A"}
                    </td>
                    <td style={{ fontFamily: "monospace", fontSize: "12px", color: "#1e40af", fontWeight: 700 }}>
                      {rf.razorpayRefundId || "Pending"}
                    </td>
                    <td>
                      <span className={`rr-badge ${getStatusClass(rf.status)}`}>
                        {rf.status}
                      </span>
                    </td>
                    <td>{rf.processedAt ? formatDateTime(rf.processedAt) : "—"}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} style={{ textAlign: "center", padding: "32px", color: "#64748b" }}>
                    No refund records found in the ledger.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      ) : (
        /* TABLE: RETURNS & CANCELLATIONS */
        <div className="rr-table-card">
          <table className="rr-table">
            <thead>
              <tr>
                <th>Request ID</th>
                <th>Customer Details</th>
                <th>Product / Subject</th>
                <th>Reason & Notes</th>
                <th>Proof Photos</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.length ? (
                filteredItems.map((item) => {
                  const isReturn = item.kind === "return";
                  const orderId = item.order?._id || item.order;
                  const shortOrder = orderId ? String(orderId).slice(-6).toUpperCase() : "";
                  const itemAmount = item.refund?.amount || item.item?.price || item.order?.totalAmount || 0;
                  const isPending = ["Return Requested", "Cancellation Requested", "Under Review", "Pending"].includes(item.status);
                  const isApproved = ["Approved", "Refund Approved"].includes(item.status);
                  const canRefund = (isApproved || item.status === "Cancelled") && item.refund?.status !== "Refund Completed";

                  return (
                    <tr key={item._id}>
                      {/* Request ID & Order */}
                      <td className="rr-req-cell">
                        <div>
                          {isReturn ? (
                            <span style={{ color: "#d97706", fontWeight: 800 }}>{item.requestId}</span>
                          ) : (
                            <span style={{ color: "#dc2626", fontWeight: 800 }}>{item.requestId}</span>
                          )}
                        </div>
                        <span className="rr-date-sub">Order #{shortOrder} · {formatDate(item.createdAt)}</span>
                      </td>

                      {/* Customer Details */}
                      <td className="rr-customer-cell">
                        <strong>{item.customerName || item.user?.name || "Customer"}</strong>
                        <span>{item.customerPhone || item.user?.phone || "No phone"}</span>
                        <span>{item.customerEmail || item.user?.email || ""}</span>
                      </td>

                      {/* Product */}
                      <td>
                        {isReturn && item.item ? (
                          <div className="rr-product-cell">
                            {item.item.image && (
                              <img
                                src={item.item.image}
                                alt={item.item.name}
                                className="rr-product-thumb"
                                onClick={() => setLightboxImage(item.item.image)}
                              />
                            )}
                            <div className="rr-product-info">
                              <b title={item.item.name}>{item.item.name}</b>
                              <span>Qty: {item.item.quantity} · ₹{formatPrice(item.item.price)}</span>
                            </div>
                          </div>
                        ) : (
                          <div className="rr-product-info">
                            <b>Full Order Cancellation</b>
                            <span>Order #{shortOrder}</span>
                          </div>
                        )}
                      </td>

                      {/* Reason */}
                      <td className="rr-reason-cell">
                        <span className="rr-reason-badge">{item.reason}</span>
                        {item.description && <p title={item.description}>{item.description}</p>}
                        {item.customerNote && <p title={item.customerNote}>{item.customerNote}</p>}
                      </td>

                      {/* Proof Images */}
                      <td>
                        {isReturn && item.proofImages && item.proofImages.length > 0 ? (
                          <div className="rr-proofs-cell">
                            {item.proofImages.slice(0, 3).map((imgUrl, i) => (
                              <img
                                key={i}
                                src={imgUrl}
                                alt={`Proof ${i + 1}`}
                                className="rr-proof-thumb"
                                onClick={() => setLightboxImage(imgUrl)}
                                title="Click to enlarge"
                              />
                            ))}
                            {item.proofImages.length > 3 && (
                              <span
                                className="rr-proof-more"
                                onClick={() => setDetailModalItem(item)}
                              >
                                +{item.proofImages.length - 3}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span style={{ color: "#94a3b8", fontSize: "11px" }}>No proofs</span>
                        )}
                      </td>

                      {/* Amount */}
                      <td>
                        <strong>₹{formatPrice(itemAmount)}</strong>
                      </td>

                      {/* Status */}
                      <td>
                        <span className={`rr-badge ${getStatusClass(item.status)}`}>
                          {item.status}
                        </span>
                        {item.refund?.razorpayRefundId && (
                          <div style={{ fontSize: "10px", color: "#1e40af", fontFamily: "monospace", marginTop: "3px" }}>
                            {item.refund.razorpayRefundId}
                          </div>
                        )}
                      </td>

                      {/* Actions */}
                      <td>
                        <div className="rr-actions-cell">
                          {/* View Full Details */}
                          <button
                            type="button"
                            className="rr-btn-icon"
                            onClick={() => setDetailModalItem(item)}
                            title="View Full Details & Timeline"
                          >
                            <Eye size={15} />
                          </button>

                          {/* Approve Button */}
                          {isPending && (
                            <button
                              type="button"
                              className="rr-btn-icon rr-btn-approve"
                              onClick={() => handleApprove(item)}
                              title="Approve Request"
                            >
                              <Check size={15} />
                            </button>
                          )}

                          {/* Reject Button */}
                          {isPending && (
                            <button
                              type="button"
                              className="rr-btn-icon rr-btn-reject"
                              onClick={() => openRejectModal(item)}
                              title="Reject Request with Reason"
                            >
                              <X size={15} />
                            </button>
                          )}

                          {/* Add Internal Note */}
                          {isReturn && (
                            <button
                              type="button"
                              className="rr-btn-icon"
                              onClick={() => openNoteModal(item)}
                              title="Add Workshop Internal Note"
                            >
                              <MessageSquare size={14} />
                            </button>
                          )}

                          {/* Process Razorpay Refund */}
                          {canRefund && (
                            <button
                              type="button"
                              className="rr-btn-refund"
                              onClick={() => openRefundModal(item)}
                              title="Initiate Razorpay Refund"
                            >
                              <CreditCard size={13} /> Refund
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} style={{ textAlign: "center", padding: "36px", color: "#64748b" }}>
                    No return or cancellation requests match the selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* DETAIL MODAL */}
      {detailModalItem && (
        <div className="rr-modal-overlay" onClick={() => setDetailModalItem(null)}>
          <div className="rr-modal" onClick={(e) => e.stopPropagation()}>
            <div className="rr-modal-header">
              <h3>
                <FileText size={18} color="var(--gold)" />
                Request #{detailModalItem.requestId} Details
              </h3>
              <button
                type="button"
                className="rr-modal-close"
                onClick={() => setDetailModalItem(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="rr-modal-body">
              <div className="rr-detail-grid">
                <div className="rr-detail-item">
                  <span>Customer Name</span>
                  <strong>{detailModalItem.customerName || detailModalItem.user?.name || "N/A"}</strong>
                </div>
                <div className="rr-detail-item">
                  <span>Contact Info</span>
                  <strong>
                    {detailModalItem.customerPhone || detailModalItem.user?.phone || "No phone"} · {detailModalItem.customerEmail || detailModalItem.user?.email || ""}
                  </strong>
                </div>
                <div className="rr-detail-item">
                  <span>Associated Order ID</span>
                  <strong>
                    #{detailModalItem.order?._id ? detailModalItem.order._id.slice(-6).toUpperCase() : (detailModalItem.order || "").toString().slice(-6).toUpperCase()}
                  </strong>
                </div>
                <div className="rr-detail-item">
                  <span>Current Status</span>
                  <span className={`rr-badge ${getStatusClass(detailModalItem.status)}`}>
                    {detailModalItem.status}
                  </span>
                </div>
              </div>

              {/* Product Info */}
              {detailModalItem.kind === "return" && detailModalItem.item && (
                <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "8px", marginBottom: "16px" }}>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                    Item for Return
                  </span>
                  <div style={{ display: "flex", gap: "12px", alignItems: "center", marginTop: "8px" }}>
                    {detailModalItem.item.image && (
                      <img
                        src={detailModalItem.item.image}
                        alt=""
                        style={{ width: "50px", height: "50px", borderRadius: "6px", objectFit: "cover" }}
                      />
                    )}
                    <div>
                      <strong style={{ display: "block", fontSize: "14px", color: "#0f172a" }}>
                        {detailModalItem.item.name}
                      </strong>
                      <span style={{ fontSize: "12px", color: "#64748b" }}>
                        Quantity: {detailModalItem.item.quantity} · Unit Price: ₹{formatPrice(detailModalItem.item.price)}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Reason & Description */}
              <div style={{ marginBottom: "16px" }}>
                <strong style={{ display: "block", fontSize: "13px", color: "#0f172a", marginBottom: "4px" }}>
                  Claim Reason: {detailModalItem.reason}
                </strong>
                <p style={{ margin: 0, fontSize: "13px", color: "#475569", background: "#f8fafc", padding: "12px", borderRadius: "6px" }}>
                  {detailModalItem.description || detailModalItem.customerNote || "No additional description provided by customer."}
                </p>
              </div>

              {/* Uploaded Proof Images */}
              {detailModalItem.proofImages && detailModalItem.proofImages.length > 0 && (
                <div style={{ marginBottom: "16px" }}>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                    Customer Proof Images ({detailModalItem.proofImages.length})
                  </span>
                  <div className="rr-proof-gallery">
                    {detailModalItem.proofImages.map((src, idx) => (
                      <img
                        key={idx}
                        src={src}
                        alt={`Proof ${idx + 1}`}
                        onClick={() => setLightboxImage(src)}
                        title="Click to zoom"
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Rejection / Admin Notes */}
              {detailModalItem.rejectionReason && (
                <div className="policy-callout-box" style={{ borderColor: "#dc2626", background: "#fef2f2", color: "#991b1b" }}>
                  <strong>Rejection Reason:</strong> {detailModalItem.rejectionReason}
                </div>
              )}

              {detailModalItem.adminNotes && (
                <div style={{ background: "#fefce8", padding: "12px", borderRadius: "6px", marginBottom: "16px", border: "1px solid #fef08a" }}>
                  <strong style={{ display: "block", fontSize: "12px", color: "#854d0e", marginBottom: "4px" }}>
                    Internal Workshop Notes:
                  </strong>
                  <pre style={{ margin: 0, fontSize: "12px", color: "#713f12", fontFamily: "inherit", whiteSpace: "pre-wrap" }}>
                    {detailModalItem.adminNotes}
                  </pre>
                </div>
              )}

              {/* Timeline */}
              {detailModalItem.timeline && detailModalItem.timeline.length > 0 && (
                <div>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b", textTransform: "uppercase", display: "block", marginBottom: "8px" }}>
                    Audit History & Timeline
                  </span>
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    {detailModalItem.timeline.map((step, idx) => (
                      <div key={idx} style={{ fontSize: "12px", background: "#f8fafc", padding: "8px 12px", borderRadius: "6px", borderLeft: "3px solid #2563eb" }}>
                        <strong>{step.status}</strong>: {step.message}
                        <div style={{ fontSize: "10.5px", color: "#94a3b8", marginTop: "2px" }}>
                          {formatDateTime(step.updatedAt)} by {step.updatedBy || "System"}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="rr-modal-footer">
              <button
                type="button"
                className="rr-refresh-btn"
                onClick={() => setDetailModalItem(null)}
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}

      {/* REJECT MODAL */}
      {rejectModalItem && (
        <div className="rr-modal-overlay" onClick={() => !rejecting && setRejectModalItem(null)}>
          <div className="rr-modal" onClick={(e) => e.stopPropagation()}>
            <div className="rr-modal-header">
              <h3>
                <XCircle size={18} color="#dc2626" />
                Reject Request #{rejectModalItem.requestId}
              </h3>
              <button
                type="button"
                className="rr-modal-close"
                onClick={() => !rejecting && setRejectModalItem(null)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleConfirmReject}>
              <div className="rr-modal-body">
                <div className="policy-callout-box" style={{ borderColor: "#dc2626", background: "#fef2f2", color: "#991b1b" }}>
                  <strong>Mandatory Requirement:</strong> Provide a clear, valid explanation for rejecting this request. This message will be sent to the customer and recorded in the audit trail.
                </div>

                <div className="form-group">
                  <label htmlFor="rejection-reason" style={{ display: "block", fontWeight: 600, fontSize: "13px", marginBottom: "6px" }}>
                    Rejection Reason *
                  </label>
                  <textarea
                    id="rejection-reason"
                    rows={4}
                    placeholder="E.g., Item was customized strictly as per confirmed signed drawings, or proof images do not indicate manufacturing defects..."
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    required
                    style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #cbd5e1" }}
                  />
                </div>
              </div>

              <div className="rr-modal-footer">
                <button
                  type="button"
                  className="rr-refresh-btn"
                  disabled={rejecting}
                  onClick={() => setRejectModalItem(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rr-type-btn"
                  style={{ background: "#dc2626", color: "#fff" }}
                  disabled={rejecting}
                >
                  {rejecting ? "Rejecting..." : "Confirm Rejection"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PROCESS RAZORPAY REFUND MODAL */}
      {refundModalItem && (
        <div className="rr-modal-overlay" onClick={() => !processingRefund && setRefundModalItem(null)}>
          <div className="rr-modal" onClick={(e) => e.stopPropagation()}>
            <div className="rr-modal-header">
              <h3>
                <CreditCard size={18} color="#d97706" />
                Process Razorpay Refund
              </h3>
              <button
                type="button"
                className="rr-modal-close"
                onClick={() => !processingRefund && setRefundModalItem(null)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleProcessRefund}>
              <div className="rr-modal-body">
                <div className="policy-callout-box">
                  <strong>Razorpay Live Integration:</strong> This action will securely call the Razorpay Refund API with the order payment reference. The refund status in MongoDB will only be updated to <em>Refund Completed</em> after a verified response is received from Razorpay.
                </div>

                <div className="rr-detail-grid">
                  <div className="rr-detail-item">
                    <span>Customer</span>
                    <strong>{refundModalItem.customerName || refundModalItem.user?.name || "Customer"}</strong>
                  </div>
                  <div className="rr-detail-item">
                    <span>Payment ID</span>
                    <strong style={{ fontFamily: "monospace", color: "#1e40af" }}>
                      {refundModalItem.paymentId || refundModalItem.order?.razorpayPaymentId || "Auto-detected"}
                    </strong>
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: "16px" }}>
                  <label style={{ display: "block", fontWeight: 600, fontSize: "13px", marginBottom: "6px" }}>
                    Refund Amount (₹) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    step="0.01"
                    value={refundAmount}
                    onChange={(e) => setRefundAmount(Number(e.target.value))}
                    required
                    style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "15px", fontWeight: 700 }}
                  />
                  <span style={{ fontSize: "11.5px", color: "#64748b" }}>
                    Supports full or partial refund disbursement.
                  </span>
                </div>

                <div className="form-group">
                  <label style={{ display: "block", fontWeight: 600, fontSize: "13px", marginBottom: "6px" }}>
                    Refund Notes (Passed to Razorpay & Audit Log)
                  </label>
                  <input
                    type="text"
                    placeholder="E.g., Approved return refund for order item"
                    value={refundNotes}
                    onChange={(e) => setRefundNotes(e.target.value)}
                    style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #cbd5e1" }}
                  />
                </div>
              </div>

              <div className="rr-modal-footer">
                <button
                  type="button"
                  className="rr-refresh-btn"
                  disabled={processingRefund}
                  onClick={() => setRefundModalItem(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rr-type-btn"
                  style={{ background: "#059669", color: "#fff" }}
                  disabled={processingRefund}
                >
                  {processingRefund ? "Calling Razorpay API..." : "Disburse Refund"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* INTERNAL NOTE MODAL */}
      {noteModalItem && (
        <div className="rr-modal-overlay" onClick={() => !savingNote && setNoteModalItem(null)}>
          <div className="rr-modal" onClick={(e) => e.stopPropagation()}>
            <div className="rr-modal-header">
              <h3>
                <MessageSquare size={18} color="var(--gold)" />
                Add Internal Workshop Note
              </h3>
              <button
                type="button"
                className="rr-modal-close"
                onClick={() => !savingNote && setNoteModalItem(null)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveInternalNote}>
              <div className="rr-modal-body">
                <p style={{ margin: "0 0 14px", fontSize: "13px", color: "#64748b" }}>
                  Internal notes are private to workshop managers and staff; customers cannot see them.
                </p>

                <div className="form-group">
                  <textarea
                    rows={4}
                    placeholder="Enter workshop note or inspection observation..."
                    value={internalNoteText}
                    onChange={(e) => setInternalNoteText(e.target.value)}
                    required
                    style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #cbd5e1" }}
                  />
                </div>
              </div>

              <div className="rr-modal-footer">
                <button
                  type="button"
                  className="rr-refresh-btn"
                  disabled={savingNote}
                  onClick={() => setNoteModalItem(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rr-type-btn"
                  style={{ background: "var(--ink, #0f172a)", color: "#fff" }}
                  disabled={savingNote}
                >
                  {savingNote ? "Saving Note..." : "Save Internal Note"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* LIGHTBOX FOR PROOF IMAGES */}
      {lightboxImage && (
        <div className="rr-lightbox-overlay" onClick={() => setLightboxImage(null)}>
          <img src={lightboxImage} alt="Proof Enlarged" className="rr-lightbox-img" />
        </div>
      )}
    </div>
  );
}
