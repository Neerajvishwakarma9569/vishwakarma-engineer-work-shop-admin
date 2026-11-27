import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ImagePlus,
  IndianRupee,
  MapPin,
  Phone,
  QrCode,
  Search,
  Users,
  CheckCircle2,
  AlertCircle,
  Calendar,
  CreditCard,
  Trash2,
} from "lucide-react";
import api from "../services/api";
import { triggerWorkerSync } from "../utils/syncUtils";
import "./Css/AdminWorkers.css";

const currentMonth = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
};

const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

const money = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount || 0);

const dateLabel = (value) =>
  new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00.000Z`));

const balanceLabel = (amount) => {
  if (amount === null || amount === undefined) return "Salary not set";
  if (amount < 0) return `Advance ${money(Math.abs(amount))}`;
  if (amount === 0) return "Settled";
  return money(amount);
};

export default function AdminWorkers() {
  const [month, setMonth] = useState(currentMonth());
  const [query, setQuery] = useState("");
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [methods, setMethods] = useState({});
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/workers", { params: { month } });
      setReport(data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not load worker details.");
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const workers = useMemo(() => {
    const records = report?.workers || [];
    const search = query.trim().toLowerCase();
    if (!search) return records;
    return records.filter((worker) =>
      [
        worker.name,
        worker.phone,
        worker.alternatePhone,
        worker.loginEmail,
        worker.jobTitle,
        worker.emergencyContactName,
        worker.emergencyContactPhone,
        worker.upiId,
      ].some((value) => value?.toLowerCase().includes(search))
    );
  }, [query, report]);

  const updateWorkerProfile = async (worker, event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    for (const field of ["profileImage", "upiQr"]) {
      const file = values.get(field);
      if (file?.size > 5 * 1024 * 1024) {
        setError("Each worker image must be 5 MB or smaller.");
        return;
      }
    }
    setBusy(`profile-${worker._id}`);
    setNotice("");
    setError("");
    try {
      const { data } = await api.patch(`/workers/${worker._id}/profile`, values);
      setNotice(data.message || `Details saved for ${worker.name}.`);
      await loadRecords();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not save worker details.");
    } finally {
      setBusy("");
    }
  };

  const recordPayment = async (worker, event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setBusy(`payment-${worker._id}`);
    setNotice("");
    setError("");
    try {
      const { data } = await api.post(`/workers/${worker._id}/payments`, {
        month,
        amount: Number(values.get("amount")),
        paidAt: values.get("paidAt"),
        method: values.get("method"),
        referenceId: values.get("referenceId"),
        note: values.get("note"),
      });
      form.reset();
      setNotice(data.message || `Payment recorded for ${worker.name}.`);
      triggerWorkerSync();
      await loadRecords();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not record worker payment.");
    } finally {
      setBusy("");
    }
  };

  const removeWorker = async (worker) => {
    const confirmed = window.confirm(
      `Permanently delete ${worker.name} and all attendance, salary, and payment history? This cannot be undone.`
    );
    if (!confirmed) return;
    setBusy(`delete-${worker._id}`);
    setNotice("");
    setError("");
    try {
      await api.delete(`/workers/${worker._id}`);
      setNotice(`${worker.name} and their records were deleted.`);
      await loadRecords();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not delete worker records.");
    } finally {
      setBusy("");
    }
  };

  return (
    <main className="admin-worker-page container section">
      <div className="page-heading">
        <span className="eyebrow">STAFF DIRECTORY & AUDIT</span>
        <h1>Staff Directory & Payments</h1>
        <p>Worker contact profiles, UPI QR codes, salary payouts, and monthly payment history.</p>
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

      <div className="admin-worker-toolbar">
        <div className="admin-worker-count">
          <Users size={20} />
          <span>{report?.summary?.workers ?? 0} Workers Registered</span>
        </div>

        <label className="admin-worker-month">
          Payroll Month:
          <input
            type="month"
            max={currentMonth()}
            value={month}
            onChange={(event) => {
              if (event.target.value) setMonth(event.target.value);
            }}
          />
        </label>

        <div className="admin-worker-search">
          <Search size={16} />
          <input
            type="search"
            placeholder="Search by name, phone, email, UPI ID..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      </div>

      <div className="admin-worker-payment-note">
        <p>💡 Cash and UPI bank transfers happen directly. Record payments here to maintain accurate payroll slips.</p>
      </div>

      {loading ? (
        <p className="loading-state">Loading staff directory...</p>
      ) : workers.length === 0 ? (
        <div className="empty-state">
          <Users size={38} />
          <p>{report?.workers?.length ? "No workers match your search." : "No workers found in database."}</p>
        </div>
      ) : (
        <div className="admin-worker-grid">
          {workers.map((worker) => {
            const method = methods[worker._id] || "cash";
            return (
              <article className="admin-worker-card" key={worker._id}>
                <header className="admin-worker-card-header">
                  <div className="admin-worker-avatar">
                    {worker.profileImageUrl ? (
                      <img src={worker.profileImageUrl} alt={`${worker.name} profile`} />
                    ) : (
                      <Users size={24} />
                    )}
                  </div>
                  <div className="admin-worker-identity">
                    <h2>{worker.name}</h2>
                    <p>{worker.jobTitle}</p>
                    <span>{worker.loginEmail || "No worker portal account"}</span>
                  </div>
                </header>

                <div className="admin-worker-contact">
                  <p><Phone size={15} /><a href={`tel:${worker.phone}`}>{worker.phone}</a></p>
                  {worker.alternatePhone && (
                    <p><Phone size={15} /><a href={`tel:${worker.alternatePhone}`}>{worker.alternatePhone} (alt)</a></p>
                  )}
                  {worker.address && <p><MapPin size={15} /><span>{worker.address}</span></p>}
                  {(worker.emergencyContactName || worker.emergencyContactPhone) && (
                    <p>
                      <Phone size={15} />
                      <span>
                        Emergency: {worker.emergencyContactName || "Contact"}
                        {worker.emergencyContactPhone && ` · ${worker.emergencyContactPhone}`}
                      </span>
                    </p>
                  )}
                  {worker.upiId && <p><IndianRupee size={15} /><span>UPI ID: {worker.upiId}</span></p>}
                </div>

                <div className="admin-worker-money">
                  <div>
                    <span>Fixed Salary</span>
                    <strong>{worker.summary.salaryConfigured ? money(worker.summary.earned) : "Not set"}</strong>
                  </div>
                  <div>
                    <span>Paid in {month}</span>
                    <strong>{money(worker.summary.paid)}</strong>
                  </div>
                  <div>
                    <span>Remaining</span>
                    <strong>{balanceLabel(worker.summary.balance)}</strong>
                  </div>
                </div>

                <details className="admin-worker-details-accordion">
                  <summary>
                    Monthly Attendance Records ({worker.summary.presentDays}P · {worker.summary.halfDays}H · {worker.summary.absentDays}A)
                  </summary>
                  {worker.attendance.length ? (
                    <ul className="admin-worker-attendance-list">
                      {worker.attendance.map((record) => (
                        <li key={record._id}>
                          <span>{dateLabel(record.workDate)}</span>
                          <b className={`status-pill status-${record.status}`}>{record.status}</b>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="no-attendance">No attendance days recorded for {month}.</p>
                  )}
                </details>

                <div className="admin-worker-media">
                  {worker.upiQrUrl ? (
                    <div className="admin-worker-qr-preview">
                      <img src={worker.upiQrUrl} alt={`${worker.name} UPI QR`} />
                      <small>Saved UPI QR</small>
                    </div>
                  ) : (
                    <div className="admin-worker-no-qr">
                      <QrCode size={25} />
                      <span>No UPI QR Uploaded</span>
                    </div>
                  )}
                </div>

                <details className="admin-worker-details-accordion">
                  <summary><ImagePlus size={14} /> Edit Worker Profile & Photos</summary>
                  <form
                    className="admin-worker-edit-form"
                    onSubmit={(event) => updateWorkerProfile(worker, event)}
                  >
                    <div className="two-fields">
                      <label>
                        Worker Name
                        <input
                          type="text"
                          name="name"
                          defaultValue={worker.name || ""}
                          placeholder="Worker name"
                          required
                        />
                      </label>
                      <label>
                        Job Title / Designation
                        <input
                          type="text"
                          name="jobTitle"
                          defaultValue={worker.jobTitle || ""}
                          placeholder="e.g. Master Welder, Fabrication Expert"
                          required
                        />
                      </label>
                    </div>

                    <div className="two-fields">
                      <label>
                        Phone Number
                        <input
                          type="tel"
                          name="phone"
                          defaultValue={worker.phone || ""}
                          placeholder="Phone number"
                          required
                        />
                      </label>
                      <label>
                        Account Email
                        <input
                          type="email"
                          name="email"
                          defaultValue={worker.loginEmail || ""}
                          placeholder="worker@workshop.com"
                        />
                      </label>
                    </div>

                    <label>
                      Profile Photo (Max 5MB)
                      <input type="file" name="profileImage" accept="image/*" />
                    </label>
                    <label>
                      UPI QR Code Image (Max 5MB)
                      <input type="file" name="upiQr" accept="image/*" />
                    </label>
                    <label>
                      UPI ID
                      <input type="text" name="upiId" defaultValue={worker.upiId || ""} placeholder="e.g. name@upi" />
                    </label>
                    <label>
                      Address
                      <textarea name="address" defaultValue={worker.address || ""} rows={2} />
                    </label>
                    <button
                      className="btn btn-dark btn-sm"
                      type="submit"
                      disabled={busy === `profile-${worker._id}`}
                    >
                      {busy === `profile-${worker._id}` ? "Saving..." : "Save Worker Information"}
                    </button>
                  </form>
                </details>

                <details className="admin-worker-details-accordion" open={worker.summary.balance > 0}>
                  <summary><CreditCard size={14} /> Record Salary Payout</summary>
                  <form
                    className="admin-worker-payment-form"
                    onSubmit={(event) => recordPayment(worker, event)}
                  >
                    <div className="two-fields">
                      <label>
                        Amount (₹) *
                        <input
                          type="number"
                          name="amount"
                          min="1"
                          required
                          defaultValue={worker.summary.balance > 0 ? worker.summary.balance : ""}
                          placeholder="e.g. 5000"
                        />
                      </label>
                      <label>
                        Payment Date *
                        <input type="date" name="paidAt" defaultValue={today()} required />
                      </label>
                    </div>

                    <div className="two-fields">
                      <label>
                        Payment Method *
                        <select
                          name="method"
                          value={method}
                          onChange={(e) =>
                            setMethods({ ...methods, [worker._id]: e.target.value })
                          }
                        >
                          <option value="cash">Cash</option>
                          <option value="upi">UPI</option>
                          <option value="bank-transfer">Bank Transfer</option>
                        </select>
                      </label>

                      <label>
                        Reference / UTR ID {method !== "cash" && "*"}
                        <input
                          type="text"
                          name="referenceId"
                          required={method !== "cash"}
                          placeholder={method === "cash" ? "Optional receipt #" : "UTR / Txn ID"}
                        />
                      </label>
                    </div>

                    <label>
                      Payment Note
                      <input type="text" name="note" placeholder="e.g. Advance or settlement" />
                    </label>

                    <button
                      className="btn btn-gold btn-sm"
                      type="submit"
                      disabled={busy === `payment-${worker._id}`}
                    >
                      {busy === `payment-${worker._id}` ? "Recording..." : "Record Payment"}
                    </button>
                  </form>

                  {worker.payments.length > 0 && (
                    <div className="payment-history-block">
                      <h5>Payment History ({month}):</h5>
                      <ul className="admin-worker-payment-history">
                        {worker.payments.map((p) => (
                          <li key={p._id}>
                            <div>
                              <strong>{money(p.amount)}</strong>
                              <small> via {p.method} on {dateLabel(p.paidAt)}</small>
                              {p.referenceId && <small> · Ref: {p.referenceId}</small>}
                            </div>
                            {p.note && <span className="p-note">"{p.note}"</span>}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </details>

                <div className="admin-worker-footer">
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => removeWorker(worker)}
                    disabled={busy === `delete-${worker._id}`}
                  >
                    <Trash2 size={13} /> {busy === `delete-${worker._id}` ? "Deleting..." : "Delete Worker"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
