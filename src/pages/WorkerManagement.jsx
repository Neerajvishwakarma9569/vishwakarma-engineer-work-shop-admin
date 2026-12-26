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

  // Unsaved checkbox draft attendance for the currently selected date: { [workerId]: status }
  const [pendingAttendance, setPendingAttendance] = useState({});
  const [submittingAttendance, setSubmittingAttendance] = useState(false);

  // Monthly Attendance Sheet Modal State
  const [modalWorker, setModalWorker] = useState(null);
  const [modalMonth, setModalMonth] = useState(initialDate.slice(0, 7));
  const [modalSheetData, setModalSheetData] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [modalPendingAttendance, setModalPendingAttendance] = useState({});
  const [modalSubmitting, setModalSubmitting] = useState(false);

  // Register New Worker Modal State
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [registerModalError, setRegisterModalError] = useState("");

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

  const unsavedCount = Object.keys(pendingAttendance).length;
  const modalUnsavedCount = Object.keys(modalPendingAttendance).length;

  const confirmDiscardUnsaved = (count, label = "attendance changes") => {
    if (count <= 0) return true;
    return window.confirm(
      `You have ${count} unsaved ${label}. Discard them without saving?`
    );
  };

  const getSavedStatus = (worker, dateStr = attendanceDate) =>
    worker?.attendance?.find((r) => r.workDate === dateStr)?.status || "";

  const getEffectiveStatus = (worker) =>
    Object.prototype.hasOwnProperty.call(pendingAttendance, worker._id)
      ? pendingAttendance[worker._id]
      : getSavedStatus(worker, attendanceDate);

  const updateMonth = (value) => {
    if (!value) return;
    if (!confirmDiscardUnsaved(unsavedCount, "attendance checkbox changes")) return;
    setPendingAttendance({});
    setMonth(value);
    setAttendanceDate(value === today().slice(0, 7) ? today() : `${value}-01`);
  };

  const handleAttendanceDateChange = (value) => {
    if (!value) return;
    if (!confirmDiscardUnsaved(unsavedCount, "attendance checkbox changes")) return;
    setPendingAttendance({});
    setAttendanceDate(value);
  };

  // Checkbox toggle ONLY updates local draft state — nothing is saved until Submit is clicked
  const toggleAttendanceCheckbox = (worker, status) => {
    const savedStatus = getSavedStatus(worker, attendanceDate);
    setPendingAttendance((prev) => {
      const next = { ...prev };
      const current = Object.prototype.hasOwnProperty.call(prev, worker._id)
        ? prev[worker._id]
        : savedStatus;

      if (current === status) {
        // Unchecking a draft value reverts back to saved status (if not yet saved, becomes unmarked)
        if (Object.prototype.hasOwnProperty.call(prev, worker._id)) {
          delete next[worker._id];
        }
        return next;
      }

      if (status === savedStatus) {
        delete next[worker._id];
      } else {
        next[worker._id] = status;
      }
      return next;
    });
    setNotice("");
    setError("");
  };

  const markAllPresentLocally = () => {
    const workersList = report?.workers || [];
    if (!workersList.length) return;
    const next = {};
    for (const worker of workersList) {
      if (getSavedStatus(worker, attendanceDate) !== "present") {
        next[worker._id] = "present";
      }
    }
    setPendingAttendance(next);
    setError("");
    setNotice(
      Object.keys(next).length > 0
        ? t(
            "All workers checked as Present (not saved yet). Click 'Submit Attendance' to save.",
            "सभी कर्मचारियों को उपस्थित चुना गया (अभी सेव नहीं हुआ)। सेव करने के लिए 'हाजिरी सबमिट करें' दबाएं।"
          )
        : t("All workers are already saved as Present.", "सभी कर्मचारी पहले से उपस्थित सेव हैं।")
    );
  };

  const resetPendingAttendance = () => {
    setPendingAttendance({});
    setNotice("");
    setError("");
  };

  // Saves all checked draft attendance entries ONLY when admin clicks Submit
  const submitDailyAttendance = async () => {
    const entries = Object.entries(pendingAttendance).filter(([, status]) => Boolean(status));
    if (!entries.length) {
      setNotice(t("No new attendance changes to submit.", "सबमिट करने के लिए कोई नया बदलाव नहीं है।"));
      return;
    }

    if (attendanceDate > today()) {
      setError(t("Attendance cannot be marked for a future date.", "आने वाली तारीख की हाजिरी नहीं लगाई जा सकती।"));
      return;
    }

    setSubmittingAttendance(true);
    setError("");
    setNotice("");

    const results = await Promise.allSettled(
      entries.map(([workerId, status]) =>
        api.patch(`/workers/${workerId}/attendance`, {
          workDate: attendanceDate,
          status,
        })
      )
    );

    const failedEntries = {};
    let savedCount = 0;
    let firstError = "";

    results.forEach((result, idx) => {
      const [workerId, status] = entries[idx];
      if (result.status === "fulfilled") {
        savedCount += 1;
      } else {
        failedEntries[workerId] = status;
        if (!firstError) {
          firstError = result.reason?.response?.data?.message || "Could not save some records.";
        }
      }
    });

    setPendingAttendance(failedEntries);
    if (savedCount > 0) {
      triggerWorkerSync();
      await loadRecords();
    }

    const failedCount = Object.keys(failedEntries).length;
    if (failedCount === 0) {
      setNotice(
        t(
          `Attendance submitted and saved for ${savedCount} worker${savedCount > 1 ? "s" : ""} on ${dateLabel(attendanceDate)}.`,
          `${dateLabel(attendanceDate)} की ${savedCount} कर्मचारियों की हाजिरी सफलतापूर्वक सेव हो गई।`
        )
      );
    } else {
      setError(
        t(
          `Saved ${savedCount} worker${savedCount > 1 ? "s" : ""}, but ${failedCount} failed: ${firstError}`,
          `${savedCount} सेव हुए, ${failedCount} फेल हुए: ${firstError}`
        )
      );
    }

    setSubmittingAttendance(false);
  };

  // Open the monthly attendance modal for a worker
  const openAttendanceModal = async (worker, selectedMonth) => {
    if (
      modalWorker &&
      modalWorker._id === worker._id &&
      modalMonth !== selectedMonth &&
      !confirmDiscardUnsaved(modalUnsavedCount, "monthly attendance changes")
    ) {
      return;
    }
    const targetMonth = selectedMonth || month;
    setModalWorker(worker);
    setModalMonth(targetMonth);
    setModalPendingAttendance({});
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

  const closeAttendanceModal = () => {
    if (!confirmDiscardUnsaved(modalUnsavedCount, "monthly attendance changes")) return;
    setModalPendingAttendance({});
    setModalWorker(null);
  };

  // Checkbox toggle inside monthly sheet modal (draft only — saved on Submit)
  const toggleModalCheckbox = (day, status) => {
    if (day.isFuture) return;
    const savedStatus = ["present", "half-day", "absent"].includes(day.status) ? day.status : "";
    setModalPendingAttendance((prev) => {
      const next = { ...prev };
      const current = Object.prototype.hasOwnProperty.call(prev, day.dateStr)
        ? prev[day.dateStr]
        : savedStatus;

      if (current === status) {
        if (Object.prototype.hasOwnProperty.call(prev, day.dateStr)) {
          delete next[day.dateStr];
        }
        return next;
      }

      if (status === savedStatus) {
        delete next[day.dateStr];
      } else {
        next[day.dateStr] = status;
      }
      return next;
    });
  };

  // Submit all changed checkboxes from the monthly attendance modal
  const submitModalAttendance = async () => {
    if (!modalWorker) return;
    const entries = Object.entries(modalPendingAttendance).filter(([, status]) => Boolean(status));
    if (!entries.length) return;

    setModalSubmitting(true);
    setError("");
    setNotice("");

    const results = await Promise.allSettled(
      entries.map(([dateStr, status]) =>
        api.patch(`/workers/${modalWorker._id}/attendance`, {
          workDate: dateStr,
          status,
        })
      )
    );

    const failedEntries = {};
    let savedCount = 0;
    let firstError = "";

    results.forEach((result, idx) => {
      const [dateStr, status] = entries[idx];
      if (result.status === "fulfilled") {
        savedCount += 1;
      } else {
        failedEntries[dateStr] = status;
        if (!firstError) {
          firstError = result.reason?.response?.data?.message || "Could not save attendance date.";
        }
      }
    });

    setModalPendingAttendance(failedEntries);

    if (savedCount > 0) {
      triggerWorkerSync();
      try {
        const { data } = await api.get(`/workers/${modalWorker._id}/attendance-sheet`, {
          params: { month: modalMonth },
        });
        setModalSheetData(data);
      } catch {
        // Ignore refresh error after successful save
      }
      await loadRecords();
    }

    const failedCount = Object.keys(failedEntries).length;
    if (failedCount === 0) {
      setNotice(
        t(
          `Saved ${savedCount} attendance date${savedCount > 1 ? "s" : ""} for ${modalWorker.name}.`,
          `${modalWorker.name} की ${savedCount} तारीखों की हाजिरी सेव हो गई।`
        )
      );
    } else {
      setError(
        t(
          `Saved ${savedCount} date${savedCount > 1 ? "s" : ""}, ${failedCount} failed: ${firstError}`,
          `${savedCount} सेव हुए, ${failedCount} फेल हुए: ${firstError}`
        )
      );
    }

    setModalSubmitting(false);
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

  const openRegisterModal = () => {
    setRegisterModalError("");
    setIsRegisterModalOpen(true);
  };

  const closeRegisterModal = () => {
    if (busy === "create-worker") return;
    setRegisterModalError("");
    setIsRegisterModalOpen(false);
  };

  const createWorker = async (event) => {
    event.preventDefault();
    setBusy("create-worker");
    setNotice("");
    setError("");
    setRegisterModalError("");
    try {
      await api.post("/workers", {
        ...workerForm,
        monthlySalary: Number(workerForm.monthlySalary),
      });
      setWorkerForm(blankWorker);
      setIsRegisterModalOpen(false);
      setNotice(t("Worker profile created successfully.", "नया कर्मचारी सफलतापूर्वक रजिस्टर हो गया।"));
      await loadRecords();
    } catch (requestError) {
      setRegisterModalError(requestError.response?.data?.message || "Could not create worker.");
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

  // Draft live counts for checkbox toolbar
  const draftCounts = (report?.workers || []).reduce(
    (acc, w) => {
      const st = getEffectiveStatus(w);
      if (st === "present") acc.present += 1;
      else if (st === "half-day") acc.halfDay += 1;
      else if (st === "absent") acc.absent += 1;
      else acc.unmarked += 1;
      return acc;
    },
    { present: 0, halfDay: 0, absent: 0, unmarked: 0 }
  );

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
          <p>{t("Check worker attendance checkboxes and click 'Submit Attendance' to save.", "कर्मचारियों की हाजिरी चेकबॉक्स चुनें और सेव करने के लिए 'हाजिरी सबमिट करें' बटन दबाएं।")}</p>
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
            {t("Attendance Date", "हाजिरी तारीख")}
            <input
              type="date"
              value={attendanceDate}
              min={`${month}-01`}
              max={month === today().slice(0, 7) ? today() : `${month}-${lastDayOfMonth(month)}`}
              onChange={(event) => handleAttendanceDateChange(event.target.value)}
            />
          </label>
          <button
            type="button"
            className="btn btn-gold btn-register-worker-trigger"
            onClick={openRegisterModal}
          >
            <UserPlus size={16} />
            <span>{t("Register New Worker", "नया कर्मचारी जोड़ें")}</span>
          </button>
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

      <div className="worker-admin-layout full-width">
        <section className="worker-records">
          <div className={`attendance-submit-bar ${unsavedCount > 0 ? "has-unsaved" : ""}`}>
            <div className="attendance-submit-info">
              <strong>
                <CalendarCheck size={16} />{" "}
                {t("Attendance for", "हाजिरी तारीख:")} {dateLabel(attendanceDate)}
              </strong>
              <span className="attendance-submit-counts">
                P: <b>{draftCounts.present}</b> · H: <b>{draftCounts.halfDay}</b> · A: <b>{draftCounts.absent}</b> · {t("Unmarked", "खाली")}: <b>{draftCounts.unmarked}</b>
                {unsavedCount > 0 ? (
                  <em className="unsaved-count-pill">
                    {unsavedCount} {t("unsaved", "असेव्ड")}
                  </em>
                ) : (
                  <em className="saved-count-pill">
                    {t("All saved", "सब सेव है")}
                  </em>
                )}
              </span>
            </div>

            <div className="attendance-submit-actions">
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={markAllPresentLocally}
                disabled={loading || !report?.workers?.length || submittingAttendance}
                title="Check Present for all workers (does not save until Submit)"
              >
                <Check size={14} /> {t("All Present", "सभी उपस्थित")}
              </button>
              {unsavedCount > 0 && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={resetPendingAttendance}
                  disabled={submittingAttendance}
                >
                  {t("Reset", "रीसेट")}
                </button>
              )}
              <button
                type="button"
                className="btn btn-gold btn-sm attendance-submit-btn"
                onClick={submitDailyAttendance}
                disabled={unsavedCount === 0 || submittingAttendance}
              >
                <Save size={14} />{" "}
                {submittingAttendance
                  ? t("Submitting...", "सेव हो रहा है...")
                  : unsavedCount > 0
                  ? t(`Submit Attendance (${unsavedCount})`, `हाजिरी सबमिट करें (${unsavedCount})`)
                  : t("Submit Attendance", "हाजिरी सबमिट करें")}
              </button>
            </div>
          </div>

          <h3>Active Workers ({report?.workers?.length || 0})</h3>

          {loading ? (
            <p className="loading-state">Loading worker records...</p>
          ) : !report?.workers?.length ? (
            <div className="empty-state">
              <Users size={36} />
              <p>{t("No workers registered yet. Click 'Register New Worker' to add one.", "अभी कोई कर्मचारी रजिस्टर नहीं है। जोड़ने के लिए 'नया कर्मचारी जोड़ें' बटन दबाएं।")}</p>
              <button
                type="button"
                className="btn btn-gold btn-sm"
                onClick={openRegisterModal}
                style={{ marginTop: "10px", display: "inline-flex", alignItems: "center", gap: "6px" }}
              >
                <UserPlus size={15} /> {t("Register New Worker", "नया कर्मचारी जोड़ें")}
              </button>
            </div>
          ) : (
            report.workers.map((worker) => {
              const savedAttendance = getSavedStatus(worker, attendanceDate);
              const currentAttendance = getEffectiveStatus(worker);
              const isDirty = Object.prototype.hasOwnProperty.call(pendingAttendance, worker._id);

              return (
                <article key={worker._id} className={`worker-record-card ${isDirty ? "has-unsaved-card" : ""}`}>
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

                  {/* Checkbox Attendance Selection Strip (Saves ONLY when Submit is clicked) */}
                  <div className="worker-actions-strip">
                    <div className="instant-att-box">
                      <span className="instant-att-label">
                        {t("Mark for", "हाजिरी:")} {dateLabel(attendanceDate)}{" "}
                        {isDirty ? (
                          <span className="att-state-badge unsaved">
                            {t("Unsaved — Click Submit", "सेव नहीं हुआ")}
                          </span>
                        ) : savedAttendance ? (
                          <span className="att-state-badge saved">
                            {t("Saved:", "सेव:")} {attendanceLabels[savedAttendance] || savedAttendance}
                          </span>
                        ) : (
                          <span className="att-state-badge unmarked">
                            {t("Not Marked", "खाली")}
                          </span>
                        )}
                      </span>
                      <div className="att-checkbox-group" role="group" aria-label={`Attendance for ${worker.name}`}>
                        <label
                          className={`att-checkbox-label present ${
                            currentAttendance === "present" ? "checked" : ""
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={currentAttendance === "present"}
                            onChange={() => toggleAttendanceCheckbox(worker, "present")}
                            disabled={submittingAttendance}
                          />
                          <span>{t("Present (P)", "उपस्थित (P)")}</span>
                        </label>
                        <label
                          className={`att-checkbox-label half-day ${
                            currentAttendance === "half-day" ? "checked" : ""
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={currentAttendance === "half-day"}
                            onChange={() => toggleAttendanceCheckbox(worker, "half-day")}
                            disabled={submittingAttendance}
                          />
                          <span>{t("Half-Day (H)", "आधा दिन (H)")}</span>
                        </label>
                        <label
                          className={`att-checkbox-label absent ${
                            currentAttendance === "absent" ? "checked" : ""
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={currentAttendance === "absent"}
                            onChange={() => toggleAttendanceCheckbox(worker, "absent")}
                            disabled={submittingAttendance}
                          />
                          <span>{t("Absent (A)", "अनुपस्थित (A)")}</span>
                        </label>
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
        <div className="attendance-modal-backdrop" onClick={closeAttendanceModal}>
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
                onClick={closeAttendanceModal}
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
                        const isRowDirty = Object.prototype.hasOwnProperty.call(
                          modalPendingAttendance,
                          day.dateStr
                        );
                        const effectiveStatus = isRowDirty
                          ? modalPendingAttendance[day.dateStr]
                          : day.status;
                        const effectiveCredit =
                          effectiveStatus === "present"
                            ? 1
                            : effectiveStatus === "half-day"
                            ? 0.5
                            : 0;

                        return (
                          <tr
                            key={day.dateStr}
                            className={`day-row ${effectiveStatus} ${
                              day.isSunday ? "sunday-row" : ""
                            } ${isRowDirty ? "modal-row-unsaved" : ""}`}
                          >
                            <td>
                              <strong>{day.dateFormatted}</strong>
                              {isRowDirty && (
                                <span className="att-state-badge unsaved" style={{ marginLeft: "6px" }}>
                                  {t("Unsaved", "असेव्ड")}
                                </span>
                              )}
                            </td>
                            <td>
                              <span className="day-name">
                                {lang === "hi" ? day.dayNameHi : day.dayName}
                              </span>
                            </td>
                            <td>
                              {effectiveStatus === "present" && (
                                <span className="att-chip present">
                                  <CheckCircle2 size={12} /> {t("Present", "उपस्थित")}
                                </span>
                              )}
                              {effectiveStatus === "half-day" && (
                                <span className="att-chip half-day">
                                  <Clock size={12} /> {t("Half-Day", "आधा दिन")}
                                </span>
                              )}
                              {effectiveStatus === "absent" && (
                                <span className="att-chip absent">
                                  <AlertCircle size={12} /> {t("Absent", "अनुपस्थित")}
                                </span>
                              )}
                              {effectiveStatus === "sunday" && (
                                <span className="att-chip sunday">
                                  {t("Sunday Holiday", "रविवार अवकाश")}
                                </span>
                              )}
                              {effectiveStatus === "upcoming" && (
                                <span className="att-chip upcoming">
                                  {t("Upcoming", "आने वाला दिन")}
                                </span>
                              )}
                              {effectiveStatus === "unmarked" && (
                                <span className="att-chip unmarked">
                                  {t("Not Marked", "खाली")}
                                </span>
                              )}
                            </td>
                            <td>
                              <strong>
                                {effectiveCredit === 1
                                  ? "1.0 Day"
                                  : effectiveCredit === 0.5
                                  ? "0.5 Day"
                                  : "0 Day"}
                              </strong>
                            </td>
                            <td>
                              {day.isFuture ? (
                                <span className="modal-future-dash">—</span>
                              ) : (
                                <div className="modal-checkbox-actions">
                                  <label
                                    className={`mini-check p ${
                                      effectiveStatus === "present" ? "checked" : ""
                                    }`}
                                    title={t("Mark Present", "उपस्थित चुनें")}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={effectiveStatus === "present"}
                                      onChange={() => toggleModalCheckbox(day, "present")}
                                      disabled={modalSubmitting}
                                    />
                                    <span>P</span>
                                  </label>
                                  <label
                                    className={`mini-check h ${
                                      effectiveStatus === "half-day" ? "checked" : ""
                                    }`}
                                    title={t("Mark Half-Day", "आधा दिन चुनें")}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={effectiveStatus === "half-day"}
                                      onChange={() => toggleModalCheckbox(day, "half-day")}
                                      disabled={modalSubmitting}
                                    />
                                    <span>H</span>
                                  </label>
                                  <label
                                    className={`mini-check a ${
                                      effectiveStatus === "absent" ? "checked" : ""
                                    }`}
                                    title={t("Mark Absent", "अनुपस्थित चुनें")}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={effectiveStatus === "absent"}
                                      onChange={() => toggleModalCheckbox(day, "absent")}
                                      disabled={modalSubmitting}
                                    />
                                    <span>A</span>
                                  </label>
                                </div>
                              )}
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
                {modalUnsavedCount > 0
                  ? t(
                      `${modalUnsavedCount} unsaved change(s). Click 'Submit Attendance' to save.`,
                      `${modalUnsavedCount} बदलाव सेव नहीं हुए। सेव करने के लिए 'हाजिरी सबमिट करें' दबाएं।`
                    )
                  : t(
                      "Check P, H, or A checkboxes and click 'Submit Attendance' to save changes.",
                      "किसी भी तारीख पर P, H या A चेकबॉक्स चुनें और सेव करने के लिए 'हाजिरी सबमिट करें' दबाएं।"
                    )}
              </span>
              <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                {modalUnsavedCount > 0 && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setModalPendingAttendance({})}
                    disabled={modalSubmitting}
                  >
                    {t("Reset", "रीसेट")}
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-gold btn-sm"
                  onClick={submitModalAttendance}
                  disabled={modalUnsavedCount === 0 || modalSubmitting}
                >
                  <Save size={14} />{" "}
                  {modalSubmitting
                    ? t("Saving...", "सेव हो रहा है...")
                    : modalUnsavedCount > 0
                    ? t(`Submit Attendance (${modalUnsavedCount})`, `हाजिरी सबमिट करें (${modalUnsavedCount})`)
                    : t("Submit Attendance", "हाजिरी सबमिट करें")}
                </button>
                <button
                  type="button"
                  className="btn btn-dark btn-sm"
                  onClick={closeAttendanceModal}
                >
                  {t("Close Sheet", "बंद करें")}
                </button>
              </div>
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

      {/* Register New Worker Modal */}
      {isRegisterModalOpen && (
        <div
          className="attendance-modal-backdrop"
          onClick={closeRegisterModal}
        >
          <div
            className="attendance-modal-content register-worker-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="attendance-modal-header">
              <div className="modal-title-group">
                <span className="eyebrow gold">{t("NEW STAFF REGISTRATION", "नया कर्मचारी पंजीकरण")}</span>
                <h2>{t("Register New Worker", "नया कर्मचारी जोड़ें")}</h2>
                <div className="modal-worker-meta">
                  <span>{t("Add worker profile, fixed monthly salary & optional portal login", "कर्मचारी विवरण, मासिक वेतन और वैकल्पिक लॉगिन जोड़ें")}</span>
                </div>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={closeRegisterModal}
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            <form className="worker-register-modal-form" onSubmit={createWorker}>
              <div className="worker-register-modal-body">
                {registerModalError && (
                  <div className="error-message" role="alert" style={{ marginBottom: "4px" }}>
                    <AlertCircle size={18} />
                    <span>{registerModalError}</span>
                  </div>
                )}

                <div className="modal-two-fields">
                  <label>
                    {t("Worker Name *", "कर्मचारी का नाम *")}
                    <input
                      type="text"
                      required
                      autoFocus
                      placeholder="e.g. Ramesh Kumar"
                      value={workerForm.name}
                      onChange={(e) => setWorkerForm({ ...workerForm, name: e.target.value })}
                    />
                  </label>
                  <label>
                    {t("Phone Number *", "मोबाइल नंबर *")}
                    <input
                      type="tel"
                      required
                      placeholder="10 digit mobile"
                      value={workerForm.phone}
                      onChange={(e) => setWorkerForm({ ...workerForm, phone: e.target.value })}
                    />
                  </label>
                </div>

                <div className="modal-two-fields">
                  <label>
                    {t("Job Title / Specialization *", "काम / पद *")}
                    <input
                      type="text"
                      required
                      placeholder="e.g. Master Welder, Grinder, Painter"
                      value={workerForm.jobTitle}
                      onChange={(e) => setWorkerForm({ ...workerForm, jobTitle: e.target.value })}
                    />
                  </label>
                  <label>
                    {t("Monthly Fixed Salary (₹) *", "मासिक वेतन (₹) *")}
                    <input
                      type="number"
                      min="1"
                      required
                      placeholder="e.g. 18000"
                      value={workerForm.monthlySalary}
                      onChange={(e) => setWorkerForm({ ...workerForm, monthlySalary: e.target.value })}
                    />
                  </label>
                </div>

                <label>
                  {t("Residential Address", "पता")}
                  <textarea
                    rows={2}
                    placeholder="Village, town, landmark..."
                    value={workerForm.address}
                    onChange={(e) => setWorkerForm({ ...workerForm, address: e.target.value })}
                  />
                </label>

                <div className="modal-two-fields">
                  <label>
                    {t("Alternate Phone", "वैकल्पिक फोन")}
                    <input
                      type="tel"
                      placeholder="Optional"
                      value={workerForm.alternatePhone}
                      onChange={(e) => setWorkerForm({ ...workerForm, alternatePhone: e.target.value })}
                    />
                  </label>
                  <label>
                    {t("UPI ID", "यूपीआई आईडी")}
                    <input
                      type="text"
                      placeholder="e.g. ramesh@okaxis"
                      value={workerForm.upiId}
                      onChange={(e) => setWorkerForm({ ...workerForm, upiId: e.target.value })}
                    />
                  </label>
                </div>

                <div className="modal-two-fields">
                  <label>
                    {t("Emergency Contact Name", "आपातकालीन संपर्क नाम")}
                    <input
                      type="text"
                      placeholder="Optional"
                      value={workerForm.emergencyContactName}
                      onChange={(e) => setWorkerForm({ ...workerForm, emergencyContactName: e.target.value })}
                    />
                  </label>
                  <label>
                    {t("Emergency Contact Phone", "आपातकालीन संपर्क नंबर")}
                    <input
                      type="tel"
                      placeholder="Optional"
                      value={workerForm.emergencyContactPhone}
                      onChange={(e) => setWorkerForm({ ...workerForm, emergencyContactPhone: e.target.value })}
                    />
                  </label>
                </div>

                <div className="worker-portal-account-section" style={{ margin: "4px 0 0" }}>
                  <span className="account-section-heading">
                    {t("Worker Dashboard Login (Optional)", "कर्मचारी लॉगिन खाता (वैकल्पिक)")}
                  </span>
                  <p className="account-section-desc">
                    {t(
                      "Provide login credentials now so the worker can log in and view their attendance & payments.",
                      "यदि आप चाहें तो अभी लॉगिन ईमेल और पासवर्ड बना सकते हैं ताकि कर्मचारी अपनी हाजिरी और वेतन देख सके।"
                    )}
                  </p>
                  <div className="modal-two-fields">
                    <label>
                      {t("Login Email", "लॉगिन ईमेल")}
                      <input
                        type="email"
                        placeholder="e.g. worker@example.com"
                        value={workerForm.email}
                        onChange={(e) => setWorkerForm({ ...workerForm, email: e.target.value })}
                      />
                    </label>
                    <label>
                      {t("Login Password (min 6 chars)", "पासवर्ड (कम से कम 6 अक्षर)")}
                      <input
                        type="password"
                        placeholder="At least 6 characters"
                        value={workerForm.password}
                        onChange={(e) => setWorkerForm({ ...workerForm, password: e.target.value })}
                      />
                    </label>
                  </div>
                </div>
              </div>

              <div className="attendance-modal-footer">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={closeRegisterModal}
                  disabled={busy === "create-worker"}
                >
                  {t("Cancel", "रद्द करें")}
                </button>
                <button
                  type="submit"
                  className="btn btn-gold"
                  disabled={busy === "create-worker"}
                >
                  <UserPlus size={15} />{" "}
                  {busy === "create-worker"
                    ? t("Saving Worker...", "सेव हो रहा है...")
                    : t("Register Worker", "कर्मचारी रजिस्टर करें")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
