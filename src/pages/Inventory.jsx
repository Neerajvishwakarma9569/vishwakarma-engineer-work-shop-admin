import React, { useEffect, useState } from "react";
import {
  Boxes,
  Plus,
  ArrowDownRight,
  Truck,
  Building,
  CheckCircle2,
  AlertCircle,
  Package,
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
  const [busyRecordId, setBusyRecordId] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadInventory = async () => {
    try {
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
      setNotice("Material purchase and stock added to inventory.");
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

  const formatMoney = (amount) =>
    `₹${Number(amount || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

  return (
    <main className="inventory-page container section">
      <div className="page-heading">
        <span className="eyebrow">RAW MATERIAL LOGISTICS</span>
        <h1>Material Inventory</h1>
        <p>Purchase raw iron, pipes, steel sheets, paints and track usage per fabrication project.</p>
      </div>

      <section className="inventory-summary-grid">
        <div className="inv-stat-card">
          <span className="stat-label">Materials Tracked</span>
          <strong className="stat-value">{summary.materials}</strong>
          <small>Distinct raw supplies</small>
        </div>
        <div className="inv-stat-card">
          <span className="stat-label">Purchased Stock</span>
          <strong className="stat-value">{summary.purchasedQuantity}</strong>
          <small>Total units procured</small>
        </div>
        <div className="inv-stat-card">
          <span className="stat-label">Used in Production</span>
          <strong className="stat-value">{summary.usedQuantity}</strong>
          <small>Total units consumed</small>
        </div>
        <div className="inv-stat-card highlight">
          <span className="stat-label">Remaining In Workshop</span>
          <strong className="stat-value">{summary.remainingQuantity}</strong>
          <small>Available active stock</small>
        </div>
        <div className="inv-stat-card">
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

        <section className="inventory-list-panel">
          <h2>Workshop Raw Materials ({inventoryRecords.length})</h2>

          {loading ? (
            <p className="loading-state">Loading stock records...</p>
          ) : inventoryRecords.length === 0 ? (
            <div className="empty-state">
              <Boxes size={38} />
              <p>No material inventory recorded yet.</p>
            </div>
          ) : (
            <div className="material-stock-list">
              {inventoryRecords.map((item) => {
                const draft = usageDrafts[item._id] || {};
                const isLow = (item.remainingQuantity || 0) <= 5;

                return (
                  <article key={item._id} className="material-stock-card">
                    <header className="material-card-header">
                      <div>
                        <h3>{item.name}</h3>
                        <span className="mat-specs">
                          {item.company && <strong>{item.company} · </strong>}
                          {item.materialType} {item.sizeOrSpecification && `(${item.sizeOrSpecification})`}
                        </span>
                      </div>
                      <span className={`stock-level-pill ${isLow ? "low" : "ok"}`}>
                        Stock: {item.remainingQuantity || 0} {item.unit || ""}
                      </span>
                    </header>

                    <div className="material-card-metrics">
                      <div>
                        <small>Total Purchased:</small>
                        <span>{item.totalPurchasedQuantity || 0} {item.unit}</span>
                      </div>
                      <div>
                        <small>Total Consumed:</small>
                        <span>{item.totalUsedQuantity || 0} {item.unit}</span>
                      </div>
                      <div>
                        <small>Remaining:</small>
                        <strong>{item.remainingQuantity || 0} {item.unit}</strong>
                      </div>
                      <div>
                        <small>Supplier:</small>
                        <span>{item.supplier || "Local Hardware"}</span>
                      </div>
                    </div>

                    <form
                      className="log-usage-form"
                      onSubmit={(e) => handleUsageSubmit(item, e)}
                    >
                      <span className="log-usage-title">
                        <ArrowDownRight size={14} /> Log Material Usage
                      </span>
                      <div className="log-usage-fields">
                        <input
                          type="number"
                          step="any"
                          min="0.1"
                          max={item.remainingQuantity}
                          placeholder={`Qty used (${item.unit})`}
                          value={draft.quantity || ""}
                          onChange={(e) => updateUsageDraft(item._id, "quantity", e.target.value)}
                        />
                        <input
                          type="text"
                          placeholder="Project / Gate / Customer"
                          value={draft.usedFor || ""}
                          onChange={(e) => updateUsageDraft(item._id, "usedFor", e.target.value)}
                        />
                        <button
                          type="submit"
                          className="btn btn-dark btn-sm"
                          disabled={busyRecordId === item._id}
                        >
                          Deduct Stock
                        </button>
                      </div>
                    </form>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
