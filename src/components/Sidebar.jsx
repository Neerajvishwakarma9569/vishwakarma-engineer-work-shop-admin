import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  ClipboardList,
  Archive,
  IndianRupee,
  Boxes,
  Users,
  Contact2,
  Star,
  FileText,
  Calculator,
  RotateCcw,
  Share2,
  LogOut,
  X,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import "./Css/Sidebar.css";

export default function Sidebar({ isOpen, onClose }) {
  const { logout } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const navSections = [
    {
      title: t("OVERVIEW", "सिस्टम अवलोकन"),
      items: [
        { label: t("Dashboard", "डैशबोर्ड"), path: "/", icon: LayoutDashboard, color: "gold" },
      ],
    },
    {
      title: t("SALES & INVOICING", "बिक्री व बिलिंग"),
      items: [
        { label: t("Orders", "ऑर्डर्स"), path: "/orders", icon: ClipboardList, color: "blue" },
        { label: t("Invoices & Billing", "बिल व इनवॉइस"), path: "/invoices", icon: FileText, color: "emerald" },
        { label: t("Quotations", "कोटेशन"), path: "/quotations", icon: Calculator, color: "purple" },
        { label: t("Returns & Refunds", "रिटर्न व रिफंड"), path: "/returns-refunds", icon: RotateCcw, color: "rose" },
        { label: t("Cancelled Orders", "रद्द ऑर्डर्स"), path: "/archived-orders", icon: Archive, color: "slate" },
        { label: t("Offline Sales", "ऑफलाइन बिक्री"), path: "/offline-sales", icon: IndianRupee, color: "lime" },
      ],
    },
    {
      title: t("CATALOG & MARKETING", "उत्पाद व मार्केटिंग"),
      items: [
        { label: t("Products", "उत्पाद सूची"), path: "/products", icon: Package, color: "amber" },
        { label: t("Product Shares", "शेयर एनालिटिक्स"), path: "/shares", icon: Share2, color: "pink" },
        { label: t("Customer Reviews", "ग्राहक समीक्षा"), path: "/reviews", icon: Star, color: "yellow" },
        { label: t("Raw Materials", "कच्चा माल / इन्वेंटरी"), path: "/inventory", icon: Boxes, color: "cyan" },
      ],
    },
    {
      title: t("STAFF & TEAM", "कारीगर व स्टाफ"),
      items: [
        { label: t("Worker Management", "कारीगर प्रबंधन"), path: "/workers", icon: Users, color: "indigo" },
        { label: t("Staff Directory", "स्टाफ डायरेक्टरी"), path: "/staff", icon: Contact2, color: "teal" },
      ],
    },
  ];

  return (
    <>
      {isOpen && (
        <div
          className="admin-sidebar-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside className={`admin-sidebar ${isOpen ? "open" : ""}`}>
        <div className="admin-sidebar-header">
          <div className="sidebar-brand-pill">
            <ShieldCheck size={14} className="brand-shield" />
            <span className="sidebar-section-title">ADMIN CONTROLS</span>
          </div>
          <button
            className="sidebar-close-btn"
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
          >
            <X size={19} />
          </button>
        </div>

        <nav className="admin-sidebar-nav">
          {navSections.map((sec, idx) => (
            <div key={idx} className="sidebar-group">
              <span className="sidebar-group-title">{sec.title}</span>
              <div className="sidebar-group-items">
                {sec.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.path === "/"}
                      className={({ isActive }) =>
                        `admin-sidebar-link ${item.color} ${isActive ? "active" : ""}`
                      }
                      onClick={onClose}
                    >
                      <span className={`link-icon-box ${item.color}`}>
                        <Icon size={17} />
                      </span>
                      <span className="sidebar-link-text">{item.label}</span>
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="admin-sidebar-footer">
          <button
            className="admin-sidebar-logout-btn"
            type="button"
            onClick={handleLogout}
            title="Log out from Admin Panel"
          >
            <LogOut size={17} />
            <span>{t("Logout", "लॉगआउट")}</span>
          </button>
        </div>
      </aside>
    </>
  );
}
