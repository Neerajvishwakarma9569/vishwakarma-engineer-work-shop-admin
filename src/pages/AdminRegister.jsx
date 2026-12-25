import { useCallback, useEffect, useState } from "react";
import {
  ShieldCheck,
  UserPlus,
  Mail,
  Phone,
  Lock,
  User,
  Eye,
  EyeOff,
  Trash2,
  KeyRound,
  X,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Calendar,
} from "lucide-react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import "./Css/AdminRegister.css";

const blankForm = {
  name: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
};

const formatDate = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const formatApiError = (err, fallback) => {
  if (err?.response?.status === 404) {
    return "Backend route not deployed yet (404). Please push the latest backend changes to GitHub so Render redeploys /api/auth/admins.";
  }
  return err?.response?.data?.message || fallback;
};

export default function AdminRegister() {
  const { user: currentAdmin } = useAuth();
  const { t } = useLanguage();

  const [admins, setAdmins] = useState([]);
  const [pendingEmails, setPendingEmails] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(blankForm);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // Change Password Modal state
  const [passwordTarget, setPasswordTarget] = useState(null);
  const [pwForm, setPwForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [showModalPw, setShowModalPw] = useState(false);
  const [pwBusy, setPwBusy] = useState(false);
  const [pwError, setPwError] = useState("");

  const fetchAdmins = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/auth/admins");
      setAdmins(Array.isArray(data?.admins) ? data.admins : []);
      setPendingEmails(Array.isArray(data?.pendingPermanentEmails) ? data.pendingPermanentEmails : []);
    } catch (err) {
      setError(formatApiError(err, "Could not load admin accounts."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    api
      .get("/auth/admins")
      .then(({ data }) => {
        if (!active) return;
        setAdmins(Array.isArray(data?.admins) ? data.admins : []);
        setPendingEmails(Array.isArray(data?.pendingPermanentEmails) ? data.pendingPermanentEmails : []);
      })
      .catch((err) => {
        if (!active) return;
        setError(formatApiError(err, "Could not load admin accounts."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handlePrefillEmail = (email) => {
    setForm((prev) => ({
      ...prev,
      email,
      name: prev.name || (email.startsWith("niranjan") ? "Niranjan Admin" : ""),
    }));
    setError("");
    setNotice("");
    const el = document.getElementById("admin-reg-name");
    if (el) el.focus();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");

    const trimmedName = form.name.trim();
    const trimmedEmail = form.email.trim().toLowerCase();
    const cleanPhone = form.phone.trim();

    if (!trimmedName) {
      setError(t("Please enter the admin's full name.", "कृपया एडमिन का पूरा नाम दर्ज करें।"));
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError(t("Please enter a valid email address.", "कृपया सही ईमेल पता दर्ज करें।"));
      return;
    }
    if (form.password.length < 6) {
      setError(t("Password must be at least 6 characters.", "पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।"));
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError(t("Password and Confirm Password do not match.", "पासवर्ड और कन्फर्म पासवर्ड मेल नहीं खाते।"));
      return;
    }

    setBusy(true);
    try {
      const { data } = await api.post("/auth/admins/register", {
        name: trimmedName,
        email: trimmedEmail,
        phone: cleanPhone,
        password: form.password,
      });
      setNotice(data.message || `Admin ${trimmedEmail} registered successfully.`);
      setForm(blankForm);
      await fetchAdmins();
    } catch (err) {
      setError(formatApiError(err, "Could not register admin account."));
    } finally {
      setBusy(false);
    }
  };

  const openPasswordModal = (admin) => {
    setPasswordTarget(admin);
    setPwForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    setShowModalPw(false);
    setPwError("");
  };

  const closePasswordModal = () => {
    if (pwBusy) return;
    setPasswordTarget(null);
    setPwError("");
  };

  const handlePasswordChangeSubmit = async (e) => {
    e.preventDefault();
    if (!passwordTarget) return;
    setPwError("");

    const isSelf =
      String(passwordTarget._id) === String(currentAdmin?._id || currentAdmin?.id) ||
      passwordTarget.email?.toLowerCase() === currentAdmin?.email?.toLowerCase();

    if (isSelf && !pwForm.currentPassword) {
      setPwError(t("Please enter your current password.", "कृपया अपना वर्तमान पासवर्ड दर्ज करें।"));
      return;
    }
    if (pwForm.newPassword.length < 6) {
      setPwError(t("New password must be at least 6 characters.", "नया पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।"));
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwError(t("New password and confirm password do not match.", "नया पासवर्ड और कन्फर्म पासवर्ड मेल नहीं खाते।"));
      return;
    }

    setPwBusy(true);
    try {
      const payload = isSelf
        ? { currentPassword: pwForm.currentPassword, newPassword: pwForm.newPassword }
        : { newPassword: pwForm.newPassword };
      const { data } = await api.patch(`/auth/admins/${passwordTarget._id}/password`, payload);
      setNotice(data.message || `Password changed for ${passwordTarget.email}.`);
      setError("");
      setPasswordTarget(null);
    } catch (err) {
      setPwError(formatApiError(err, "Could not change admin password."));
    } finally {
      setPwBusy(false);
    }
  };

  const handleDeleteAdmin = async (admin) => {
    const extraNote = admin.isPermanent
      ? " (Note: This is a permanent admin email and can be re-registered anytime from this page.)"
      : "";
    const confirmed = window.confirm(
      `Remove admin access and permanently delete ${admin.email}?${extraNote} This action cannot be undone.`
    );
    if (!confirmed) return;

    setDeletingId(admin._id);
    setError("");
    setNotice("");
    try {
      const { data } = await api.delete(`/auth/admins/${admin._id}`);
      setNotice(data.message || "Admin account removed.");
      await fetchAdmins();
    } catch (err) {
      setError(formatApiError(err, "Could not delete admin account."));
    } finally {
      setDeletingId("");
    }
  };

  const permanentCount = admins.filter((a) => a.isPermanent).length;

  return (
    <main className="admin-register-page container section">
      <div className="admin-reg-header">
        <div className="page-heading">
          <span className="eyebrow">{t("ADMIN SECURITY & ACCESS", "एडमिन सुरक्षा व एक्सेस")}</span>
          <h1>{t("Admin Register & Accounts", "एडमिन रजिस्टर एवं खाते")}</h1>
          <p>
            {t(
              "Register new administrators and manage permanent admin accounts. Every admin login requires Email OTP verification.",
              "नए एडमिन को रजिस्टर करें और स्थायी एडमिन खातों को मैनेज करें। हर एडमिन लॉगिन पर ईमेल OTP वेरिफिकेशन अनिवार्य है।"
            )}
          </p>
        </div>

        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={fetchAdmins}
          disabled={loading}
          style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
        >
          <RefreshCw size={15} className={loading ? "spin-icon" : ""} />
          {t("Refresh", "रिफ्रेश")}
        </button>
      </div>

      {/* Top KPI Cards */}
      <section className="admin-reg-stats">
        <div className="admin-reg-stat-card">
          <span className="stat-label">{t("Registered Admins", "रजिस्टर्ड एडमिन")}</span>
          <strong>{admins.length}</strong>
          <small>{t("Active accounts", "सक्रिय खाते")}</small>
        </div>
        <div className="admin-reg-stat-card permanent">
          <span className="stat-label">{t("Permanent Admins", "स्थायी एडमिन")}</span>
          <strong>{permanentCount}</strong>
          <small>{t("Protected & OTP enabled", "सुरक्षित व OTP सक्षम")}</small>
        </div>
        <div className="admin-reg-stat-card pending">
          <span className="stat-label">{t("Pending Permanent", "रजिस्ट्रेशन बाकी")}</span>
          <strong>{pendingEmails.length}</strong>
          <small>{t("Awaiting registration", "रजिस्टर होने बाकी")}</small>
        </div>
      </section>

      {notice && (
        <div className="notice" role="status" style={{ marginBottom: "18px" }}>
          <CheckCircle2 size={18} />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div className="error-message" role="alert" style={{ marginBottom: "18px" }}>
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Pending Permanent Admin Quick-Register Banner */}
      {pendingEmails.length > 0 && (
        <section className="pending-admin-banner">
          <div className="pending-admin-text">
            <ShieldCheck size={20} />
            <div>
              <strong>
                {t(
                  "Permanent admin email not registered yet:",
                  "स्थायी एडमिन ईमेल अभी रजिस्टर नहीं है:"
                )}
              </strong>
              <span>{pendingEmails.join(", ")}</span>
            </div>
          </div>
          <div className="pending-admin-actions">
            {pendingEmails.map((email) => (
              <button
                key={email}
                type="button"
                className="btn btn-gold btn-sm"
                onClick={() => handlePrefillEmail(email)}
              >
                <UserPlus size={14} />
                {t(`Register ${email}`, `${email} रजिस्टर करें`)}
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="admin-reg-layout">
        {/* Left: Register New Admin Form */}
        <form className="admin-reg-form-card" onSubmit={handleSubmit}>
          <div className="card-title-row">
            <span className="icon-badge gold">
              <UserPlus size={18} />
            </span>
            <div>
              <h3>{t("Register New Admin", "नया एडमिन रजिस्टर करें")}</h3>
              <small>{t("2FA Email OTP is automatically enabled", "2FA ईमेल OTP अपने आप चालू रहेगा")}</small>
            </div>
          </div>

          <label>
            {t("Full Name *", "पूरा नाम *")}
            <div className="admin-reg-input-wrap">
              <User size={16} />
              <input
                id="admin-reg-name"
                type="text"
                required
                placeholder="e.g. Niranjan Vishwakarma"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
          </label>

          <label>
            {t("Admin Email Address *", "एडमिन ईमेल पता *")}
            <div className="admin-reg-input-wrap">
              <Mail size={16} />
              <input
                type="email"
                required
                placeholder="e.g. niranjan7524894369@gmail.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
          </label>

          <label>
            {t("Mobile Number (Optional)", "मोबाइल नंबर (वैकल्पिक)")}
            <div className="admin-reg-input-wrap">
              <Phone size={16} />
              <input
                type="tel"
                placeholder="10-digit mobile number"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
          </label>

          <label>
            {t("Password * (min 6 characters)", "पासवर्ड * (कम से कम 6 अक्षर)")}
            <div className="admin-reg-input-wrap">
              <Lock size={16} />
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                placeholder="Create a strong password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
              <button
                type="button"
                className="pw-toggle-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </label>

          <label>
            {t("Confirm Password *", "पासवर्ड दोबारा दर्ज करें *")}
            <div className="admin-reg-input-wrap">
              <Lock size={16} />
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                placeholder="Re-enter password"
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
              />
            </div>
          </label>

          <div className="admin-otp-info-note">
            <ShieldCheck size={15} />
            <span>
              {t(
                "When this admin signs in, a 6-digit OTP will be sent directly to their registered email.",
                "जब यह एडमिन लॉगिन करेगा, तो उसके ईमेल पर तुरंत 6-अंकों का OTP जाएगा।"
              )}
            </span>
          </div>

          <button type="submit" className="btn btn-gold full" disabled={busy}>
            {busy ? (
              t("Registering Admin...", "रजिस्टर हो रहा है...")
            ) : (
              <>
                <UserPlus size={16} />
                {t("Register Admin Account", "एडमिन रजिस्टर करें")}
              </>
            )}
          </button>
        </form>

        {/* Right: List of Registered Admins */}
        <section className="admin-reg-list-card">
          <div className="card-title-row">
            <span className="icon-badge blue">
              <ShieldCheck size={18} />
            </span>
            <div>
              <h3>
                {t("Registered Admin Accounts", "रजिस्टर्ड एडमिन खाते")} ({admins.length})
              </h3>
              <small>
                {t(
                  "Manage passwords or delete any other admin account. Your own active session cannot be deleted.",
                  "किसी भी अन्य एडमिन का पासवर्ड बदलें या अकाउंट हटाएं। अपना सक्रिय लॉगिन अकाउंट आप डिलीट नहीं कर सकते।"
                )}
              </small>
            </div>
          </div>

          {loading ? (
            <p className="loading-state">{t("Loading admin accounts...", "एडमिन खाते लोड हो रहे हैं...")}</p>
          ) : admins.length === 0 ? (
            <div className="empty-state">
              <ShieldCheck size={36} />
              <p>{t("No admin accounts found.", "कोई एडमिन खाता नहीं मिला।")}</p>
            </div>
          ) : (
            <div className="admin-accounts-grid">
              {admins.map((admin) => {
                const isSelf =
                  String(admin._id) === String(currentAdmin?._id || currentAdmin?.id) ||
                  admin.email?.toLowerCase() === currentAdmin?.email?.toLowerCase();

                return (
                  <article key={admin._id} className="admin-account-card">
                    <div className="admin-account-top">
                      <div className="admin-avatar-circle">
                        {admin.profileImageUrl ? (
                          <img src={admin.profileImageUrl} alt={admin.name} />
                        ) : (
                          <span>{(admin.name || "A").charAt(0).toUpperCase()}</span>
                        )}
                      </div>
                      <div className="admin-account-identity">
                        <div className="admin-name-badges">
                          <h4>{admin.name}</h4>
                          {admin.isPermanent && (
                            <span className="badge-permanent">
                              <ShieldCheck size={11} /> {t("Permanent", "स्थायी")}
                            </span>
                          )}
                          {isSelf && (
                            <span className="badge-self">{t("You", "आप")}</span>
                          )}
                        </div>
                        <p className="admin-email-text">
                          <Mail size={13} /> {admin.email}
                        </p>
                      </div>
                    </div>

                    <div className="admin-account-meta">
                      <span>
                        <Phone size={13} /> {admin.phone || t("No phone", "फोन नहीं")}
                      </span>
                      <span>
                        <Calendar size={13} /> {t("Added:", "जोड़ा गया:")} {formatDate(admin.createdAt)}
                      </span>
                      <span className="otp-enabled-chip">
                        2FA OTP: {t("Active", "सक्रिय")}
                      </span>
                    </div>

                    <div className="admin-account-actions">
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => openPasswordModal(admin)}
                      >
                        <KeyRound size={13} />
                        {t("Change Password", "पासवर्ड बदलें")}
                      </button>

                      {!isSelf && admins.length > 1 ? (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDeleteAdmin(admin)}
                          disabled={deletingId === admin._id}
                        >
                          <Trash2 size={13} />
                          {deletingId === admin._id
                            ? t("Removing...", "हटाया जा रहा है...")
                            : t("Delete Admin", "एडमिन हटाएं")}
                        </button>
                      ) : (
                        <span
                          className="admin-protected-label"
                          title="You cannot delete your own active session or the last remaining admin"
                        >
                          <Lock size={12} />
                          {isSelf
                            ? t("Active Session", "सक्रिय खाता")
                            : t("Last Admin", "अंतिम एडमिन")}
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Change Admin Password Modal */}
      {passwordTarget && (() => {
        const isTargetSelf =
          String(passwordTarget._id) === String(currentAdmin?._id || currentAdmin?.id) ||
          passwordTarget.email?.toLowerCase() === currentAdmin?.email?.toLowerCase();

        return (
          <div className="admin-pw-modal-backdrop" onClick={closePasswordModal}>
            <div className="admin-pw-modal" onClick={(e) => e.stopPropagation()}>
              <header className="admin-pw-modal-header">
                <div>
                  <h3>{t("Change Admin Password", "एडमिन पासवर्ड बदलें")}</h3>
                  <p>{passwordTarget.email}</p>
                </div>
                <button
                  type="button"
                  className="admin-pw-close-btn"
                  onClick={closePasswordModal}
                  aria-label="Close"
                >
                  <X size={18} />
                </button>
              </header>

              <form onSubmit={handlePasswordChangeSubmit} className="admin-pw-modal-body">
                {pwError && (
                  <div className="error-message" role="alert" style={{ marginBottom: "14px" }}>
                    <AlertCircle size={16} />
                    <span>{pwError}</span>
                  </div>
                )}

                {isTargetSelf && (
                  <label>
                    {t("Current Password *", "वर्तमान पासवर्ड *")}
                    <div className="admin-reg-input-wrap">
                      <Lock size={16} />
                      <input
                        type={showModalPw ? "text" : "password"}
                        required
                        placeholder="Enter current password"
                        value={pwForm.currentPassword}
                        onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                      />
                    </div>
                  </label>
                )}

                <label>
                  {t("New Password * (min 6 chars)", "नया पासवर्ड * (कम से कम 6 अक्षर)")}
                  <div className="admin-reg-input-wrap">
                    <KeyRound size={16} />
                    <input
                      type={showModalPw ? "text" : "password"}
                      required
                      minLength={6}
                      placeholder="Enter new password"
                      value={pwForm.newPassword}
                      onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                    />
                    <button
                      type="button"
                      className="pw-toggle-btn"
                      onClick={() => setShowModalPw((prev) => !prev)}
                      aria-label={showModalPw ? "Hide password" : "Show password"}
                    >
                      {showModalPw ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </label>

                <label>
                  {t("Confirm New Password *", "नया पासवर्ड दोबारा दर्ज करें *")}
                  <div className="admin-reg-input-wrap">
                    <Lock size={16} />
                    <input
                      type={showModalPw ? "text" : "password"}
                      required
                      minLength={6}
                      placeholder="Re-enter new password"
                      value={pwForm.confirmPassword}
                      onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                    />
                  </div>
                </label>

                <footer className="admin-pw-modal-footer">
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={closePasswordModal}
                    disabled={pwBusy}
                  >
                    {t("Cancel", "रद्द करें")}
                  </button>
                  <button type="submit" className="btn btn-gold btn-sm" disabled={pwBusy}>
                    {pwBusy
                      ? t("Updating...", "अपडेट हो रहा है...")
                      : t("Update Password", "पासवर्ड अपडेट करें")}
                  </button>
                </footer>
              </form>
            </div>
          </div>
        );
      })()}
    </main>
  );
}
