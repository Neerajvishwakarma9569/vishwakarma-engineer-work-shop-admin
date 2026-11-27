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
} from "lucide-react";
import api from "../services/api";
import "./Css/OfflineSales.css";

const blankOffline = {
  saleDate: new Date().toISOString().slice(0, 10),
  productName: "",
  customerName: "",
  phone: "",
  secondaryPhone: "",
  customerEmail: "",
  customerAddress: "",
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
  const [form, setForm] = useState(blankOffline);
  const [materials, setMaterials] = useState([
    { name: "", quantity: "", unit: "", cost: "" },
  ]);
  const [paymentDrafts, setPaymentDrafts] = useState({});
  const [paymentBusyId, setPaymentBusyId] = useState("");
  const [deleteBusyId, setDeleteBusyId] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadOfflineSales = async () => {
    try {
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
      setError(err.response?.data?.message || "Failed to load offline client sales records.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOfflineSales();
  }, []);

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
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
      setNotice("Offline client sale and payment details saved successfully.");
      loadOfflineSales();
    } catch (err) {
      setError(err.response?.data?.message || "Could not save offline sale.");
    } finally {
      setBusy(false);
    }
  };

  const handleRecordPayment = async (record, e) => {
    e.preventDefault();
    setError("");
    setNotice("");
    setPaymentBusyId(record._id);
    try {
      const amount = Number(paymentDrafts[record._id] ?? record.balanceDue);
      const { data } = await api.post(`/offline-earnings/${record._id}/payments`, {
        amount,
      });
      setNotice(data.message || "Client payment successfully recorded.");
      setPaymentDrafts((prev) => {
        const next = { ...prev };
        delete next[record._id];
        return next;
      });
      loadOfflineSales();
    } catch (err) {
      setError(err.response?.data?.message || "Could not record payment.");
    } finally {
      setPaymentBusyId("");
    }
  };

  const handleDeleteRecord = async (record) => {
    const isPaid = record.paymentStatus === "paid";
    if (
      !window.confirm(
        isPaid
          ? `Delete ${record.customerName || "this client"}'s fully settled record?`
          : "Delete this offline sale record?"
      )
    )
      return;

    setError("");
    setNotice("");
    setDeleteBusyId(record._id);
    try {
      const { data } = await api.delete(`/offline-earnings/${record._id}`);
      setNotice(data.message || "Offline sale record deleted.");
      loadOfflineSales();
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete record.");
    } finally {
      setDeleteBusyId("");
    }
  };

  const formatMoney = (amount) =>
    `₹${Number(amount || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

  return (
    <main className="offline-sales-page container section">
      <div className="page-heading">
        <span className="eyebrow">WORKSHOP CLIENT CONTRACTS</span>
        <h1>Offline Client Sales</h1>
        <p>Record direct client fabrication orders, material costs, cash receipts, and balance due.</p>
      </div>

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
        <div className={`summary-stat-card ${summary.profit < 0 ? "loss" : "profit"}`}>
          <span className="stat-label">{summary.profit < 0 ? "Net Loss" : "Net Profit"}</span>
          <strong className="stat-value">{formatMoney(Math.abs(summary.profit))}</strong>
          <small>Collected minus total costs</small>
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

      <div className="offline-layout">
        <section className="offline-form-panel">
          <form className="form-card" onSubmit={handleSubmit}>
            <h2><IndianRupee size={20} /> Record New Client Sale</h2>

            <div className="two-fields">
              <label>
                Sale Date *
                <input
                  type="date"
                  required
                  value={form.saleDate}
                  onChange={(e) => setForm({ ...form, saleDate: e.target.value })}
                />
              </label>

              <label>
                Quantity
                <input
                  type="number"
                  min="1"
                  required
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                />
              </label>
            </div>

            <label>
              Fabricated Product / Project *
              <input
                type="text"
                required
                placeholder="e.g. 14ft Double Gate with Spear Tops"
                value={form.productName}
                onChange={(e) => setForm({ ...form, productName: e.target.value })}
              />
            </label>

            <div className="two-fields">
              <label>
                Customer Name *
                <input
                  type="text"
                  required
                  placeholder="Client full name"
                  value={form.customerName}
                  onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                />
              </label>

              <label>
                Phone Number *
                <input
                  type="tel"
                  required
                  placeholder="Primary mobile"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </label>
            </div>

            <div className="two-fields">
              <label>
                Secondary Phone
                <input
                  type="tel"
                  placeholder="Alternate contact"
                  value={form.secondaryPhone}
                  onChange={(e) => setForm({ ...form, secondaryPhone: e.target.value })}
                />
              </label>

              <label>
                Customer Email
                <input
                  type="email"
                  placeholder="email@example.com"
                  value={form.customerEmail}
                  onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
                />
              </label>
            </div>

            <label>
              Site Delivery / Workshop Address
              <textarea
                rows={2}
                placeholder="Installation address or site location..."
                value={form.customerAddress}
                onChange={(e) => setForm({ ...form, customerAddress: e.target.value })}
              />
            </label>

            <div className="material-breakdown-section">
              <div className="material-breakdown-header">
                <h4>Raw Materials Used</h4>
                <button type="button" className="btn btn-outline btn-sm" onClick={addMaterialRow}>
                  <Plus size={13} /> Add Material Row
                </button>
              </div>

              {materials.map((m, idx) => (
                <div key={idx} className="material-row">
                  <input
                    type="text"
                    placeholder="Material (e.g. MS Square Pipe)"
                    value={m.name}
                    onChange={(e) => updateMaterial(idx, "name", e.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="Qty"
                    style={{ width: "70px" }}
                    value={m.quantity}
                    onChange={(e) => updateMaterial(idx, "quantity", e.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="Unit (kg/pcs)"
                    style={{ width: "90px" }}
                    value={m.unit}
                    onChange={(e) => updateMaterial(idx, "unit", e.target.value)}
                  />
                  <input
                    type="number"
                    placeholder="Cost (₹)"
                    style={{ width: "90px" }}
                    value={m.cost}
                    onChange={(e) => updateMaterial(idx, "cost", e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn-remove-mat"
                    onClick={() => removeMaterialRow(idx)}
                    title="Remove item"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}

              <div className="material-total-preview">
                <span>Materials Subtotal:</span>
                <strong>{formatMoney(materialCostPreview)}</strong>
              </div>
            </div>

            <div className="two-fields">
              <label>
                Labour Cost (₹)
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={form.labourCost}
                  onChange={(e) => setForm({ ...form, labourCost: e.target.value })}
                />
              </label>

              <label>
                Other Costs / Transport (₹)
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={form.otherCost}
                  onChange={(e) => setForm({ ...form, otherCost: e.target.value })}
                />
              </label>
            </div>

            <div className="two-fields">
              <label>
                Total Agreement Sale Amount (₹) *
                <input
                  type="number"
                  required
                  min="0"
                  placeholder="Total price agreed"
                  value={form.saleAmount}
                  onChange={(e) => setForm({ ...form, saleAmount: e.target.value })}
                />
              </label>

              <label>
                Advance Paid (₹)
                <input
                  type="number"
                  min="0"
                  placeholder="Cash or UPI advance"
                  value={form.advancePaid}
                  onChange={(e) => setForm({ ...form, advancePaid: e.target.value })}
                />
              </label>
            </div>

            <div className="balance-calc-preview">
              <span>Balance Due from Client:</span>
              <strong>{formatMoney(balancePreview)}</strong>
            </div>

            <label>
              Special Notes / Delivery Terms
              <textarea
                rows={2}
                placeholder="e.g. Balance payable on gate installation."
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
              />
            </label>

            <button type="submit" className="btn btn-gold full" disabled={busy}>
              {busy ? "Saving Sale Record..." : "Record Offline Sale"}
            </button>
          </form>
        </section>

        <section className="offline-list-panel">
          <h2>Recorded Client Projects ({offlineRecords.length})</h2>

          {loading ? (
            <p className="loading-state">Loading offline records...</p>
          ) : offlineRecords.length === 0 ? (
            <div className="empty-state">
              <IndianRupee size={38} />
              <p>No offline client records registered yet.</p>
            </div>
          ) : (
            <div className="offline-records-list">
              {offlineRecords.map((r) => {
                const draft = paymentDrafts[r._id] ?? r.balanceDue;
                const isPaid = r.balanceDue <= 0 || r.paymentStatus === "paid";

                return (
                  <article key={r._id} className="offline-record-card">
                    <header className="record-card-header">
                      <div>
                        <h3>{r.productName}</h3>
                        <span className="record-customer">
                          <strong>{r.customerName}</strong> · 📞 {r.phone}
                        </span>
                      </div>
                      <span className={`status-badge ${isPaid ? "payment-paid" : "payment-pending"}`}>
                        {isPaid ? "Settled / Fully Paid" : `Due: ${formatMoney(r.balanceDue)}`}
                      </span>
                    </header>

                    <div className="record-card-body">
                      <div className="record-financials">
                        <div>
                          <small>Sale Amount:</small>
                          <strong>{formatMoney(r.saleAmount)}</strong>
                        </div>
                        <div>
                          <small>Total Cost:</small>
                          <span>{formatMoney(r.totalCost)}</span>
                        </div>
                        <div>
                          <small>Advance Received:</small>
                          <span>{formatMoney(r.advancePaid)}</span>
                        </div>
                        <div>
                          <small>Balance Due:</small>
                          <strong style={{ color: r.balanceDue > 0 ? "#b91c1c" : "#15803d" }}>
                            {formatMoney(r.balanceDue)}
                          </strong>
                        </div>
                      </div>

                      {r.customerAddress && (
                        <p className="record-addr">📍 {r.customerAddress}</p>
                      )}

                      {r.note && <p className="record-note">📝 {r.note}</p>}
                    </div>

                    <footer className="record-card-footer">
                      {!isPaid && (
                        <form
                          className="payment-collection-form"
                          onSubmit={(e) => handleRecordPayment(r, e)}
                        >
                          <label>
                            Receive Payment:
                            <input
                              type="number"
                              min="1"
                              max={r.balanceDue}
                              value={draft}
                              onChange={(e) =>
                                setPaymentDrafts({
                                  ...paymentDrafts,
                                  [r._id]: e.target.value,
                                })
                              }
                            />
                          </label>
                          <button
                            type="submit"
                            className="btn btn-dark btn-sm"
                            disabled={paymentBusyId === r._id}
                          >
                            <DollarSign size={13} /> Collect
                          </button>
                        </form>
                      )}

                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDeleteRecord(r)}
                        disabled={deleteBusyId === r._id}
                        title="Delete offline record"
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    </footer>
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
