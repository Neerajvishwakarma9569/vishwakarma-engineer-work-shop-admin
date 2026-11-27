import React, { useCallback, useEffect, useState } from "react";
import {
  CalendarCheck,
  IndianRupee,
  Save,
  Trash2,
  UserPlus,
  Users,
  CheckCircle2,
  AlertCircle,
  Clock,
  ArrowRight,
  CalendarDays,
  X,
  Check,
  Percent,
  TrendingUp,
} from "lucide-react";
import { Link } from "react-router-dom";
import api from "../services/api";
import {
  generateMonthCalendar,
  formatMonthDisplay,
  getSelectableMonths,
} from "../utils/attendanceUtils";
import { triggerWorkerSync } from "../utils/syncUtils";
import { useLanguage } from "../context/LanguageContext";
import "./Css/WorkerManagement.css";

const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

const lastDayOfMonth = (month) => {
  const [year, monthNumber] = month.split("-").map(Number);
  return String(new Date(year, monthNumber, 0).getDate()).padStart(2, "0");
};

const money = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount || 0);

const dateLabel = (value) => {
  if (!value) return "";
  const [year, month, day] = value.split("-").map(Number);
  const dateObj = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(dateObj);
};

const blankWorker = {
  name: "",
  phone: "",
  address: "",
  alternatePhone: "",
  emergencyContactName: "",
  emergencyContactPhone: "",
  upiId: "",
  jobTitle: "",
  monthlySalary: "",
  email: "",
  password: "",
};

export default function WorkerManagement() {
  const { lang, t } = useLanguage();

  const balanceLabel = (balance) => {
    if (balance === null || balance === undefined) return t("Salary not set", "वेतन निर्धारित नहीं");
    if (balance < 0) return `${t("Advance", "अग्रिम")} ${money(Math.abs(balance))}`;
    if (balance === 0) return t("Settled", "सब चुकता");
    return money(balance);
  };

  const attendanceLabels = {
    present: t("Present", "उपस्थित"),
    absent: t("Absent", "अनुपस्थित"),
    "half-day": t("Half-day", "आधा दिन"),
  };

  const initialDate = today();
  const [month, setMonth] = useState(initialDate.slice(0, 7));
  const [attendanceDate, setAttendanceDate] = useState(initialDate);
  const [report, setReport] = useState(null);
  const [workerForm, setWorkerForm] = useState(blankWorker);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // Monthly Attendance Sheet Modal State
  const [modalWorker, setModalWorker] = useState(null);
  const [modalMonth, setModalMonth] = useState(initialDate.slice(0, 7));
  const [modalSheetData, setModalSheetData] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);

  // Direct Payment Modal State
  const [paymentModalWorker, setPaymentModalWorker] = useState(null);
  const [payMethod, setPayMethod] = useState("cash");

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/workers", {
        params: { month, date: attendanceDate },
      });
      setReport(data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not load worker records.");
    } finally {
      setLoading(false);
    }
  }, [month, attendanceDate]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const updateMonth = (value) => {
    if (!value) return;
    setMonth(value);
    setAttendanceDate(value === today().slice(0, 7) ? today() : `${value}-01`);
  };

  // Instant 1-click attendance marking for the currently selected date
  const quickMarkAttendance = async (worker, status) => {
    setBusy(`att-${worker._id}`);
    setError("");

    // Optimistically update the UI immediately
    setReport((prevReport) => {
      if (!prevReport) return prevReport;
      const updatedWorkers = prevReport.workers.map((w) => {
        if (w._id !== worker._id) return w;
        const oldAttendance = w.attendance || [];
        const existingRecordIndex = oldAttendance.findIndex(
          (r) => r.workDate === attendanceDate
        );
        let newAttendance;
        if (existingRecordIndex >= 0) {
          newAttendance = oldAttendance.map((r, idx) =>
            idx === existingRecordIndex ? { ...r, status } : r
          );
        } else {
          newAttendance = [...oldAttendance, { workDate: attendanceDate, status }];
        }
        return { ...w, attendance: newAttendance };
      });

      // Recalculate summary stats for today
      let present = 0;
      let halfDay = 0;
      let absent = 0;
      let unmarked = 0;
      for (const w of updatedWorkers) {
        const rec = w.attendance.find((r) => r.workDate === attendanceDate);
        if (!rec || !rec.status) unmarked += 1;
        else if (rec.status === "present") present += 1;
        else if (rec.status === "half-day") halfDay += 1;
        else if (rec.status === "absent") absent += 1;
      }

      return {
        ...prevReport,
        workers: updatedWorkers,
        summary: {
          ...prevReport.summary,
          present,
          halfDay,
          absent,
          unmarked,
        },
      };
    });

    try {
      await api.patch(`/workers/${worker._id}/attendance`, {
        workDate: attendanceDate,
        status,
      });
      triggerWorkerSync();
      setNotice(`✓ ${worker.name} marked as ${attendanceLabels[status] || status} immediately!`);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not save attendance.");
      // Rollback by refreshing from server
      await loadRecords();
    } finally {
      setBusy("");
    }
  };

  // Open the monthly attendance modal for a worker
  const openAttendanceModal = async (worker, selectedMonth) => {
    const targetMonth = selectedMonth || month;
    setModalWorker(worker);
    setModalMonth(targetMonth);
    setModalLoading(true);
    try {
      const { data } = await api.get(`/workers/${worker._id}/attendance-sheet`, {
        params: { month: targetMonth },
      });
      setModalSheetData(data);
    } catch (sheetError) {
      setError(sheetError.response?.data?.message || "Could not load attendance sheet.");
    } finally {
      setModalLoading(false);
    }
  };

  // Quick mark a specific date inside the modal
  const markDateInModal = async (dateStr, status) => {
    if (!modalWorker) return;
    setBusy(`modal-att-${dateStr}`);
    try {
      await api.patch(`/workers/${modalWorker._id}/attendance`, {
        workDate: dateStr,
        status,
      });
      triggerWorkerSync();
      // Refresh modal sheet
      const { data } = await api.get(`/workers/${modalWorker._id}/attendance-sheet`, {
        params: { month: modalMonth },
      });
      setModalSheetData(data);
      // Also refresh main list
      await loadRecords();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update attendance date.");
    } finally {
      setBusy("");
    }
  };

  const handleRecordPayment = async (event) => {
    event.preventDefault();
    if (!paymentModalWorker) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    setBusy("modal-payment");
    setNotice("");
    setError("");
    try {
      const { data } = await api.post(`/workers/${paymentModalWorker._id}/payments`, {
        month,
        amount: Number(values.get("amount")),
        paidAt: values.get("paidAt"),
        method: values.get("method"),
        referenceId: values.get("referenceId") || "",
        note: values.get("note") || "",
      });
      setPaymentModalWorker(null);
      setNotice(data.message || `Payment recorded for ${paymentModalWorker.name}.`);
      triggerWorkerSync();
      await loadRecords();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not record payment.");
    } finally {
      setBusy("");
    }
  };

  const createWorker = async (event) => {
    event.preventDefault();
    setBusy("create-worker");
    setNotice("");
    setError("");
    try {
      await api.post("/workers", {
        ...workerForm,
        monthlySalary: Number(workerForm.monthlySalary),
      });
      setWorkerForm(blankWorker);
      setNotice("Worker profile created successfully.");
      await loadRecords();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not create worker.");
    } finally {
      setBusy("");
    }
  };

  const createWorkerAccount = async (worker, event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setBusy(`account-${worker._id}`);
    setNotice("");
    setError("");
    try {
      const { data } = await api.post(`/workers/${worker._id}/account`, {
        email: values.get("email"),
        password: values.get("password"),
      });
      setNotice(data.message);
      await loadRecords();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not create worker login.");
    } finally {
      setBusy("");
    }
  };

  const updateSalary = async (worker, event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const monthlySalary = Number(new FormData(form).get("monthlySalary"));
    setBusy(`salary-${worker._id}`);
    setNotice("");
    setError("");
    try {
      const { data } = await api.patch(`/workers/${worker._id}/salary`, { monthlySalary });
      setNotice(data.message || `Monthly salary updated for ${worker.name}.`);
      triggerWorkerSync();
      await loadRecords();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not update monthly salary.");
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

  const summary = report?.summary || {
    workers: 0,
    present: 0,
    absent: 0,
    halfDay: 0,
    unmarked: 0,
    salaryUnsetWorkers: 0,
    earned: 0,
    paid: 0,
    balance: 0,
  };

  // Calendar for modal sheet
  const modalCalendar = modalSheetData
    ? generateMonthCalendar(modalMonth, modalSheetData.worker.attendance, lang)
    : null;

  return (
    <main className="worker-page container section">
      <div className="worker-panel-heading">
        <div className="page-heading">
          <span className="eyebrow">{t("STAFF AND PAYROLL", "कर्मचारी एवं हाजिरी")}</span>
          <h1>{t("Worker Management", "कर्मचारी प्रबंधन")}</h1>
          <p>{t("Instant daily attendance marking with complete monthly attendance sheets.", "दैनिक हाजिरी और मासिक उपस्थिति पत्रक।")}</p>
          <Link className="worker-directory-link" to="/staff">
            {t("Open Staff Directory & UPI QR →", "स्टाफ डायरेक्टरी और यूपीआई क्यूआर खोलें →")}
          </Link>
        </div>

        <div className="worker-period-controls">
          <label>
            {t("Payroll Month", "वेतन माह")}
            <input
              type="month"
              value={month}
              onChange={(event) => updateMonth(event.target.value)}
            />
          </label>
          <label>
            {t("Instant Attendance Date", "हाजिरी तारीख")}
            <input
              type="date"
              value={attendanceDate}
              min={`${month}-01`}
              max={`${month}-${lastDayOfMonth(month)}`}
              onChange={(event) => setAttendanceDate(event.target.value)}
            />
          </label>
        </div>
      </div>

      <div className="worker-attendance-legend" aria-label="Attendance status colors">
        <span><i className="status-present" /> {t("Present", "उपस्थित")}</span>
        <span><i className="status-half-day" /> {t("Half-day", "आधा दिन")}</span>
        <span><i className="status-absent" /> {t("Absent", "अनुपस्थित")}</span>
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

      <div className="worker-stats" aria-label="Monthly workforce summary">
        <div className="worker-stat">
          <Users size={19} />
          <span>{t("Total Workers", "कुल कर्मचारी")}</span>
          <strong>{summary.workers}</strong>
        </div>
        <div className="worker-stat">
          <CalendarCheck size={19} />
          <span>{t("Attendance Today", "आज की हाजिरी")} ({dateLabel(attendanceDate)})</span>
          <strong>{summary.present} {t("Present", "उपस्थित")} · {summary.halfDay} {t("Half", "आधा दिन")} · {summary.absent} {t("Absent", "अनुपस्थित")}</strong>
        </div>
        <div className="worker-stat">
          <IndianRupee size={19} />
          <span>{t("Total Salaries", "कुल वेतन")}</span>
          <strong>{money(summary.earned)}</strong>
        </div>
        <div className="worker-stat">
          <IndianRupee size={19} />
          <span>{t("Paid / Pending", "भुगतान / बाकी")}</span>
          <strong>{money(summary.paid)} / {balanceLabel(summary.balance)}</strong>
        </div>
      </div>

      <div className="worker-admin-layout">
        <form className="worker-create-form" onSubmit={createWorker}>
          <h3><UserPlus size={18} /> {t("Register New Worker", "नया कर्मचारी जोड़ें")}</h3>

          <label>
            Worker Name *
            <input
              type="text"
              required
              placeholder="e.g. Ramesh Kumar"
              value={workerForm.name}
              onChange={(e) => setWorkerForm({ ...workerForm, name: e.target.value })}
            />
          </label>

          <label>
            Phone Number *
            <input
              type="tel"
              required
              placeholder="10 digit mobile"
              value={workerForm.phone}
              onChange={(e) => setWorkerForm({ ...workerForm, phone: e.target.value })}
            />
          </label>

          <label>
            Job Title / Specialization *
            <input
              type="text"
              required
              placeholder="e.g. Master Welder, Grinder, Painter"
              value={workerForm.jobTitle}
              onChange={(e) => setWorkerForm({ ...workerForm, jobTitle: e.target.value })}
            />
          </label>

          <label>
            Monthly Fixed Salary (₹) *
            <input
              type="number"
              min="0"
              required
              placeholder="e.g. 18000"
              value={workerForm.monthlySalary}
              onChange={(e) => setWorkerForm({ ...workerForm, monthlySalary: e.target.value })}
            />
          </label>

          <label>
            Residential Address
            <textarea
              rows={2}
              placeholder="Village, town, landmark..."
              value={workerForm.address}
              onChange={(e) => setWorkerForm({ ...workerForm, address: e.target.value })}
            />
          </label>

          <label>
            Alternate Phone
            <input
              type="tel"
              value={workerForm.alternatePhone}
              onChange={(e) => setWorkerForm({ ...workerForm, alternatePhone: e.target.value })}
            />
          </label>

          <label>
            Emergency Contact Name
            <input
              type="text"
              value={workerForm.emergencyContactName}
              onChange={(e) => setWorkerForm({ ...workerForm, emergencyContactName: e.target.value })}
            />
          </label>

          <label>
            Emergency Contact Phone
            <input
              type="tel"
              value={workerForm.emergencyContactPhone}
              onChange={(e) => setWorkerForm({ ...workerForm, emergencyContactPhone: e.target.value })}
            />
          </label>

          <label>
            UPI ID
            <input
              type="text"
              placeholder="e.g. ramesh@okaxis"
              value={workerForm.upiId}
              onChange={(e) => setWorkerForm({ ...workerForm, upiId: e.target.value })}
            />
          </label>

          <div className="worker-portal-account-section">
            <span className="account-section-heading">Worker Dashboard Login (Optional)</span>
            <p className="account-section-desc">Provide login credentials now so the worker can log in and view their attendance & payments.</p>
            <label>
              Login Email
              <input
                type="email"
                placeholder="e.g. worker@example.com"
                value={workerForm.email}
                onChange={(e) => setWorkerForm({ ...workerForm, email: e.target.value })}
              />
            </label>
            <label>
              Login Password (min 6 characters)
              <input
                type="password"
                placeholder="At least 6 characters"
                value={workerForm.password}
                onChange={(e) => setWorkerForm({ ...workerForm, password: e.target.value })}
              />
            </label>
          </div>

          <button type="submit" className="btn btn-gold full" disabled={busy === "create-worker"}>
            {busy === "create-worker" ? "Saving..." : "Add Worker"}
          </button>
        </form>

        <section className="worker-records">
          <h3>Active Workers ({report?.workers?.length || 0})</h3>

          {loading ? (
            <p className="loading-state">Loading worker records...</p>
          ) : !report?.workers?.length ? (
            <div className="empty-state">
              <Users size={36} />
              <p>No workers registered yet. Use the form on the left to add one.</p>
            </div>
          ) : (
            report.workers.map((worker) => {
              const currentAttendance =
                worker.attendance?.find((r) => r.workDate === attendanceDate)?.status || "";

              return (
                <article key={worker._id} className="worker-record-card">
                  <header className="worker-card-header">
                    <div>
                      <div className="worker-card-title-row">
                        <h4
                          className="clickable-worker-name"
                          onClick={() => openAttendanceModal(worker, month)}
                          title="Click to view full monthly attendance table"
                        >
                          {worker.name}
                        </h4>
                        <button
                          type="button"
                          className="view-sheet-pill-btn"
                          onClick={() => openAttendanceModal(worker, month)}
                        >
                          <CalendarDays size={13} /> View Attendance Sheet
                        </button>
                      </div>
                      <span className="worker-role">
                        {worker.jobTitle} · 📞 {worker.phone}
                      </span>
                      {worker.loginEmail ? (
                        <span className="worker-portal-badge active">
                          Dashboard Login: {worker.loginEmail}
                        </span>
                      ) : (
                        <span className="worker-portal-badge inactive">
                          No portal account yet
                        </span>
                      )}
                    </div>

                    <div className="worker-salary-tag">
                      <span>
                        Salary:{" "}
                        <strong>
                          {worker.summary.salaryConfigured
                            ? money(worker.summary.earned)
                            : "Not set"}
                        </strong>
                      </span>
                      <small>Balance: {balanceLabel(worker.summary.balance)}</small>
                      {worker.summary.accuracyPercentage !== undefined && (
                        <span className="worker-accuracy-tag">
                          Accuracy: {worker.summary.accuracyPercentage}%
                        </span>
                      )}
                    </div>
                  </header>

                  {/* 1-Click Instant Attendance Action Strip */}
                  <div className="worker-actions-strip">
                    <div className="instant-att-box">
                      <span className="instant-att-label">
                        Mark for {dateLabel(attendanceDate)}:
                      </span>
                      <div className="instant-att-group">
                        <button
                          type="button"
                          className={`att-pill pill-present ${
                            currentAttendance === "present" ? "active" : ""
                          }`}
                          onClick={() => quickMarkAttendance(worker, "present")}
                          disabled={busy === `att-${worker._id}`}
                          title="Click to mark Present immediately"
                        >
                          <CheckCircle2 size={13} /> Present (P)
                        </button>
                        <button
                          type="button"
                          className={`att-pill pill-half-day ${
                            currentAttendance === "half-day" ? "active" : ""
                          }`}
                          onClick={() => quickMarkAttendance(worker, "half-day")}
                          disabled={busy === `att-${worker._id}`}
                          title="Click to mark Half-Day immediately"
                        >
                          <Clock size={13} /> Half-Day (H)
                        </button>
                        <button
                          type="button"
                          className={`att-pill pill-absent ${
                            currentAttendance === "absent" ? "active" : ""
                          }`}
                          onClick={() => quickMarkAttendance(worker, "absent")}
                          disabled={busy === `att-${worker._id}`}
                          title="Click to mark Absent immediately"
                        >
                          <AlertCircle size={13} /> Absent (A)
                        </button>
                      </div>
                    </div>

                    <form
                      className="salary-update-form"
                      onSubmit={(e) => updateSalary(worker, e)}
                    >
                      <label>
                        Update Salary:
                        <input
                          type="number"
                          name="monthlySalary"
                          min="0"
                          placeholder={worker.monthlySalary ? String(worker.monthlySalary) : "0"}
                          defaultValue={worker.monthlySalary || ""}
                        />
                      </label>
                      <button
                        type="submit"
                        className="btn btn-outline btn-sm"
                        disabled={busy === `salary-${worker._id}`}
                      >
                        Update
                      </button>
                    </form>
                  </div>

                  {!worker.loginEmail && (
                    <form
                      className="worker-account-form"
                      onSubmit={(e) => createWorkerAccount(worker, e)}
                    >
                      <span className="account-form-title">Create Worker Dashboard Login</span>
                      <div className="account-form-fields">
                        <input
                          type="email"
                          name="email"
                          required
                          placeholder="Worker login email"
                        />
                        <input
                          type="password"
                          name="password"
                          required
                          placeholder="Password"
                        />
                        <button
                          type="submit"
                          className="btn btn-dark btn-sm"
                          disabled={busy === `account-${worker._id}`}
                        >
                          Create Account
                        </button>
                      </div>
                    </form>
                  )}

                  <footer className="worker-card-footer">
                    <div className="monthly-attendance-summary">
                      Monthly: {worker.summary.presentDays} present · {worker.summary.halfDays} half-day · {worker.summary.absentDays} absent
                    </div>
                    <div className="card-footer-actions">
                      <button
                        type="button"
                        className="btn btn-gold btn-sm"
                        onClick={() => {
                          setPaymentModalWorker(worker);
                          setPayMethod("cash");
                        }}
                      >
                        <IndianRupee size={13} /> {t("Pay Worker", "भुगतान करें")}
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => openAttendanceModal(worker, month)}
                      >
                        <CalendarDays size={13} /> {t("Full Month Table", "मासिक हाजिरी")}
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => removeWorker(worker)}
                        disabled={busy === `delete-${worker._id}`}
                      >
                        <Trash2 size={13} /> {t("Remove Worker", "कर्मचारी हटाएं")}
                      </button>
                    </div>
                  </footer>
                </article>
              );
            })
          )}
        </section>
      </div>

      {/* Complete Monthly Attendance Table Modal */}
      {modalWorker && (
        <div className="attendance-modal-backdrop" onClick={() => setModalWorker(null)}>
          <div
            className="attendance-modal-content"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="attendance-modal-header">
              <div className="modal-title-group">
                <span className="eyebrow gold">{t("MONTHLY ATTENDANCE SHEET", "मासिक हाजिरी पत्रक")}</span>
                <h2>{modalWorker.name}</h2>
                <div className="modal-worker-meta">
                  <span>{modalWorker.jobTitle}</span>
                  <span>📞 {modalWorker.phone}</span>
                  <span>
                    {t("Salary:", "वेतन:")}{" "}
                    <strong>
                      {modalWorker.monthlySalary ? money(modalWorker.monthlySalary) : t("Not set", "निर्धारित नहीं")}
                    </strong>
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setModalWorker(null)}
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Controls: Month Selector */}
            <div className="attendance-modal-controls">
              <div className="modal-month-selector">
                <label htmlFor="modal-month-select">
                  <strong>{t("Select Month:", "महीना चुनें:")}</strong>
                </label>
                <select
                  id="modal-month-select"
                  value={modalMonth}
                  onChange={(e) => openAttendanceModal(modalWorker, e.target.value)}
                >
                  {getSelectableMonths(18, lang).map((m) => (
                    <option key={m.key} value={m.key}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>

              {modalCalendar && (
                <div className="modal-quick-stats">
                  <div className="modal-stat-pill present">
                    <span>{t("Present", "उपस्थित")}</span>
                    <strong>{modalCalendar.stats.presentCount}</strong>
                  </div>
                  <div className="modal-stat-pill half">
                    <span>{t("Half-Day", "आधा दिन")}</span>
                    <strong>{modalCalendar.stats.halfDayCount}</strong>
                  </div>
                  <div className="modal-stat-pill absent">
                    <span>{t("Absent", "अनुपस्थित")}</span>
                    <strong>{modalCalendar.stats.absentCount}</strong>
                  </div>
                  <div className="modal-stat-pill worked">
                    <span>{t("Worked Days", "कार्य दिन")}</span>
                    <strong>{modalCalendar.stats.effectivePresent}</strong>
                  </div>
                  <div
                    className="modal-stat-pill accuracy"
                    style={{ borderColor: modalCalendar.stats.accuracyColor }}
                  >
                    <span>{t("Accuracy", "एक्यूरेसी")}</span>
                    <strong style={{ color: modalCalendar.stats.accuracyColor }}>
                      {modalCalendar.stats.accuracyPercentage}%
                    </strong>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Table Area */}
            <div className="attendance-modal-body">
              {modalLoading ? (
                <p className="loading-state">Loading monthly attendance sheet...</p>
              ) : !modalCalendar ? (
                <p className="empty-state">No attendance records found for this month.</p>
              ) : (
                <div className="modal-table-wrap">
                  <table className="attendance-sheet-table">
                    <thead>
                      <tr>
                        <th>{t("Date", "तारीख")}</th>
                        <th>{t("Day", "वार")}</th>
                        <th>{t("Status", "स्थिति")}</th>
                        <th>{t("Credit", "कार्य मान")}</th>
                        <th>{t("Action", "बदलें")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {modalCalendar.days.map((day) => {
                        return (
                          <tr
                            key={day.dateStr}
                            className={`day-row ${day.status} ${
                              day.isSunday ? "sunday-row" : ""
                            }`}
                          >
                            <td>
                              <strong>{day.dateFormatted}</strong>
                            </td>
                            <td>
                              <span className="day-name">
                                {lang === "hi" ? day.dayNameHi : day.dayName}
                              </span>
                            </td>
                            <td>
                              {day.status === "present" && (
                                <span className="att-chip present">
                                  <CheckCircle2 size={12} /> {t("Present", "उपस्थित")}
                                </span>
                              )}
                              {day.status === "half-day" && (
                                <span className="att-chip half-day">
                                  <Clock size={12} /> {t("Half-Day", "आधा दिन")}
                                </span>
                              )}
                              {day.status === "absent" && (
                                <span className="att-chip absent">
                                  <AlertCircle size={12} /> {t("Absent", "अनुपस्थित")}
                                </span>
                              )}
                              {day.status === "sunday" && (
                                <span className="att-chip sunday">
                                  {t("Sunday Holiday", "रविवार अवकाश")}
                                </span>
                              )}
                              {day.status === "upcoming" && (
                                <span className="att-chip upcoming">
                                  {t("Upcoming", "आने वाला दिन")}
                                </span>
                              )}
                              {day.status === "unmarked" && (
                                <span className="att-chip unmarked">
                                  {t("Not Marked", "खाली")}
                                </span>
                              )}
                            </td>
                            <td>
                              <strong>
                                {day.workCredit === 1
                                  ? "1.0 Day"
                                  : day.workCredit === 0.5
                                  ? "0.5 Day"
                                  : "0 Day"}
                              </strong>
                            </td>
                            <td>
                              <div className="modal-day-actions">
                                <button
                                  type="button"
                                  className={`mini-pill p ${
                                    day.status === "present" ? "active" : ""
                                  }`}
                                  onClick={() => markDateInModal(day.dateStr, "present")}
                                  disabled={busy === `modal-att-${day.dateStr}`}
                                  title={t("Mark Present", "उपस्थित लगाएं")}
                                >
                                  P
                                </button>
                                <button
                                  type="button"
                                  className={`mini-pill h ${
                                    day.status === "half-day" ? "active" : ""
                                  }`}
                                  onClick={() => markDateInModal(day.dateStr, "half-day")}
                                  disabled={busy === `modal-att-${day.dateStr}`}
                                  title={t("Mark Half-Day", "आधा दिन लगाएं")}
                                >
                                  H
                                </button>
                                <button
                                  type="button"
                                  className={`mini-pill a ${
                                    day.status === "absent" ? "active" : ""
                                  }`}
                                  onClick={() => markDateInModal(day.dateStr, "absent")}
                                  disabled={busy === `modal-att-${day.dateStr}`}
                                  title={t("Mark Absent", "अनुपस्थित लगाएं")}
                                >
                                  A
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
            </div>

            <div className="attendance-modal-footer">
              <span className="modal-legend-note">
                {t(
                  "Tip: Click P, H, or A on any date row to immediately update that day's attendance.",
                  "सुझाव: किसी भी तारीख की हाजिरी बदलने के लिए P, H, या A बटन दबाएं।"
                )}
              </span>
              <button
                type="button"
                className="btn btn-dark btn-sm"
                onClick={() => setModalWorker(null)}
              >
                {t("Close Sheet", "बंद करें")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Direct Worker Payment Modal */}
      {paymentModalWorker && (
        <div
          className="attendance-modal-backdrop"
          onClick={() => setPaymentModalWorker(null)}
        >
          <div
            className="attendance-modal-content payment-dispatch-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="attendance-modal-header">
              <div className="modal-title-group">
                <span className="eyebrow gold">{t("PAYMENT DISPATCH", "वेतन भुगतान")}</span>
                <h2>{t("Record Payment", "भुगतान दर्ज करें")}: {paymentModalWorker.name}</h2>
                <div className="modal-worker-meta">
                  <span>{paymentModalWorker.jobTitle}</span>
                  <span>📞 {paymentModalWorker.phone}</span>
                  <span>
                    {t("Monthly Salary:", "मासिक वेतन:")}{" "}
                    <strong>
                      {paymentModalWorker.summary.salaryConfigured
                        ? money(paymentModalWorker.summary.earned)
                        : t("Not set", "निर्धारित नहीं")}
                    </strong>
                  </span>
                  <span>
                    {t("Current Due:", "बकाया:")}{" "}
                    <strong>{balanceLabel(paymentModalWorker.summary.balance)}</strong>
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setPaymentModalWorker(null)}
              >
                <X size={20} />
              </button>
            </div>

            <form
              className="worker-modal-payment-form"
              onSubmit={handleRecordPayment}
            >
              <div className="modal-two-fields">
                <label>
                  {t("Payment Amount (₹) *", "भुगतान राशि (₹) *")}
                  <input
                    type="number"
                    name="amount"
                    min="1"
                    required
                    defaultValue={
                      paymentModalWorker.summary.balance > 0
                        ? paymentModalWorker.summary.balance
                        : ""
                    }
                    placeholder="e.g. 5000"
                  />
                </label>
                <label>
                  {t("Payment Date *", "भुगतान तारीख *")}
                  <input
                    type="date"
                    name="paidAt"
                    defaultValue={today()}
                    required
                  />
                </label>
              </div>

              <div className="modal-two-fields">
                <label>
                  {t("Payment Method *", "भुगतान माध्यम *")}
                  <select
                    name="method"
                    value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value)}
                  >
                    <option value="cash">{t("Cash", "नकद")}</option>
                    <option value="upi">{t("UPI (PhonePe, GPay, Paytm)", "यूपीआई")}</option>
                    <option value="bank-transfer">{t("Bank Transfer (NEFT/IMPS)", "बैंक ट्रांसफर")}</option>
                  </select>
                </label>
                <label>
                  {t("Reference / UTR ID", "रेफरेंस / यूटीआर आईडी")} {payMethod !== "cash" && "*"}
                  <input
                    type="text"
                    name="referenceId"
                    required={payMethod !== "cash"}
                    placeholder={
                      payMethod === "cash"
                        ? t("Optional receipt no.", "वैकल्पिक रसीद नं.")
                        : "12-digit UTR / Txn ID"
                    }
                  />
                </label>
              </div>

              <label>
                {t("Payment Note / Remarks", "भुगतान टिप्पणी / विवरण")}
                <input
                  type="text"
                  name="note"
                  placeholder={t("e.g. Salary advance, settlement...", "उदा. वेतन अग्रिम, चुकता...")}
                />
              </label>

              <div className="payment-modal-actions">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setPaymentModalWorker(null)}
                >
                  {t("Cancel", "रद्द करें")}
                </button>
                <button
                  type="submit"
                  className="btn btn-gold"
                  disabled={busy === "modal-payment"}
                >
                  {busy === "modal-payment"
                    ? t("Recording Payment...", "भुगतान दर्ज हो रहा है...")
                    : t("Confirm & Save Payment", "भुगतान दर्ज करें")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
