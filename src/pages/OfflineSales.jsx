import React, { useEffect, useState } from "react";
import {
  IndianRupee,
  Plus,
  Trash2,
  Calendar,
  User,
  Phone,
  CheckCircle2,
  AlertCircle,
  FileText,
  DollarSign,
  Search,
  Filter,
  Eye,
  Pencil,
  X,
  Truck,
  Ruler,
  Clock,
  MapPin,
  Check,
  RefreshCw,
} from "lucide-react";
import api from "../services/api";
import ExcelExportButton from "../components/ExcelExportButton";
import "./Css/OfflineSales.css";

const blankOffline = {
  saleDate: new Date().toISOString().slice(0, 10),
  deliveryDate: "",
  productName: "",
  customerName: "",
  phone: "",
  secondaryPhone: "",
  customerEmail: "",
  customerAddress: "",
  height: "",
  width: "",
  deliveryStatus: "pending",
  quantity: "1",
  labourCost: "",
  otherCost: "",
  saleAmount: "",
  advancePaid: "",
  note: "",
};

export default function OfflineSales() {
  const [offlineRecords, setOfflineRecords] = useState([]);
  const [summary, setSummary] = useState({
    cashReceived: 0,
    balanceDue: 0,
    totalCost: 0,
    profit: 0,
    entries: 0,
  });
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // Search & Filter State
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [deliveryFilter, setDeliveryFilter] = useState("all");

  // Add Record Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [form, setForm] = useState(blankOffline);
  const [materials, setMaterials] = useState([
    { name: "", quantity: "", unit: "", cost: "" },
  ]);
  const [addBusy, setAddBusy] = useState(false);

  // Edit Record Modal State
  const [editingRecord, setEditingRecord] = useState(null);
  const [editForm, setEditForm] = useState(blankOffline);
  const [editMaterials, setEditMaterials] = useState([]);
  const [editBusy, setEditBusy] = useState(false);

  // View Details Modal State
  const [viewRecord, setViewRecord] = useState(null);

  // Delete Record Modal State
  const [recordToDelete, setRecordToDelete] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  // Collect Payment Modal State
  const [paymentModalRecord, setPaymentModalRecord] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentNote, setPaymentNote] = useState("");
  const [paymentBusy, setPaymentBusy] = useState(false);

  const loadOfflineSales = async () => {
    try {
      setLoading(true);
      const { data } = await api.get("/offline-earnings");
      setOfflineRecords(Array.isArray(data.records) ? data.records : []);
      setSummary(
        data.summary || {
          cashReceived: 0,
          balanceDue: 0,
          totalCost: 0,
          profit: 0,
          entries: 0,
        }
      );
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load offline client sales records."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOfflineSales();
  }, []);

  // Material helpers for Add form
  const updateMaterial = (index, field, value) => {
    setMaterials((current) =>
      current.map((mat, i) => (i === index ? { ...mat, [field]: value } : mat))
    );
  };

  const addMaterialRow = () => {
    setMaterials([...materials, { name: "", quantity: "", unit: "", cost: "" }]);
  };

  const removeMaterialRow = (index) => {
    if (materials.length <= 1) {
      setMaterials([{ name: "", quantity: "", unit: "", cost: "" }]);
      return;
    }
    setMaterials(materials.filter((_, i) => i !== index));
  };

  const materialCostPreview = materials.reduce(
    (sum, m) => sum + (Number(m.cost) || 0),
    0
  );

  const balancePreview = Math.max(
    0,
    Number(form.saleAmount || 0) - Number(form.advancePaid || 0)
  );

  // Material helpers for Edit form
  const updateEditMaterial = (index, field, value) => {
    setEditMaterials((current) =>
      current.map((mat, i) => (i === index ? { ...mat, [field]: value } : mat))
    );
  };

  const addEditMaterialRow = () => {
    setEditMaterials([
      ...editMaterials,
      { name: "", quantity: "", unit: "", cost: "" },
    ]);
  };

  const removeEditMaterialRow = (index) => {
    if (editMaterials.length <= 1) {
      setEditMaterials([{ name: "", quantity: "", unit: "", cost: "" }]);
      return;
    }
    setEditMaterials(editMaterials.filter((_, i) => i !== index));
  };

  const editMaterialCostPreview = editMaterials.reduce(
    (sum, m) => sum + (Number(m.cost) || 0),
    0
  );

  const editBalancePreview = Math.max(
    0,
    Number(editForm.saleAmount || 0) - Number(editingRecord?.cashReceived || 0)
  );

  // Handle Create Record
  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setAddBusy(true);
    setNotice("");
    setError("");
    try {
      await api.post("/offline-earnings", {
        ...form,
        quantity: Number(form.quantity),
        labourCost: Number(form.labourCost || 0),
        otherCost: Number(form.otherCost || 0),
        saleAmount: Number(form.saleAmount),
        advancePaid: Number(form.advancePaid || 0),
        materials: materials.filter((m) => m.name.trim()),
      });
      setForm(blankOffline);
      setMaterials([{ name: "", quantity: "", unit: "", cost: "" }]);
      setIsAddModalOpen(false);
      setNotice("Offline client project and payment details saved successfully.");
      loadOfflineSales();
    } catch (err) {
      setError(err.response?.data?.message || "Could not save offline sale.");
    } finally {
      setAddBusy(false);
    }
  };

  // Open Edit Modal
  const openEditModal = (record) => {
    setEditingRecord(record);
    setEditForm({
      saleDate: record.saleDate ? new Date(record.saleDate).toISOString().slice(0, 10) : "",
      deliveryDate: record.deliveryDate
        ? new Date(record.deliveryDate).toISOString().slice(0, 10)
        : "",
      productName: record.productName || "",
      customerName: record.customerName || "",
      phone: record.phone || "",
      secondaryPhone: record.secondaryPhone || "",
      customerEmail: record.customerEmail || "",
      customerAddress: record.customerAddress || "",
      height: record.height || "",
      width: record.width || "",
      deliveryStatus: record.deliveryStatus || "pending",
      quantity: String(record.quantity || 1),
      labourCost: String(record.labourCost || ""),
      otherCost: String(record.otherCost || ""),
      saleAmount: String(record.saleAmount || ""),
      note: record.note || "",
    });
    setEditMaterials(
      Array.isArray(record.materials) && record.materials.length > 0
        ? record.materials.map((m) => ({
            name: m.name || "",
            quantity: String(m.quantity || ""),
            unit: m.unit || "",
            cost: String(m.cost || ""),
          }))
        : [{ name: "", quantity: "", unit: "", cost: "" }]
    );
  };

  // Handle Edit Submit
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingRecord) return;
    setEditBusy(true);
    setNotice("");
    setError("");
    try {
      await api.put(`/offline-earnings/${editingRecord._id}`, {
        ...editForm,
        quantity: Number(editForm.quantity),
        labourCost: Number(editForm.labourCost || 0),
        otherCost: Number(editForm.otherCost || 0),
        saleAmount: Number(editForm.saleAmount),
        materials: editMaterials.filter((m) => m.name.trim()),
      });
      setEditingRecord(null);
      setNotice("Client project record updated successfully.");
      loadOfflineSales();
    } catch (err) {
      setError(err.response?.data?.message || "Could not update client record.");
    } finally {
      setEditBusy(false);
    }
  };

  // Open Collect Payment Modal
  const openPaymentModal = (record) => {
    setPaymentModalRecord(record);
    setPaymentAmount(String(record.balanceDue || ""));
    setPaymentNote("");
  };

  // Handle Collect Payment Submit
  const handlePaymentSubmit = async (e) => {
    e.preventDefault();
    if (!paymentModalRecord) return;
    setPaymentBusy(true);
    setError("");
    setNotice("");
    try {
      const amount = Number(paymentAmount);
      const { data } = await api.post(
        `/offline-earnings/${paymentModalRecord._id}/payments`,
        {
          amount,
          note: paymentNote,
        }
      );
      setNotice(data.message || "Payment recorded successfully.");
      setPaymentModalRecord(null);
      loadOfflineSales();
    } catch (err) {
      setError(err.response?.data?.message || "Could not record payment.");
    } finally {
      setPaymentBusy(false);
    }
  };

  // Handle Confirm Delete
  const handleConfirmDelete = async () => {
    if (!recordToDelete) return;
    setDeleteBusy(true);
    setError("");
    setNotice("");
    try {
      const { data } = await api.delete(`/offline-earnings/${recordToDelete._id}`);
      setNotice(data.message || "Client project record deleted.");
      setRecordToDelete(null);
      loadOfflineSales();
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete record.");
    } finally {
      setDeleteBusy(false);
    }
  };

  const formatMoney = (amount) =>
    `₹${Number(amount || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

  const formatDate = (dateStr) => {
    if (!dateStr) return "—";
    try {
      const d = new Date(dateStr);
      if (Number.isNaN(d.getTime())) return "—";
      return d.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch {
      return "—";
    }
  };

  // Filter records
  const filteredRecords = offlineRecords.filter((record) => {
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      (record.customerName && record.customerName.toLowerCase().includes(q)) ||
      (record.phone && record.phone.includes(q)) ||
      (record.productName && record.productName.toLowerCase().includes(q)) ||
      (record.customerAddress && record.customerAddress.toLowerCase().includes(q));

    let matchStatus = true;
    if (statusFilter === "pending") {
      matchStatus = (record.balanceDue || 0) > 0 && record.paymentStatus !== "paid";
    } else if (statusFilter === "paid") {
      matchStatus = (record.balanceDue || 0) <= 0 || record.paymentStatus === "paid";
    }

    let matchDelivery = true;
    if (deliveryFilter !== "all") {
      matchDelivery = (record.deliveryStatus || "pending") === deliveryFilter;
    }

    return matchSearch && matchStatus && matchDelivery;
  });

  const getDeliveryBadgeClass = (status) => {
    switch (status) {
      case "delivered":
        return "badge-delivered";
      case "ready":
        return "badge-ready";
      case "in-progress":
        return "badge-in-progress";
      case "pending":
      default:
        return "badge-pending";
    }
  };

  const getDeliveryStatusLabel = (status) => {
    switch (status) {
      case "delivered":
        return "Delivered";
      case "ready":
        return "Ready for Dispatch";
      case "in-progress":
        return "In Fabrication";
      case "pending":
      default:
        return "Pending";
    }
  };

  return (
    <main className="offline-sales-page container section">
      {/* Header section */}
      <div className="offline-page-header">
        <div>
          <span className="eyebrow">WORKSHOP CLIENT CONTRACTS</span>
          <h1>Offline Client Sales & Projects</h1>
          <p>
            Record direct fabrication orders, custom dimensions, delivery schedules,
            and manage payments.
          </p>
        </div>
        <div className="header-actions">
          <ExcelExportButton
            defaultMode="offline"
            label="Export Excel"
            offlineData={offlineRecords}
            onSuccess={(msg) => {
              setError("");
              setNotice(msg);
            }}
            onError={(msg) => {
              setNotice("");
              setError(msg);
            }}
          />
          <button
            type="button"
            className="btn btn-gold btn-add-sale"
            onClick={() => setIsAddModalOpen(true)}
          >
            <Plus size={18} /> Record New Client Sale
          </button>
        </div>
      </div>

      {/* 4 Top Summary Stats */}
      <section className="offline-summary-grid">
        <div className="summary-stat-card">
          <span className="stat-label">Total Cash Collected</span>
          <strong className="stat-value">{formatMoney(summary.cashReceived)}</strong>
          <small>Advance + settlements</small>
        </div>
        <div className="summary-stat-card due">
          <span className="stat-label">Pending Balance Due</span>
          <strong className="stat-value">{formatMoney(summary.balanceDue)}</strong>
          <small>Awaiting client collection</small>
        </div>
        <div className="summary-stat-card">
          <span className="stat-label">Fabrication Cost</span>
          <strong className="stat-value">{formatMoney(summary.totalCost)}</strong>
          <small>Raw materials + labour</small>
        </div>
        <div
          className={`summary-stat-card ${
            summary.profit < 0 ? "loss" : "profit"
          }`}
        >
          <span className="stat-label">
            {summary.profit < 0 ? "Net Loss" : "Net Profit"}
          </span>
          <strong className="stat-value">{formatMoney(Math.abs(summary.profit))}</strong>
          <small>Collected minus total costs</small>
        </div>
      </section>

      {/* Global Alerts */}
      {notice && (
        <div className="offline-alert notice" role="status">
          <CheckCircle2 size={18} />
          <span>{notice}</span>
          <button
            type="button"
            className="alert-close-btn"
            onClick={() => setNotice("")}
          >
            <X size={15} />
          </button>
        </div>
      )}

      {error && (
        <div className="offline-alert error" role="alert">
          <AlertCircle size={18} />
          <span>{error}</span>
          <button
            type="button"
            className="alert-close-btn"
            onClick={() => setError("")}
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Full-Width Main Table Panel */}
      <section className="offline-table-panel">
        <div className="panel-top-bar">
          <div className="panel-title-group">
            <h2>
              Recorded Client Projects
              <span className="count-pill">{filteredRecords.length}</span>
            </h2>
            <span className="panel-subtitle">
              Manage client dimensions, delivery deadlines, materials, and payment collection.
            </span>
          </div>

          <div className="panel-controls-group">
            {/* Search Input */}
            <div className="search-box">
              <Search size={16} />
              <input
                type="text"
                placeholder="Search by client, phone, project..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button
                  type="button"
                  className="clear-search-btn"
                  onClick={() => setSearch("")}
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Payment Filter */}
            <div className="filter-select-wrapper">
              <Filter size={15} />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All Payments</option>
                <option value="pending">Due / Pending</option>
                <option value="paid">Fully Settled</option>
              </select>
            </div>

            {/* Delivery Filter */}
            <div className="filter-select-wrapper">
              <Truck size={15} />
              <select
                value={deliveryFilter}
                onChange={(e) => setDeliveryFilter(e.target.value)}
              >
                <option value="all">All Delivery Statuses</option>
                <option value="pending">Pending</option>
                <option value="in-progress">In Fabrication</option>
                <option value="ready">Ready for Dispatch</option>
                <option value="delivered">Delivered</option>
              </select>
            </div>

            {/* Refresh */}
            <button
              type="button"
              className="btn-refresh"
              onClick={loadOfflineSales}
              title="Refresh Client Projects"
            >
              <RefreshCw size={15} />
            </button>
          </div>
        </div>

        {/* Table Content */}
        {loading ? (
          <div className="table-loading-state">
            <RefreshCw size={28} className="spinner" />
            <p>Loading client project records...</p>
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="table-empty-state">
            <IndianRupee size={42} />
            <h3>No Client Projects Found</h3>
            <p>
              {offlineRecords.length === 0
                ? "No offline client records registered yet. Click 'Record New Client Sale' to create one."
                : "No client records match your current search and filter criteria."}
            </p>
            {offlineRecords.length === 0 && (
              <button
                type="button"
                className="btn btn-gold btn-sm"
                onClick={() => setIsAddModalOpen(true)}
              >
                <Plus size={15} /> Record First Client Sale
              </button>
            )}
          </div>
        ) : (
          <div className="table-responsive-container">
            <table className="client-projects-table">
              <thead>
                <tr>
                  <th style={{ width: "45px" }}>#</th>
                  <th>Client & Contact</th>
                  <th>Fabricated Project & Specs</th>
                  <th>Dimensions (H × W)</th>
                  <th>Dates (Order / Delivery)</th>
                  <th>Financials (Price / Paid)</th>
                  <th>Status</th>
                  <th style={{ textAlign: "center", width: "160px" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.map((record, index) => {
                  const isPaid =
                    (record.balanceDue || 0) <= 0 ||
                    record.paymentStatus === "paid";
                  const hasDimensions = Boolean(record.height || record.width);

                  return (
                    <tr key={record._id} className="client-project-row">
                      {/* Index */}
                      <td className="td-index">{index + 1}</td>

                      {/* Client */}
                      <td className="td-client">
                        <div className="client-name-cell">
                          <strong>{record.customerName || "Unnamed Client"}</strong>
                          {record.phone && (
                            <a
                              href={`tel:${record.phone}`}
                              className="client-phone-link"
                            >
                              <Phone size={12} /> {record.phone}
                            </a>
                          )}
                          {record.customerAddress && (
                            <span className="client-addr-text">
                              <MapPin size={11} /> {record.customerAddress}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Project */}
                      <td className="td-project">
                        <div className="project-title-cell">
                          <span className="project-name">
                            {record.productName}
                          </span>
                          <span className="project-qty-badge">
                            Qty: {record.quantity || 1}
                          </span>
                        </div>
                      </td>

                      {/* Dimensions */}
                      <td className="td-dims">
                        {hasDimensions ? (
                          <div className="dim-badge">
                            <Ruler size={13} />
                            <span>
                              {record.height ? `H: ${record.height}` : ""}
                              {record.height && record.width ? " × " : ""}
                              {record.width ? `W: ${record.width}` : ""}
                            </span>
                          </div>
                        ) : (
                          <span className="empty-dim">—</span>
                        )}
                      </td>

                      {/* Dates */}
                      <td className="td-dates">
                        <div className="date-stack">
                          <div className="date-item" title="Order Date">
                            <Calendar size={12} />
                            <span>Order: {formatDate(record.saleDate)}</span>
                          </div>
                          <div
                            className={`date-item delivery ${
                              record.deliveryDate ? "has-delivery" : ""
                            }`}
                            title="Delivery Date"
                          >
                            <Truck size={12} />
                            <span>
                              Delivery: {formatDate(record.deliveryDate)}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Financials */}
                      <td className="td-financials">
                        <div className="finance-stack">
                          <div className="finance-row">
                            <small>Agreed:</small>
                            <strong>{formatMoney(record.saleAmount)}</strong>
                          </div>
                          <div className="finance-row">
                            <small>Paid:</small>
                            <span className="paid-amt">
                              {formatMoney(record.cashReceived)}
                            </span>
                          </div>
                          <div className="finance-row balance">
                            <small>Due:</small>
                            <span
                              className={`due-pill ${
                                isPaid ? "settled" : "has-due"
                              }`}
                            >
                              {isPaid
                                ? "Fully Paid"
                                : formatMoney(record.balanceDue)}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="td-status">
                        <div className="status-stack">
                          <span
                            className={`delivery-badge ${getDeliveryBadgeClass(
                              record.deliveryStatus
                            )}`}
                          >
                            {getDeliveryStatusLabel(record.deliveryStatus)}
                          </span>
                          <span
                            className={`payment-status-pill ${
                              isPaid ? "paid" : "pending"
                            }`}
                          >
                            {isPaid ? "Settled" : "Payment Due"}
                          </span>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="td-actions">
                        <div className="action-buttons-group">
                          {/* View */}
                          <button
                            type="button"
                            className="btn-action-icon view"
                            onClick={() => setViewRecord(record)}
                            title="View Full Client Project Details"
                          >
                            <Eye size={15} />
                          </button>

                          {/* Edit */}
                          <button
                            type="button"
                            className="btn-action-icon edit"
                            onClick={() => openEditModal(record)}
                            title="Edit Project & Dimensions"
                          >
                            <Pencil size={15} />
                          </button>

                          {/* Collect Payment */}
                          {!isPaid && (
                            <button
                              type="button"
                              className="btn-action-icon pay"
                              onClick={() => openPaymentModal(record)}
                              title="Collect Payment Installment"
                            >
                              <DollarSign size={15} />
                            </button>
                          )}

                          {/* Delete */}
                          <button
                            type="button"
                            className="btn-action-icon delete"
                            onClick={() => setRecordToDelete(record)}
                            title="Delete Client Record"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ============================================================== */}
      {/* 1. 🪟 RECORD NEW CLIENT SALE MODAL                              */}
      {/* ============================================================== */}
      {isAddModalOpen && (
        <div className="offline-modal-overlay">
          <div className="offline-modal add-modal">
            <header className="offline-modal-header">
              <div className="modal-title-wrap">
                <div className="modal-title-icon add">
                  <Plus size={20} />
                </div>
                <div>
                  <h3>Record New Client Sale</h3>
                  <p>Register custom fabrication agreement, dimensions & delivery.</p>
                </div>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setIsAddModalOpen(false)}
              >
                <X size={18} />
              </button>
            </header>

            <form onSubmit={handleCreateSubmit} className="offline-modal-form">
              <div className="offline-modal-body">
                {/* Dates & Status Section */}
                <div className="form-section-title">
                  <Calendar size={15} />
                  <span>Project Schedule & Dates</span>
                </div>
                <div className="form-grid-3">
                  <label>
                    Sale / Order Date *
                    <input
                      type="date"
                      required
                      value={form.saleDate}
                      onChange={(e) =>
                        setForm({ ...form, saleDate: e.target.value })
                      }
                    />
                  </label>

                  <label>
                    Delivery Date (When to deliver)
                    <input
                      type="date"
                      value={form.deliveryDate}
                      onChange={(e) =>
                        setForm({ ...form, deliveryDate: e.target.value })
                      }
                    />
                  </label>

                  <label>
                    Delivery Status
                    <select
                      value={form.deliveryStatus}
                      onChange={(e) =>
                        setForm({ ...form, deliveryStatus: e.target.value })
                      }
                    >
                      <option value="pending">Pending</option>
                      <option value="in-progress">In Fabrication</option>
                      <option value="ready">Ready for Dispatch</option>
                      <option value="delivered">Delivered</option>
                    </select>
                  </label>
                </div>

                {/* Product & Dimensions */}
                <div className="form-section-title">
                  <Ruler size={15} />
                  <span>Fabricated Product & Dimensions</span>
                </div>

                <div className="form-grid-2">
                  <label style={{ gridColumn: "span 2" }}>
                    Fabricated Product / Project Name *
                    <input
                      type="text"
                      required
                      placeholder="e.g. 14ft Double Gate with Spear Tops, Railings..."
                      value={form.productName}
                      onChange={(e) =>
                        setForm({ ...form, productName: e.target.value })
                      }
                    />
                  </label>

                  <label>
                    Product Height
                    <input
                      type="text"
                      placeholder="e.g. 7 ft, 84 inches, 210 cm"
                      value={form.height}
                      onChange={(e) =>
                        setForm({ ...form, height: e.target.value })
                      }
                    />
                  </label>

                  <label>
                    Product Width
                    <input
                      type="text"
                      placeholder="e.g. 12 ft, 144 inches, 360 cm"
                      value={form.width}
                      onChange={(e) =>
                        setForm({ ...form, width: e.target.value })
                      }
                    />
                  </label>

                  <label>
                    Quantity
                    <input
                      type="number"
                      min="1"
                      required
                      value={form.quantity}
                      onChange={(e) =>
                        setForm({ ...form, quantity: e.target.value })
                      }
                    />
                  </label>
                </div>

                {/* Customer Details */}
                <div className="form-section-title">
                  <User size={15} />
                  <span>Customer / Client Details</span>
                </div>

                <div className="form-grid-2">
                  <label>
                    Customer Full Name *
                    <input
                      type="text"
                      required
                      placeholder="e.g. Ramesh Kumar"
                      value={form.customerName}
                      onChange={(e) =>
                        setForm({ ...form, customerName: e.target.value })
                      }
                    />
                  </label>

                  <label>
                    Primary Phone Number *
                    <input
                      type="tel"
                      required
                      placeholder="e.g. 9876543210"
                      value={form.phone}
                      onChange={(e) =>
                        setForm({ ...form, phone: e.target.value })
                      }
                    />
                  </label>

                  <label>
                    Secondary / Alternate Phone
                    <input
                      type="tel"
                      placeholder="Optional alternate mobile"
                      value={form.secondaryPhone}
                      onChange={(e) =>
                        setForm({ ...form, secondaryPhone: e.target.value })
                      }
                    />
                  </label>

                  <label>
                    Customer Email
                    <input
                      type="email"
                      placeholder="client@example.com (optional)"
                      value={form.customerEmail}
                      onChange={(e) =>
                        setForm({ ...form, customerEmail: e.target.value })
                      }
                    />
                  </label>

                  <label style={{ gridColumn: "span 2" }}>
                    Site Delivery / Installation Address
                    <textarea
                      rows={2}
                      placeholder="Street, locality, site location or workshop delivery address..."
                      value={form.customerAddress}
                      onChange={(e) =>
                        setForm({ ...form, customerAddress: e.target.value })
                      }
                    />
                  </label>
                </div>

                {/* Raw Materials Breakdown */}
                <div className="form-section-title">
                  <FileText size={15} />
                  <span>Raw Materials Used for this Project</span>
                </div>

                <div className="materials-modal-box">
                  <div className="materials-modal-head">
                    <span>Specify steel, pipes, sheets, hinges used</span>
                    <button
                      type="button"
                      className="btn btn-outline btn-xs"
                      onClick={addMaterialRow}
                    >
                      <Plus size={13} /> Add Material Row
                    </button>
                  </div>

                  {materials.map((m, idx) => (
                    <div key={idx} className="material-input-row">
                      <input
                        type="text"
                        placeholder="Material (e.g. MS Square Pipe 16G)"
                        className="mat-name-input"
                        value={m.name}
                        onChange={(e) =>
                          updateMaterial(idx, "name", e.target.value)
                        }
                      />
                      <input
                        type="text"
                        placeholder="Qty"
                        className="mat-qty-input"
                        value={m.quantity}
                        onChange={(e) =>
                          updateMaterial(idx, "quantity", e.target.value)
                        }
                      />
                      <input
                        type="text"
                        placeholder="Unit (kg/pcs)"
                        className="mat-unit-input"
                        value={m.unit}
                        onChange={(e) =>
                          updateMaterial(idx, "unit", e.target.value)
                        }
                      />
                      <input
                        type="number"
                        placeholder="Cost (₹)"
                        className="mat-cost-input"
                        value={m.cost}
                        onChange={(e) =>
                          updateMaterial(idx, "cost", e.target.value)
                        }
                      />
                      <button
                        type="button"
                        className="btn-delete-mat"
                        onClick={() => removeMaterialRow(idx)}
                        title="Remove material row"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}

                  <div className="material-total-line">
                    <span>Total Materials Cost:</span>
                    <strong>{formatMoney(materialCostPreview)}</strong>
                  </div>
                </div>

                {/* Labour & Other Costs */}
                <div className="form-grid-2">
                  <label>
                    Labour / Artisan Cost (₹)
                    <input
                      type="number"
                      min="0"
                      placeholder="0"
                      value={form.labourCost}
                      onChange={(e) =>
                        setForm({ ...form, labourCost: e.target.value })
                      }
                    />
                  </label>

                  <label>
                    Other Costs / Transport (₹)
                    <input
                      type="number"
                      min="0"
                      placeholder="0"
                      value={form.otherCost}
                      onChange={(e) =>
                        setForm({ ...form, otherCost: e.target.value })
                      }
                    />
                  </label>
                </div>

                {/* Agreement Pricing & Advance */}
                <div className="form-section-title">
                  <DollarSign size={15} />
                  <span>Agreement Price & Advance Collection</span>
                </div>

                <div className="form-grid-2">
                  <label>
                    Total Agreement Price (₹) *
                    <input
                      type="number"
                      required
                      min="0"
                      placeholder="Total agreed contract price"
                      value={form.saleAmount}
                      onChange={(e) =>
                        setForm({ ...form, saleAmount: e.target.value })
                      }
                    />
                  </label>

                  <label>
                    Advance Paid by Client (₹)
                    <input
                      type="number"
                      min="0"
                      placeholder="Cash or UPI advance collected"
                      value={form.advancePaid}
                      onChange={(e) =>
                        setForm({ ...form, advancePaid: e.target.value })
                      }
                    />
                  </label>
                </div>

                <div className="balance-preview-card">
                  <div>
                    <span className="balance-calc-label">
                      Balance Due from Client:
                    </span>
                    <strong className="balance-calc-amount">
                      {formatMoney(balancePreview)}
                    </strong>
                  </div>
                  <small>
                    {balancePreview > 0
                      ? "Payable upon delivery/completion."
                      : "Client is paying in full upfront."}
                  </small>
                </div>

                <label>
                  Special Notes / Delivery Terms
                  <textarea
                    rows={2}
                    placeholder="e.g. Paint color: Black matte; balance payable on site installation."
                    value={form.note}
                    onChange={(e) =>
                      setForm({ ...form, note: e.target.value })
                    }
                  />
                </label>
              </div>

              <footer className="offline-modal-footer">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setIsAddModalOpen(false)}
                  disabled={addBusy}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-gold"
                  disabled={addBusy}
                >
                  {addBusy ? "Saving Sale Record..." : "Save Client Project"}
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 2. 🪟 EDIT / UPDATE CLIENT PROJECT MODAL                        */}
      {/* ============================================================== */}
      {editingRecord && (
        <div className="offline-modal-overlay">
          <div className="offline-modal edit-modal">
            <header className="offline-modal-header">
              <div className="modal-title-wrap">
                <div className="modal-title-icon edit">
                  <Pencil size={20} />
                </div>
                <div>
                  <h3>Update Client Project</h3>
                  <p>
                    Editing details for <strong>{editingRecord.customerName}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setEditingRecord(null)}
              >
                <X size={18} />
              </button>
            </header>

            <form onSubmit={handleEditSubmit} className="offline-modal-form">
              <div className="offline-modal-body">
                {/* Schedule & Status */}
                <div className="form-section-title">
                  <Calendar size={15} />
                  <span>Project Schedule & Dates</span>
                </div>
                <div className="form-grid-3">
                  <label>
                    Sale / Order Date *
                    <input
                      type="date"
                      required
                      value={editForm.saleDate}
                      onChange={(e) =>
                        setEditForm({ ...editForm, saleDate: e.target.value })
                      }
                    />
                  </label>

                  <label>
                    Delivery Date
                    <input
                      type="date"
                      value={editForm.deliveryDate}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          deliveryDate: e.target.value,
                        })
                      }
                    />
                  </label>

                  <label>
                    Delivery Status
                    <select
                      value={editForm.deliveryStatus}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          deliveryStatus: e.target.value,
                        })
                      }
                    >
                      <option value="pending">Pending</option>
                      <option value="in-progress">In Fabrication</option>
                      <option value="ready">Ready for Dispatch</option>
                      <option value="delivered">Delivered</option>
                    </select>
                  </label>
                </div>

                {/* Product & Dimensions */}
                <div className="form-section-title">
                  <Ruler size={15} />
                  <span>Fabricated Product & Dimensions</span>
                </div>

                <div className="form-grid-2">
                  <label style={{ gridColumn: "span 2" }}>
                    Fabricated Product / Project Name *
                    <input
                      type="text"
                      required
                      value={editForm.productName}
                      onChange={(e) =>
                        setEditForm({ ...editForm, productName: e.target.value })
                      }
                    />
                  </label>

                  <label>
                    Product Height
                    <input
                      type="text"
                      placeholder="e.g. 7 ft or 210 cm"
                      value={editForm.height}
                      onChange={(e) =>
                        setEditForm({ ...editForm, height: e.target.value })
                      }
                    />
                  </label>

                  <label>
                    Product Width
                    <input
                      type="text"
                      placeholder="e.g. 12 ft or 360 cm"
                      value={editForm.width}
                      onChange={(e) =>
                        setEditForm({ ...editForm, width: e.target.value })
                      }
                    />
                  </label>

                  <label>
                    Quantity
                    <input
                      type="number"
                      min="1"
                      required
                      value={editForm.quantity}
                      onChange={(e) =>
                        setEditForm({ ...editForm, quantity: e.target.value })
                      }
                    />
                  </label>
                </div>

                {/* Customer Details */}
                <div className="form-section-title">
                  <User size={15} />
                  <span>Customer Details</span>
                </div>

                <div className="form-grid-2">
                  <label>
                    Customer Full Name *
                    <input
                      type="text"
                      required
                      value={editForm.customerName}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          customerName: e.target.value,
                        })
                      }
                    />
                  </label>

                  <label>
                    Primary Phone Number *
                    <input
                      type="tel"
                      required
                      value={editForm.phone}
                      onChange={(e) =>
                        setEditForm({ ...editForm, phone: e.target.value })
                      }
                    />
                  </label>

                  <label>
                    Secondary Phone
                    <input
                      type="tel"
                      value={editForm.secondaryPhone}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          secondaryPhone: e.target.value,
                        })
                      }
                    />
                  </label>

                  <label>
                    Customer Email
                    <input
                      type="email"
                      value={editForm.customerEmail}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          customerEmail: e.target.value,
                        })
                      }
                    />
                  </label>

                  <label style={{ gridColumn: "span 2" }}>
                    Delivery Address
                    <textarea
                      rows={2}
                      value={editForm.customerAddress}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          customerAddress: e.target.value,
                        })
                      }
                    />
                  </label>
                </div>

                {/* Materials Breakdown */}
                <div className="form-section-title">
                  <FileText size={15} />
                  <span>Materials Used</span>
                </div>

                <div className="materials-modal-box">
                  <div className="materials-modal-head">
                    <span>Raw materials used for this fabrication</span>
                    <button
                      type="button"
                      className="btn btn-outline btn-xs"
                      onClick={addEditMaterialRow}
                    >
                      <Plus size={13} /> Add Material Row
                    </button>
                  </div>

                  {editMaterials.map((m, idx) => (
                    <div key={idx} className="material-input-row">
                      <input
                        type="text"
                        placeholder="Material name"
                        className="mat-name-input"
                        value={m.name}
                        onChange={(e) =>
                          updateEditMaterial(idx, "name", e.target.value)
                        }
                      />
                      <input
                        type="text"
                        placeholder="Qty"
                        className="mat-qty-input"
                        value={m.quantity}
                        onChange={(e) =>
                          updateEditMaterial(idx, "quantity", e.target.value)
                        }
                      />
                      <input
                        type="text"
                        placeholder="Unit"
                        className="mat-unit-input"
                        value={m.unit}
                        onChange={(e) =>
                          updateEditMaterial(idx, "unit", e.target.value)
                        }
                      />
                      <input
                        type="number"
                        placeholder="Cost (₹)"
                        className="mat-cost-input"
                        value={m.cost}
                        onChange={(e) =>
                          updateEditMaterial(idx, "cost", e.target.value)
                        }
                      />
                      <button
                        type="button"
                        className="btn-delete-mat"
                        onClick={() => removeEditMaterialRow(idx)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}

                  <div className="material-total-line">
                    <span>Materials Subtotal:</span>
                    <strong>{formatMoney(editMaterialCostPreview)}</strong>
                  </div>
                </div>

                {/* Costs & Pricing */}
                <div className="form-grid-2">
                  <label>
                    Labour Cost (₹)
                    <input
                      type="number"
                      min="0"
                      value={editForm.labourCost}
                      onChange={(e) =>
                        setEditForm({ ...editForm, labourCost: e.target.value })
                      }
                    />
                  </label>

                  <label>
                    Other Costs (₹)
                    <input
                      type="number"
                      min="0"
                      value={editForm.otherCost}
                      onChange={(e) =>
                        setEditForm({ ...editForm, otherCost: e.target.value })
                      }
                    />
                  </label>

                  <label style={{ gridColumn: "span 2" }}>
                    Total Agreed Sale Amount (₹) *
                    <input
                      type="number"
                      required
                      min="0"
                      value={editForm.saleAmount}
                      onChange={(e) =>
                        setEditForm({ ...editForm, saleAmount: e.target.value })
                      }
                    />
                  </label>
                </div>

                <div className="balance-preview-card">
                  <div>
                    <span className="balance-calc-label">
                      Already Collected: {formatMoney(editingRecord.cashReceived)}
                    </span>
                    <strong className="balance-calc-amount">
                      Balance Due: {formatMoney(editBalancePreview)}
                    </strong>
                  </div>
                </div>

                <label>
                  Notes
                  <textarea
                    rows={2}
                    value={editForm.note}
                    onChange={(e) =>
                      setEditForm({ ...editForm, note: e.target.value })
                    }
                  />
                </label>
              </div>

              <footer className="offline-modal-footer">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setEditingRecord(null)}
                  disabled={editBusy}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-gold"
                  disabled={editBusy}
                >
                  {editBusy ? "Updating Project..." : "Save Changes"}
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 3. 🪟 VIEW DETAILS MODAL                                        */}
      {/* ============================================================== */}
      {viewRecord && (
        <div className="offline-modal-overlay">
          <div className="offline-modal view-modal">
            <header className="offline-modal-header">
              <div className="modal-title-wrap">
                <div className="modal-title-icon view">
                  <Eye size={20} />
                </div>
                <div>
                  <h3>Client Project Contract</h3>
                  <p>
                    {viewRecord.productName} · {viewRecord.customerName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setViewRecord(null)}
              >
                <X size={18} />
              </button>
            </header>

            <div className="offline-modal-body">
              {/* Top Overview Cards */}
              <div className="view-specs-grid">
                <div className="spec-card">
                  <span className="spec-title">Product / Project</span>
                  <strong>{viewRecord.productName}</strong>
                  <small>Quantity: {viewRecord.quantity || 1}</small>
                </div>

                <div className="spec-card">
                  <span className="spec-title">Dimensions (H × W)</span>
                  <strong>
                    {viewRecord.height || viewRecord.width
                      ? `${viewRecord.height || "—"} × ${
                          viewRecord.width || "—"
                        }`
                      : "Not Specified"}
                  </strong>
                  <small>Fabrication measurements</small>
                </div>

                <div className="spec-card">
                  <span className="spec-title">Delivery Schedule</span>
                  <strong>{formatDate(viewRecord.deliveryDate)}</strong>
                  <small>Order placed: {formatDate(viewRecord.saleDate)}</small>
                </div>

                <div className="spec-card">
                  <span className="spec-title">Delivery Status</span>
                  <span
                    className={`delivery-badge ${getDeliveryBadgeClass(
                      viewRecord.deliveryStatus
                    )}`}
                  >
                    {getDeliveryStatusLabel(viewRecord.deliveryStatus)}
                  </span>
                  <small>Current production state</small>
                </div>
              </div>

              {/* Customer Contact */}
              <div className="view-contact-card">
                <h4>Client Contact & Site Information</h4>
                <div className="contact-details-grid">
                  <div>
                    <label>Client Name:</label>
                    <span>{viewRecord.customerName || "—"}</span>
                  </div>
                  <div>
                    <label>Primary Phone:</label>
                    <span>{viewRecord.phone || "—"}</span>
                  </div>
                  <div>
                    <label>Alternate Phone:</label>
                    <span>{viewRecord.secondaryPhone || "—"}</span>
                  </div>
                  <div>
                    <label>Email Address:</label>
                    <span>{viewRecord.customerEmail || "—"}</span>
                  </div>
                  <div style={{ gridColumn: "span 2" }}>
                    <label>Site / Delivery Address:</label>
                    <span>{viewRecord.customerAddress || "—"}</span>
                  </div>
                </div>
              </div>

              {/* Financials & Cost Breakdown */}
              <div className="view-finance-card">
                <h4>Financial Summary & Profitability</h4>
                <div className="finance-details-grid">
                  <div className="fin-item">
                    <span className="fin-lbl">Agreed Sale Price</span>
                    <strong className="fin-val highlight">
                      {formatMoney(viewRecord.saleAmount)}
                    </strong>
                  </div>
                  <div className="fin-item">
                    <span className="fin-lbl">Cash Collected</span>
                    <strong className="fin-val text-green">
                      {formatMoney(viewRecord.cashReceived)}
                    </strong>
                  </div>
                  <div className="fin-item">
                    <span className="fin-lbl">Balance Due</span>
                    <strong
                      className={`fin-val ${
                        viewRecord.balanceDue > 0 ? "text-red" : "text-green"
                      }`}
                    >
                      {formatMoney(viewRecord.balanceDue)}
                    </strong>
                  </div>
                  <div className="fin-item">
                    <span className="fin-lbl">Material Cost</span>
                    <strong className="fin-val">
                      {formatMoney(viewRecord.materialCost)}
                    </strong>
                  </div>
                  <div className="fin-item">
                    <span className="fin-lbl">Labour Cost</span>
                    <strong className="fin-val">
                      {formatMoney(viewRecord.labourCost)}
                    </strong>
                  </div>
                  <div className="fin-item">
                    <span className="fin-lbl">Other / Transport</span>
                    <strong className="fin-val">
                      {formatMoney(viewRecord.otherCost)}
                    </strong>
                  </div>
                  <div className="fin-item" style={{ gridColumn: "span 3" }}>
                    <span className="fin-lbl">Estimated Workshop Profit</span>
                    <strong
                      className={`fin-val ${
                        viewRecord.profit >= 0 ? "text-green" : "text-red"
                      }`}
                    >
                      {formatMoney(viewRecord.profit)} (Cash collected minus costs)
                    </strong>
                  </div>
                </div>
              </div>

              {/* Materials Breakdown */}
              {Array.isArray(viewRecord.materials) &&
                viewRecord.materials.length > 0 && (
                  <div className="view-materials-card">
                    <h4>Raw Materials Consumed ({viewRecord.materials.length})</h4>
                    <table className="view-materials-table">
                      <thead>
                        <tr>
                          <th>Material Name</th>
                          <th>Quantity</th>
                          <th>Unit</th>
                          <th style={{ textAlign: "right" }}>Cost (₹)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {viewRecord.materials.map((mat, i) => (
                          <tr key={i}>
                            <td>{mat.name}</td>
                            <td>{mat.quantity}</td>
                            <td>{mat.unit || "—"}</td>
                            <td style={{ textAlign: "right" }}>
                              {formatMoney(mat.cost)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

              {/* Payment Installments Timeline */}
              {Array.isArray(viewRecord.paymentHistory) &&
                viewRecord.paymentHistory.length > 0 && (
                  <div className="view-payments-card">
                    <h4>Payment Receipts History</h4>
                    <div className="payments-timeline">
                      {viewRecord.paymentHistory.map((p, i) => (
                        <div key={i} className="payment-timeline-item">
                          <div className="payment-dot" />
                          <div className="payment-info">
                            <div className="payment-amount-line">
                              <strong>{formatMoney(p.amount)}</strong>
                              <span className="payment-type-badge">
                                {p.type === "advance"
                                  ? "Advance Payment"
                                  : "Balance Installment"}
                              </span>
                            </div>
                            <span className="payment-meta">
                              Received on {formatDate(p.paidAt)}
                              {p.receivedByName && ` by ${p.receivedByName}`}
                            </span>
                            {p.note && (
                              <p className="payment-note-text">
                                Note: {p.note}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              {/* Notes */}
              {viewRecord.note && (
                <div className="view-notes-card">
                  <h4>Delivery & Fabrication Notes</h4>
                  <p>{viewRecord.note}</p>
                </div>
              )}
            </div>

            <footer className="offline-modal-footer">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setViewRecord(null)}
              >
                Close
              </button>
              <button
                type="button"
                className="btn btn-gold"
                onClick={() => {
                  const rec = viewRecord;
                  setViewRecord(null);
                  openEditModal(rec);
                }}
              >
                <Pencil size={15} /> Edit This Project
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 4. 🪟 COLLECT PAYMENT MODAL                                     */}
      {/* ============================================================== */}
      {paymentModalRecord && (
        <div className="offline-modal-overlay">
          <div className="offline-modal payment-modal">
            <header className="offline-modal-header">
              <div className="modal-title-wrap">
                <div className="modal-title-icon pay">
                  <IndianRupee size={20} />
                </div>
                <div>
                  <h3>Record Client Payment</h3>
                  <p>
                    Client: <strong>{paymentModalRecord.customerName}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setPaymentModalRecord(null)}
              >
                <X size={18} />
              </button>
            </header>

            <form onSubmit={handlePaymentSubmit} className="offline-modal-form">
              <div className="offline-modal-body">
                <div className="payment-info-box">
                  <div className="payment-stat">
                    <span>Agreed Project Price:</span>
                    <strong>{formatMoney(paymentModalRecord.saleAmount)}</strong>
                  </div>
                  <div className="payment-stat">
                    <span>Already Received:</span>
                    <strong>
                      {formatMoney(paymentModalRecord.cashReceived)}
                    </strong>
                  </div>
                  <div className="payment-stat highlight">
                    <span>Remaining Balance Due:</span>
                    <strong style={{ color: "#b91c1c" }}>
                      {formatMoney(paymentModalRecord.balanceDue)}
                    </strong>
                  </div>
                </div>

                <label>
                  Payment Amount to Collect (₹) *
                  <input
                    type="number"
                    required
                    min="1"
                    max={paymentModalRecord.balanceDue}
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                  />
                </label>

                <label>
                  Payment Method / Transaction Note
                  <input
                    type="text"
                    placeholder="e.g. Cash received on site / UPI transaction ID..."
                    value={paymentNote}
                    onChange={(e) => setPaymentNote(e.target.value)}
                  />
                </label>
              </div>

              <footer className="offline-modal-footer">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setPaymentModalRecord(null)}
                  disabled={paymentBusy}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-gold"
                  disabled={paymentBusy}
                >
                  {paymentBusy ? "Recording Payment..." : "Confirm Payment Received"}
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 5. 🪟 DELETE CONFIRMATION MODAL                                 */}
      {/* ============================================================== */}
      {recordToDelete && (
        <div className="offline-modal-overlay">
          <div className="offline-modal delete-modal">
            <header className="offline-modal-header">
              <div className="modal-title-wrap">
                <div className="modal-title-icon delete">
                  <Trash2 size={20} />
                </div>
                <div>
                  <h3>Delete Client Project</h3>
                  <p>Permanent action</p>
                </div>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setRecordToDelete(null)}
              >
                <X size={18} />
              </button>
            </header>

            <div className="offline-modal-body">
              <p className="delete-warning-text">
                Are you sure you want to delete the record for{" "}
                <strong>{recordToDelete.customerName || "this client"}</strong>?
              </p>
              <div className="delete-record-summary">
                <div>
                  <strong>Project:</strong> {recordToDelete.productName}
                </div>
                <div>
                  <strong>Agreed Amount:</strong>{" "}
                  {formatMoney(recordToDelete.saleAmount)}
                </div>
                <div>
                  <strong>Balance Due:</strong>{" "}
                  {formatMoney(recordToDelete.balanceDue)}
                </div>
              </div>
              <p className="delete-sub-warning">
                This will delete the client details, specifications, and associated payment history permanently.
              </p>
            </div>

            <footer className="offline-modal-footer">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setRecordToDelete(null)}
                disabled={deleteBusy}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={handleConfirmDelete}
                disabled={deleteBusy}
              >
                {deleteBusy ? "Deleting..." : "Yes, Delete Project"}
              </button>
            </footer>
          </div>
        </div>
      )}
    </main>
  );
}