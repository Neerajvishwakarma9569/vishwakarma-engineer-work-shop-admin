import React, { useEffect, useState } from "react";
import {
  Boxes,
  Plus,
  ArrowDownRight,
  Pencil,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Search,
  RefreshCw,
  X,
  Layers,
  Sparkles,
  Filter,
  PackageCheck,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import api from "../services/api";
import "./Css/Inventory.css";

const blankPurchase = {
  date: new Date().toISOString().slice(0, 10),
  name: "",
  materialType: "",
  company: "",
  sizeOrSpecification: "",
  unit: "kg",
  quantity: "",
  unitCost: "",
  supplier: "",
  invoiceOrBill: "",
  note: "",
};

export default function Inventory() {
  const [inventoryRecords, setInventoryRecords] = useState([]);
  const [summary, setSummary] = useState({
    materials: 0,
    purchasedQuantity: 0,
    usedQuantity: 0,
    remainingQuantity: 0,
    purchaseCost: 0,
  });

  const [purchaseForm, setPurchaseForm] = useState(blankPurchase);
  const [usageDrafts, setUsageDrafts] = useState({});
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [showPurchasePanel, setShowPurchasePanel] = useState(false);

  const [busyRecordId, setBusyRecordId] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  // Edit Material Modal State
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [editForm, setEditForm] = useState({
    name: "",
    materialType: "",
    company: "",
    sizeOrSpecification: "",
    unit: "kg",
    purchasedQuantity: 0,
    usedQuantity: 0,
    remainingQuantity: 0,
    purchaseCost: 0,
  });
  const [editBusy, setEditBusy] = useState(false);

  // Delete Material Modal State
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const loadInventory = async () => {
    try {
      setLoading(true);
      const { data } = await api.get("/material-inventory");
      setInventoryRecords(Array.isArray(data.records) ? data.records : []);
      setSummary(
        data.summary || {
          materials: 0,
          purchasedQuantity: 0,
          usedQuantity: 0,
          remainingQuantity: 0,
          purchaseCost: 0,
        }
      );
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load material inventory.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInventory();
  }, []);

  const handlePurchaseSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setNotice("");
    setError("");
    try {
      await api.post("/material-inventory/purchase", {
        ...purchaseForm,
        quantity: Number(purchaseForm.quantity),
        unitCost: Number(purchaseForm.unitCost),
      });
      setPurchaseForm(blankPurchase);
      setShowPurchasePanel(false);
      setNotice(`Material "${purchaseForm.name}" added to workshop stock successfully.`);
      loadInventory();
    } catch (err) {
      setError(err.response?.data?.message || "Could not save material purchase.");
    } finally {
      setBusy(false);
    }
  };

  const handleUsageSubmit = async (record, e) => {
    e.preventDefault();
    const draft = usageDrafts[record._id] || {};
    if (!draft.quantity || Number(draft.quantity) <= 0) {
      setError("Please specify quantity used.");
      return;
    }
    setBusyRecordId(record._id);
    setNotice("");
    setError("");
    try {
      await api.post(`/material-inventory/${record._id}/use`, {
        date: draft.date || new Date().toISOString().slice(0, 10),
        quantity: Number(draft.quantity),
        usedFor: draft.usedFor || "",
        projectOrOrder: draft.projectOrOrder || "",
        note: draft.note || "",
      });
      setUsageDrafts((prev) => ({ ...prev, [record._id]: {} }));
      setNotice(`Material usage deducted for ${record.name}.`);
      loadInventory();
    } catch (err) {
      setError(err.response?.data?.message || "Could not save material usage.");
    } finally {
      setBusyRecordId("");
    }
  };

  const updateUsageDraft = (id, field, value) => {
    setUsageDrafts((prev) => ({
      ...prev,
      [id]: {
        ...(prev[id] || {}),
        [field]: value,
      },
    }));
  };

  // Open Edit Modal
  const openEditModal = (item) => {
    setEditItem(item);
    setEditForm({
      name: item.name || "",
      materialType: item.materialType || "",
      company: item.company || "",
      sizeOrSpecification: item.sizeOrSpecification || "",
      unit: item.unit || "kg",
      purchasedQuantity: item.purchasedQuantity ?? 0,
      usedQuantity: item.usedQuantity ?? 0,
      remainingQuantity: item.remainingQuantity ?? 0,
      purchaseCost: item.purchaseCost ?? 0,
    });
    setEditModalOpen(true);
  };

  // Submit Edit Form
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editItem) return;
    setEditBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await api.put(`/material-inventory/${editItem._id}`, {
        ...editForm,
        purchasedQuantity: Number(editForm.purchasedQuantity),
        usedQuantity: Number(editForm.usedQuantity),
        remainingQuantity: Number(editForm.remainingQuantity),
        purchaseCost: Number(editForm.purchaseCost),
      });
      setNotice(res.data?.message || `Material "${editForm.name}" updated successfully.`);
      setEditModalOpen(false);
      setEditItem(null);
      loadInventory();
    } catch (err) {
      setError(err.response?.data?.message || "Could not update material.");
    } finally {
      setEditBusy(false);
    }
  };

  // Open Delete Modal
  const openDeleteModal = (item) => {
    setItemToDelete(item);
    setDeleteModalOpen(true);
  };

  // Confirm Delete
  const handleDeleteConfirm = async () => {
    if (!itemToDelete) return;
    setDeleteBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await api.delete(`/material-inventory/${itemToDelete._id}`);
      setNotice(res.data?.message || `Material "${itemToDelete.name}" deleted.`);
      setDeleteModalOpen(false);
      setItemToDelete(null);
      loadInventory();
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete material.");
    } finally {
      setDeleteBusy(false);
    }
  };

  const formatMoney = (amount) =>
    `₹${Number(amount || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

  // Extract unique categories for filter dropdown
  const uniqueCategories = Array.from(
    new Set(inventoryRecords.map((r) => r.materialType).filter(Boolean))
  );

  // Filter materials based on search query AND category
  const filteredRecords = inventoryRecords.filter((rec) => {
    const matchesCategory =
      selectedCategory === "all" ||
      (rec.materialType || "").toLowerCase() === selectedCategory.toLowerCase();

    if (!matchesCategory) return false;

    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (rec.name || "").toLowerCase().includes(q) ||
      (rec.materialType || "").toLowerCase().includes(q) ||
      (rec.company || "").toLowerCase().includes(q) ||
      (rec.sizeOrSpecification || "").toLowerCase().includes(q)
    );
  });

  return (
    <main className="inventory-page container section">
      {/* Page Header */}
      <div className="page-heading">
        <span className="eyebrow"><Sparkles size={13} /> WORKSHOP INVENTORY MANAGEMENT</span>
        <h1>Raw Material Logistics</h1>
        <p>Purchase raw iron, pipes, steel sheets, paints and track usage per fabrication project.</p>
      </div>

      {/* Top 5 Metric Cards */}
      <section className="inventory-summary-grid" aria-label="Inventory statistics">
        <div className="inv-stat-card card-cyan">
          <span className="stat-label">Materials Tracked</span>
          <strong className="stat-value">{summary.materials}</strong>
          <small>Distinct raw supplies</small>
        </div>
        <div className="inv-stat-card card-blue">
          <span className="stat-label">Purchased Stock</span>
          <strong className="stat-value">{summary.purchasedQuantity}</strong>
          <small>Total units procured</small>
        </div>
        <div className="inv-stat-card card-amber">
          <span className="stat-label">Used in Production</span>
          <strong className="stat-value">{summary.usedQuantity}</strong>
          <small>Total units consumed</small>
        </div>
        <div className="inv-stat-card card-gold highlight">
          <span className="stat-label">Remaining In Workshop</span>
          <strong className="stat-value">{summary.remainingQuantity}</strong>
          <small>Active physical stock</small>
        </div>
        <div className="inv-stat-card card-emerald">
          <span className="stat-label">Total Material Cost</span>
          <strong className="stat-value">{formatMoney(summary.purchaseCost)}</strong>
          <small>Purchases combined</small>
        </div>
      </section>

      {/* Global Alerts */}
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

      {/* ============================================================== */}
      {/* ➕ RECORD NEW PURCHASE EXPANDABLE DRAWER                      */}
      {/* ============================================================== */}
      {showPurchasePanel && (
        <section className="inventory-purchase-drawer">
          <div className="drawer-header">
            <div className="drawer-title">
              <div className="drawer-icon-wrap">
                <Plus size={20} />
              </div>
              <div>
                <h3>Record New Material Purchase</h3>
                <p>Add fresh raw iron, steel, pipes, or paint stock into workshop inventory</p>
              </div>
            </div>
            <button
              type="button"
              className="btn-close-drawer"
              onClick={() => setShowPurchasePanel(false)}
              aria-label="Close purchase drawer"
            >
              <X size={19} />
            </button>
          </div>

          <form className="drawer-form" onSubmit={handlePurchaseSubmit}>
            <div className="form-grid-4">
              <label className="form-field">
                <span>Purchase Date *</span>
                <input
                  type="date"
                  required
                  value={purchaseForm.date}
                  onChange={(e) => setPurchaseForm({ ...purchaseForm, date: e.target.value })}
                />
              </label>

              <label className="form-field">
                <span>Material Category *</span>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mild Steel, Iron Pipe, Paint"
                  value={purchaseForm.materialType}
                  onChange={(e) => setPurchaseForm({ ...purchaseForm, materialType: e.target.value })}
                />
              </label>

              <label className="form-field col-span-2">
                <span>Material Name *</span>
                <input
                  type="text"
                  required
                  placeholder="e.g. 4 inch Square Pipe 16 Gauge (20ft length)"
                  value={purchaseForm.name}
                  onChange={(e) => setPurchaseForm({ ...purchaseForm, name: e.target.value })}
                />
              </label>
            </div>

            <div className="form-grid-4">
              <label className="form-field">
                <span>Brand / Company</span>
                <input
                  type="text"
                  placeholder="e.g. Tata Steel, Jindal, Asian Paints"
                  value={purchaseForm.company}
                  onChange={(e) => setPurchaseForm({ ...purchaseForm, company: e.target.value })}
                />
              </label>

              <label className="form-field">
                <span>Dimensions / Specification</span>
                <input
                  type="text"
                  placeholder="e.g. 4fit / 16 pipe, 2mm wall"
                  value={purchaseForm.sizeOrSpecification}
                  onChange={(e) =>
                    setPurchaseForm({ ...purchaseForm, sizeOrSpecification: e.target.value })
                  }
                />
              </label>

              <label className="form-field">
                <span>Measurement Unit *</span>
                <select
                  value={purchaseForm.unit}
                  onChange={(e) => setPurchaseForm({ ...purchaseForm, unit: e.target.value })}
                >
                  <option value="kg">Kilogram (kg)</option>
                  <option value="pcs">Pieces (pcs)</option>
                  <option value="feet">Feet (ft)</option>
                  <option value="meters">Meters (m)</option>
                  <option value="litres">Litres (L)</option>
                  <option value="bundle">Bundle</option>
                  <option value="box">Box</option>
                </select>
              </label>

              <label className="form-field">
                <span>Quantity Procured *</span>
                <input
                  type="number"
                  step="any"
                  min="0.1"
                  required
                  placeholder="e.g. 50"
                  value={purchaseForm.quantity}
                  onChange={(e) => setPurchaseForm({ ...purchaseForm, quantity: e.target.value })}
                />
              </label>
            </div>

            <div className="form-grid-4">
              <label className="form-field">
                <span>Unit Cost (₹) *</span>
                <input
                  type="number"
                  step="any"
                  min="0"
                  required
                  placeholder="Price per unit"
                  value={purchaseForm.unitCost}
                  onChange={(e) => setPurchaseForm({ ...purchaseForm, unitCost: e.target.value })}
                />
              </label>

              <label className="form-field">
                <span>Supplier / Vendor</span>
                <input
                  type="text"
                  placeholder="Hardware store or distributor"
                  value={purchaseForm.supplier}
                  onChange={(e) => setPurchaseForm({ ...purchaseForm, supplier: e.target.value })}
                />
              </label>

              <label className="form-field">
                <span>Invoice / Bill Number</span>
                <input
                  type="text"
                  placeholder="e.g. INV-2026-90"
                  value={purchaseForm.invoiceOrBill}
                  onChange={(e) => setPurchaseForm({ ...purchaseForm, invoiceOrBill: e.target.value })}
                />
              </label>

              <label className="form-field">
                <span>Storage Location / Note</span>
                <input
                  type="text"
                  placeholder="Warehouse rack, batch..."
                  value={purchaseForm.note}
                  onChange={(e) => setPurchaseForm({ ...purchaseForm, note: e.target.value })}
                />
              </label>
            </div>

            <div className="drawer-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowPurchasePanel(false)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-gold" disabled={busy}>
                <Plus size={16} />
                <span>{busy ? "Saving Purchase..." : "Add to Stock Inventory"}</span>
              </button>
            </div>
          </form>
        </section>
      )}

      {/* ============================================================== */}
      {/* 📋 WORKSHOP RAW MATERIALS TABLE PANEL (FULL-WIDTH SPATIAL UI) */}
      {/* ============================================================== */}
      <section className="inventory-fullwidth-panel">
        <div className="inventory-panel-toolbar">
          <div className="panel-left-info">
            <h2>Workshop Raw Materials <span className="count-chip">{filteredRecords.length}</span></h2>
            <span className="panel-sub-desc">
              Complete inventory with live stock levels, stock deduction, updates, and records.
            </span>
          </div>

          <div className="panel-right-controls">
            {/* Realtime Search Input */}
            <div className="inv-search-bar">
              <Search size={15} />
              <input
                type="text"
                placeholder="Search name, brand, spec..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  type="button"
                  className="clear-search-btn"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Category Filter */}
            {uniqueCategories.length > 0 && (
              <div className="inv-cat-filter">
                <Filter size={14} />
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                >
                  <option value="all">All Categories</option>
                  {uniqueCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* + Record New Purchase Primary Action Button */}
            <button
              type="button"
              className={`btn-toggle-purchase ${showPurchasePanel ? "active" : ""}`}
              onClick={() => setShowPurchasePanel(!showPurchasePanel)}
              title="Record new raw material purchase"
            >
              <Plus size={16} />
              <span>{showPurchasePanel ? "Close Form" : "Record Material Purchase"}</span>
            </button>

            {/* Refresh Button */}
            <button
              type="button"
              className="btn-refresh-inv"
              onClick={loadInventory}
              title="Refresh inventory"
            >
              <RefreshCw size={15} className={loading ? "spinning" : ""} />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="inv-loading-state">
            <RefreshCw size={24} className="spinning" />
            <p>Loading workshop stock records...</p>
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="empty-state">
            <Boxes size={44} />
            <h4>No raw materials found</h4>
            <p>
              {searchQuery || selectedCategory !== "all"
                ? "No items match your active search filters. Try clearing the search."
                : "No material purchases recorded yet. Click 'Record Material Purchase' above to add your first stock item."}
            </p>
            {!showPurchasePanel && (
              <button
                type="button"
                className="btn btn-gold btn-sm"
                onClick={() => setShowPurchasePanel(true)}
              >
                <Plus size={15} />
                <span>Add First Material Purchase</span>
              </button>
            )}
          </div>
        ) : (
          <div className="inventory-table-container">
            <table className="inventory-table">
              <thead>
                <tr>
                  <th style={{ width: "42px" }}>#</th>
                  <th>MATERIAL & SPECIFICATION</th>
                  <th>CATEGORY</th>
                  <th>PURCHASED</th>
                  <th>CONSUMED</th>
                  <th>REMAINING STOCK</th>
                  <th>TOTAL VALUE</th>
                  <th>LOG USAGE (STOCK DEDUCT)</th>
                  <th className="th-actions">ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.map((item, idx) => {
                  const draft = usageDrafts[item._id] || {};
                  const remaining = Number(item.remainingQuantity ?? 0);
                  const isOut = remaining <= 0;
                  const isLow = !isOut && remaining <= 5;

                  return (
                    <tr key={item._id} className={isOut ? "row-out-of-stock" : ""}>
                      <td className="td-index">{idx + 1}</td>
                      <td className="td-material-main">
                        <strong className="mat-name-text">{item.name}</strong>
                        <div className="mat-meta-tags">
                          {item.company && (
                            <span className="mat-company-tag">{item.company}</span>
                          )}
                          {item.sizeOrSpecification && (
                            <span className="mat-spec-text">{item.sizeOrSpecification}</span>
                          )}
                        </div>
                      </td>
                      <td>
                        <span className="mat-cat-pill">{item.materialType || "General"}</span>
                      </td>
                      <td className="td-num">
                        {item.purchasedQuantity || 0} <small>{item.unit}</small>
                      </td>
                      <td className="td-num">
                        {item.usedQuantity || 0} <small>{item.unit}</small>
                      </td>
                      <td>
                        <span className={`stock-status-badge ${isOut ? "out" : isLow ? "low" : "ok"}`}>
                          <span className="stock-dot" />
                          {remaining} {item.unit}
                          {isOut ? " (Out of Stock)" : isLow ? " (Low Stock)" : " (In Stock)"}
                        </span>
                      </td>
                      <td className="td-num cost">
                        {formatMoney(item.purchaseCost)}
                      </td>
                      <td className="td-usage-col">
                        <form
                          className="table-usage-form"
                          onSubmit={(e) => handleUsageSubmit(item, e)}
                        >
                          <input
                            type="number"
                            step="any"
                            min="0.01"
                            max={remaining}
                            placeholder={`Qty (${item.unit})`}
                            value={draft.quantity || ""}
                            onChange={(e) => updateUsageDraft(item._id, "quantity", e.target.value)}
                            disabled={isOut}
                          />
                          <input
                            type="text"
                            placeholder="Project / Gate / Customer"
                            value={draft.usedFor || ""}
                            onChange={(e) => updateUsageDraft(item._id, "usedFor", e.target.value)}
                            disabled={isOut}
                          />
                          <button
                            type="submit"
                            className="btn-table-deduct"
                            disabled={busyRecordId === item._id || isOut}
                            title={isOut ? "Stock is exhausted" : "Deduct used quantity"}
                          >
                            <ArrowDownRight size={13} /> Deduct
                          </button>
                        </form>
                      </td>
                      <td className="td-actions-col">
                        <div className="table-actions-group">
                          <button
                            type="button"
                            className="btn-action-icon edit"
                            onClick={() => openEditModal(item)}
                            title="Edit & update material details / stock"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            className="btn-action-icon delete"
                            onClick={() => openDeleteModal(item)}
                            title="Delete material"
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
      {/* ✏️ EDIT MATERIAL MODAL (INSTANT STOCK & DETAIL UPDATE)        */}
      {/* ============================================================== */}
      {editModalOpen && editItem && (
        <div className="inv-modal-overlay" onClick={() => !editBusy && setEditModalOpen(false)}>
          <div className="inv-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="inv-modal-header">
              <div className="inv-modal-title">
                <div className="modal-title-icon edit">
                  <Pencil size={18} />
                </div>
                <div>
                  <h3>Update Raw Material</h3>
                  <p>Edit material parameters and instantly update active stock balance</p>
                </div>
              </div>
              <button
                type="button"
                className="inv-modal-close"
                onClick={() => setEditModalOpen(false)}
                disabled={editBusy}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="inv-modal-form">
              <div className="inv-modal-body">
                <label className="form-group">
                  <span>Material Name *</span>
                  <input
                    type="text"
                    required
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  />
                </label>

                <div className="two-fields">
                  <label className="form-group">
                    <span>Material Category *</span>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Mild Steel, Iron Pipe"
                      value={editForm.materialType}
                      onChange={(e) => setEditForm({ ...editForm, materialType: e.target.value })}
                    />
                  </label>

                  <label className="form-group">
                    <span>Brand / Company</span>
                    <input
                      type="text"
                      placeholder="e.g. Tata Steel, Jindal"
                      value={editForm.company}
                      onChange={(e) => setEditForm({ ...editForm, company: e.target.value })}
                    />
                  </label>
                </div>

                <div className="two-fields">
                  <label className="form-group">
                    <span>Size / Specification</span>
                    <input
                      type="text"
                      placeholder="e.g. 4fit / 16 pipe"
                      value={editForm.sizeOrSpecification}
                      onChange={(e) => setEditForm({ ...editForm, sizeOrSpecification: e.target.value })}
                    />
                  </label>

                  <label className="form-group">
                    <span>Measurement Unit *</span>
                    <select
                      value={editForm.unit}
                      onChange={(e) => setEditForm({ ...editForm, unit: e.target.value })}
                    >
                      <option value="kg">Kilogram (kg)</option>
                      <option value="pcs">Pieces (pcs)</option>
                      <option value="feet">Feet (ft)</option>
                      <option value="meters">Meters (m)</option>
                      <option value="litres">Litres (L)</option>
                      <option value="bundle">Bundle</option>
                      <option value="box">Box</option>
                    </select>
                  </label>
                </div>

                {/* Instant Stock Correction Highlight */}
                <div className="instant-stock-box">
                  <label className="form-group highlight-stock">
                    <span className="stock-label-bold">
                      ⭐ Current Remaining Stock ({editForm.unit}) - Instant Update
                    </span>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      required
                      value={editForm.remainingQuantity}
                      onChange={(e) => setEditForm({ ...editForm, remainingQuantity: e.target.value })}
                    />
                    <small>Directly set how much stock is physically present in the workshop right now.</small>
                  </label>
                </div>

                <div className="three-fields">
                  <label className="form-group">
                    <span>Total Purchased</span>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={editForm.purchasedQuantity}
                      onChange={(e) => setEditForm({ ...editForm, purchasedQuantity: e.target.value })}
                    />
                  </label>

                  <label className="form-group">
                    <span>Total Consumed</span>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={editForm.usedQuantity}
                      onChange={(e) => setEditForm({ ...editForm, usedQuantity: e.target.value })}
                    />
                  </label>

                  <label className="form-group">
                    <span>Total Cost (₹)</span>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={editForm.purchaseCost}
                      onChange={(e) => setEditForm({ ...editForm, purchaseCost: e.target.value })}
                    />
                  </label>
                </div>
              </div>

              <div className="inv-modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setEditModalOpen(false)}
                  disabled={editBusy}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-gold"
                  disabled={editBusy}
                >
                  {editBusy ? "Updating..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 🗑️ DELETE MATERIAL CONFIRMATION MODAL                         */}
      {/* ============================================================== */}
      {deleteModalOpen && itemToDelete && (
        <div className="inv-modal-overlay" onClick={() => !deleteBusy && setDeleteModalOpen(false)}>
          <div className="inv-modal-card delete-card" onClick={(e) => e.stopPropagation()}>
            <div className="inv-modal-header delete-header">
              <div className="inv-modal-title">
                <div className="modal-title-icon danger">
                  <Trash2 size={20} />
                </div>
                <div>
                  <h3>Delete Raw Material</h3>
                  <p>Permanently remove this material from inventory</p>
                </div>
              </div>
              <button
                type="button"
                className="inv-modal-close"
                onClick={() => setDeleteModalOpen(false)}
                disabled={deleteBusy}
              >
                <X size={18} />
              </button>
            </div>

            <div className="inv-delete-body">
              <p>
                Are you sure you want to delete <strong>"{itemToDelete.name}"</strong>?
              </p>
              <div className="delete-info-snapshot">
                <div><strong>Category:</strong> {itemToDelete.materialType}</div>
                {itemToDelete.company && <div><strong>Brand:</strong> {itemToDelete.company}</div>}
                <div><strong>Active Stock:</strong> {itemToDelete.remainingQuantity || 0} {itemToDelete.unit}</div>
              </div>
              <p className="delete-warning-text">
                ⚠️ This will permanently remove this material and its entire purchase & usage history from the workshop database.
              </p>
            </div>

            <div className="inv-modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setDeleteModalOpen(false)}
                disabled={deleteBusy}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger-delete"
                onClick={handleDeleteConfirm}
                disabled={deleteBusy}
              >
                {deleteBusy ? "Deleting..." : "Yes, Delete Material"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
