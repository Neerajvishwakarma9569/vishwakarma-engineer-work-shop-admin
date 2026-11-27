import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Menu,
  X,
  ShieldCheck,
  UserCheck,
  Globe,
  Bell,
  RotateCcw,
  XCircle,
  CheckCircle,
  AlertTriangle,
  ExternalLink,
} from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import api from "../services/api";
import "./Css/Header.css";

export default function Header({ sidebarOpen, setSidebarOpen }) {
  const { lang, toggleLang, t } = useLanguage();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const dropdownRef = useRef(null);

  const fetchNotifications = async () => {
    try {
      const { data } = await api.get("/notifications?limit=20");
      if (Array.isArray(data)) {
        setNotifications(data);
        const unread = data.filter((n) => !n.read).length;
        setUnreadCount(unread);
      }
    } catch {
      // ignore network errors silently in header polling
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 25000); // Poll every 25s
    return () => clearInterval(interval);
  }, []);

  // Handle outside click to close dropdown
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowNotifDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleMarkAllRead = async () => {
    try {
      await api.patch("/notifications/mark-all-read");
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error("Could not mark all as read:", err);
    }
  };

  const handleNotificationClick = async (notif) => {
    if (!notif.read) {
      try {
        await api.patch(`/notifications/${notif._id}/read`);
        setNotifications((prev) =>
          prev.map((n) => (n._id === notif._id ? { ...n, read: true } : n))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch (err) {
        console.error("Could not mark read:", err);
      }
    }

    setShowNotifDropdown(false);

    if (notif.data?.link) {
      navigate(notif.data.link);
    } else if (
      ["return_requested", "return_updated", "cancellation_requested", "cancellation_updated", "refund_processed"].includes(notif.type)
    ) {
      navigate("/returns-refunds");
    } else if (notif.data?.orderId) {
      navigate("/orders");
    }
  };

  const formatNotifTime = (dateStr) => {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    const now = new Date();
    const diffSec = Math.floor((now - date) / 1000);
    if (diffSec < 60) return "Just now";
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    return date.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
  };

  const getNotifIcon = (type) => {
    switch (type) {
      case "return_requested":
        return <RotateCcw size={16} className="notif-item-icon warning" />;
      case "cancellation_requested":
        return <XCircle size={16} className="notif-item-icon danger" />;
      case "refund_processed":
        return <CheckCircle size={16} className="notif-item-icon success" />;
      default:
        return <AlertTriangle size={16} className="notif-item-icon" />;
    }
  };

  return (
    <header className="admin-header">
      <div className="admin-header-left">
        <button
          className="admin-sidebar-toggle"
          type="button"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          aria-label={sidebarOpen ? "Close menu" : "Open menu"}
        >
          {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
        </button>

        <Link to="/" className="admin-header-brand">
          <img
            src="/Images/vishlogo.png"
            alt="Vishwakarma Logo"
            className="admin-header-logo"
          />
          <div className="admin-brand-info">
            <span className="brand-name">Vishwakarma</span>
            <span className="brand-sub">
              <ShieldCheck size={11} /> {t("Admin Control", "एडमिन कंट्रोल")}
            </span>
          </div>
        </Link>
      </div>

      <div className="admin-header-right">
        {/* Real-time Notifications Bell */}
        <div className="admin-notif-wrapper" ref={dropdownRef}>
          <button
            type="button"
            className="admin-notif-btn"
            onClick={() => setShowNotifDropdown(!showNotifDropdown)}
            title="System Notifications"
            aria-label="Notifications"
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span className="admin-notif-badge">{unreadCount > 9 ? "9+" : unreadCount}</span>
            )}
          </button>

          {showNotifDropdown && (
            <div className="admin-notif-dropdown">
              <div className="admin-notif-header">
                <h4>
                  {t("Notifications", "सूचनाएं")} {unreadCount > 0 && `(${unreadCount})`}
                </h4>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    className="admin-notif-clear-btn"
                    onClick={handleMarkAllRead}
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <div className="admin-notif-list">
                {notifications.length > 0 ? (
                  notifications.map((notif) => (
                    <div
                      key={notif._id}
                      className={`admin-notif-item ${!notif.read ? "unread" : ""}`}
                      onClick={() => handleNotificationClick(notif)}
                    >
                      {getNotifIcon(notif.type)}
                      <div className="notif-item-content">
                        <div className="notif-item-title">{notif.title}</div>
                        <div className="notif-item-msg">{notif.message}</div>
                        <div className="notif-item-time">{formatNotifTime(notif.createdAt)}</div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div style={{ padding: "24px", textAlign: "center", color: "#64748b", fontSize: "13px" }}>
                    No notifications yet.
                  </div>
                )}
              </div>

              <div className="admin-notif-footer">
                <Link
                  to="/returns-refunds"
                  onClick={() => setShowNotifDropdown(false)}
                >
                  View Return & Refund Center →
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Language Toggle Button */}
        <button
          type="button"
          className="admin-lang-toggle-btn"
          onClick={toggleLang}
          title={lang === "en" ? "हिंदी में बदलें (Switch to Hindi)" : "Switch to English"}
        >
          <Globe size={15} />
          <span>{lang === "en" ? "हिंदी" : "English"}</span>
        </button>

        <div className="admin-profile-badge">
          <div className="admin-avatar-icon">
            <UserCheck size={18} />
          </div>
          <div className="admin-profile-text">
            <span className="profile-welcome">{t("Welcome", "स्वागत है")}</span>
            <strong className="profile-role">Super Admin</strong>
          </div>
        </div>
      </div>
    </header>
  );
}
