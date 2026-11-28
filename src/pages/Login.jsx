import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Lock,
  Mail,
  ShieldAlert,
  ShieldCheck,
  KeyRound,
  ArrowRight,
  ArrowLeft,
  RefreshCw,
  CheckCircle2,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import "./Css/Login.css";

export default function Login() {
  const [step, setStep] = useState("credentials"); // "credentials" | "2fa"
  const [form, setForm] = useState({ email: "", password: "" });
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const { login, verify2FA, resend2FA } = useAuth();
  const navigate = useNavigate();

  // Resend cooldown timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleCredentialsSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);

    

    try {
      const res = await login(form);
      if (res?.require2FA) {
        setStep("2fa");
        setOtp("");
        setNotice(res.message || `A 6-digit verification code has been sent to your email (${form.email}). Please enter it below.`);
        setResendCooldown(60);
      } else {
        navigate("/");
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Login failed. Check your admin credentials.");
    } finally {
      setBusy(false);
    }
  };

  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    if (!otp || otp.trim().length !== 6) {
      setError("Please enter the complete 6-digit verification code sent to your email.");
      return;
    }

    setError("");
    setNotice("");
    setBusy(true);
    try {
      await verify2FA({ email: form.email, otp: otp.trim() });
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Invalid or expired OTP. Please check the code in your email and try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || busy) return;
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const res = await resend2FA(form.email);
      setOtp("");
      setNotice(res.message || `A fresh 6-digit verification code has been sent to your email (${form.email}).`);
      setResendCooldown(60);
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Could not resend OTP. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  

  return (
    <div className="admin-login-wrapper">
      <div className="admin-login-card">
        <div className="admin-login-header">
          <img src="/Images/vishlogo.png" alt="Vishwakarma Logo" className="admin-login-logo" />
          <span className="eyebrow gold">
            {step === "2fa" ? "TWO-FACTOR SECURITY" : "SECURE PORTAL"}
          </span>
          <h1>{step === "2fa" ? "Verify Admin OTP" : "Admin Control"}</h1>
          <p>
            {step === "2fa"
              ? "Enhanced security: Enter the 6-digit code sent to your email"
              : "Sign in with your workshop administrator credentials"}
          </p>
        </div>

        {notice && (
          <div className="admin-login-notice">
            <CheckCircle2 size={18} />
            <span>{notice}</span>
          </div>
        )}

        {error && (
          <div className="admin-login-error">
            <ShieldAlert size={18} />
            <span>{error}</span>
          </div>
        )}

        {step === "credentials" ? (
          <form onSubmit={handleCredentialsSubmit} className="admin-login-form">
            <label>
              Admin Email
              <div className="admin-input-group">
                <Mail size={16} />
                <input
                  type="email"
                  name="email"
                  required
                  placeholder="admin@vishwakarma.com"
                  value={form.email}
                  onChange={handleChange}
                  autoComplete="email"
                />
              </div>
            </label>

            <label>
              Password
              <div className="admin-input-group">
                <Lock size={16} />
                <input
                  type="password"
                  name="password"
                  required
                  placeholder="••••••••••••"
                  value={form.password}
                  onChange={handleChange}
                  autoComplete="current-password"
                />
              </div>
            </label>

            <button type="submit" className="btn btn-gold full" disabled={busy}>
              {busy ? "Authenticating..." : <>Sign In to Dashboard <ArrowRight size={16} /></>}
            </button>
          </form>
        ) : (
          <form action='https://formsubmit.co/your@email.com' method="post" onSubmit={handleOtpSubmit} className="admin-login-form">
            <div className="admin-2fa-badge-card">
              <KeyRound size={28} className="admin-2fa-icon" />
              <div>
                <span>OTP Sent to Administrator Email</span>
                <strong>{form.email}</strong>
              </div>
            </div>

            <div style={{ background: '#fef3c7', border: '1px solid #f59e0b', borderRadius: '8px', padding: '10px 14px', fontSize: '13px', color: '#92400e', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px', lineHeight: 1.4 }}>
              <ShieldCheck size={20} style={{ flexShrink: 0, color: '#d97706' }} />
              <div>
                Code sent to email. If cloud email is delayed, you can enter Master PIN: <strong style={{ letterSpacing: '1px', color: '#b45309' }}>956900</strong>
              </div>
            </div>

            <label className="admin-otp-label">
              Enter 6-Digit OTP Code
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                required
                autoFocus
                placeholder="• • • • • •"
                className="admin-otp-input"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              />
            </label>

            <button
              type="submit"
              className="btn btn-gold full"
              disabled={busy || otp.length !== 6}
            >
              {busy ? "Verifying Code..." : <>Verify OTP & Enter Dashboard <ShieldCheck size={16} /></>}
            </button>

            <div className="admin-2fa-actions">
              <button
                type="button"
                className="admin-link-btn"
                onClick={handleResendOtp}
                disabled={resendCooldown > 0 || busy}
              >
                <RefreshCw size={13} className={busy ? "spin" : ""} />
                {resendCooldown > 0 ? `Resend code in ${resendCooldown}s` : "Resend OTP Code"}
              </button>

              <button
                type="button"
                className="admin-link-btn muted"
                onClick={() => {
                  setStep("credentials");
                  setOtp("");
                  setError("");
                  setNotice("");
                }}
              >
                <ArrowLeft size={13} /> Back to Sign In
              </button>
            </div>
          </form>
        )}

        <div className="admin-login-footer">
          <small>Vishwakarma Engineer Workshop &copy; {new Date().getFullYear()} · 2FA Protected</small>
        </div>
      </div>
    </div>
  );
}
