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
  AlertTriangle,
  Sparkles,
  TrendingUp,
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
      setNotice(`Material "${purchaseForm.name}" added to workshop stock.`);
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
      setNotice(`Material usage logged for ${record.name}.`);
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

  // Filter materials based on search query
  const filteredRecords = inventoryRecords.filter((rec) => {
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
      <div className="page-heading">
        <span className="eyebrow"><Sparkles size={13} /> RAW MATERIAL LOGISTICS</span>
        <h1>Material Inventory</h1>
        <p>Purchase raw iron, pipes, steel sheets, paints and track usage per fabrication project.</p>
      </div>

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
          <small>Available active stock</small>
        </div>
        <div className="inv-stat-card card-emerald">
          <span className="stat-label">Total Material Cost</span>
          <strong className="stat-value">{formatMoney(summary.purchaseCost)}</strong>
          <small>Purchases combined</small>
        </div>
      </section>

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

      <div className="inventory-layout">
        {/* Record New Purchase Form */}
        <section className="inventory-form-panel">
          <form className="form-card" onSubmit={handlePurchaseSubmit}>
            <h2><Plus size={20} /> Record Material Purchase</h2>

            <div className="two-fields">
              <label>
                Purchase Date *
                <input
                  type="date"
                  required
                  value={purchaseForm.date}
                  onChange={(e) => setPurchaseForm({ ...purchaseForm, date: e.target.value })}
                />
              </label>

              <label>
                Material Category
                <input
                  type="text"
                  placeholder="e.g. Mild Steel, Pipe, Paint"
                  value={purchaseForm.materialType}
                  onChange={(e) => setPurchaseForm({ ...purchaseForm, materialType: e.target.value })}
                />
              </label>
            </div>

            <label>
              Material Name *
              <input
                type="text"
                required
                placeholder="e.g. 1.5 inch Square Pipe 16 Gauge"
                value={purchaseForm.name}
                onChange={(e) => setPurchaseForm({ ...purchaseForm, name: e.target.value })}
              />
            </label>

            <div className="two-fields">
              <label>
                Brand / Manufacturer
                <input
                  type="text"
                  placeholder="e.g. Jindal, Tata Steel, Asian Paints"
                  value={purchaseForm.company}
                  onChange={(e) => setPurchaseForm({ ...purchaseForm, company: e.target.value })}
                />
              </label>

              <label>
                Dimensions / Specification
                <input
                  type="text"
                  placeholder="e.g. 20ft length, 2mm wall"
                  value={purchaseForm.sizeOrSpecification}
                  onChange={(e) =>
                    setPurchaseForm({ ...purchaseForm, sizeOrSpecification: e.target.value })
                  }
                />
              </label>
            </div>

            <div className="three-fields">
              <label>
                Unit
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

              <label>
                Quantity *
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

              <label>
                Unit Cost (₹) *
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
            </div>

            <div className="two-fields">
              <label>
                Supplier / Vendor
                <input
                  type="text"
                  placeholder="Steel hardware store name"
                  value={purchaseForm.supplier}
                  onChange={(e) => setPurchaseForm({ ...purchaseForm, supplier: e.target.value })}
                />
              </label>

              <label>
                Invoice / Bill Number
                <input
                  type="text"
                  placeholder="e.g. INV-2026-44"
                  value={purchaseForm.invoiceOrBill}
                  onChange={(e) => setPurchaseForm({ ...purchaseForm, invoiceOrBill: e.target.value })}
                />
              </label>
            </div>

            <label>
              Purchase Note
              <textarea
                rows={2}
                placeholder="Warehouse rack location, batch number..."
                value={purchaseForm.note}
                onChange={(e) => setPurchaseForm({ ...purchaseForm, note: e.target.value })}
              />
            </label>

            <button type="submit" className="btn btn-gold full" disabled={busy}>
              {busy ? "Saving Purchase..." : "Add to Stock Inventory"}
            </button>
          </form>
        </section>

        {/* Workshop Raw Materials Table Section */}
        <section className="inventory-list-panel">
          <div className="inventory-list-header">
            <div>
              <h2>Workshop Raw Materials ({filteredRecords.length})</h2>
              <span className="list-subtitle">Manage, update stock levels, log usage, or delete supplies</span>
            </div>

            <div className="inventory-toolbar-actions">
              <div className="inv-search-bar">
                <Search size={15} />
                <input
                  type="text"
                  placeholder="Search name, brand, type..."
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
            <p className="loading-state">Loading stock records...</p>
          ) : filteredRecords.length === 0 ? (
            <div className="empty-state">
              <Boxes size={38} />
              <p>
                {searchQuery
                  ? "No matching materials found for your search."
                  : "No material inventory recorded yet."}
              </p>
            </div>
          ) : (
            <div className="inventory-table-container">
              <table className="inventory-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Material & Specification</th>
                    <th>Category</th>
                    <th>Purchased</th>
                    <th>Consumed</th>
                    <th>Remaining Stock</th>
                    <th>Total Cost</th>
                    <th>Log Usage</th>
                    <th className="th-actions">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRecords.map((item, idx) => {
                    const draft = usageDrafts[item._id] || {};
                    const isOut = (item.remainingQuantity || 0) <= 0;
                    const isLow = !isOut && (item.remainingQuantity || 0) <= 5;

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
                            {item.remainingQuantity || 0} {item.unit}
                            {isOut ? " (Out)" : isLow ? " (Low)" : ""}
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
                              max={item.remainingQuantity}
                              placeholder={`Qty (${item.unit})`}
                              value={draft.quantity || ""}
                              onChange={(e) => updateUsageDraft(item._id, "quantity", e.target.value)}
                            />
                            <input
                              type="text"
                              placeholder="Project / Gate"
                              value={draft.usedFor || ""}
                              onChange={(e) => updateUsageDraft(item._id, "usedFor", e.target.value)}
                            />
                            <button
                              type="submit"
                              className="btn-table-deduct"
                              disabled={busyRecordId === item._id || isOut}
                              title="Deduct from active stock"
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
      </div>

      {/* ============================================================== */}
      {/* ✏️ EDIT MATERIAL MODAL (INSTANT STOCK & DETAIL UPDATE)        */}
      {/* ============================================================== */}
      {editModalOpen && editItem && (
        <div className="inv-modal-overlay" onClick={() => !editBusy && setEditModalOpen(false)}>
          <div className="inv-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="inv-modal-header">
              <div className="inv-modal-title">
                <Pencil size={18} className="modal-title-icon edit" />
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
                    <small>Directly set how much stock is physically present in the workshop.</small>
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
                <Trash2 size={20} className="modal-title-icon danger" />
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
                ⚠️ This will permanently remove this material and its entire purchase & usage history from the database.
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
