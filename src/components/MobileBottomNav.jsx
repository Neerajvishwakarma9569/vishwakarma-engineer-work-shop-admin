import React from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  ClipboardList,
  FileText,
  Menu,
} from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import "./Css/MobileBottomNav.css";

export default function MobileBottomNav({ sidebarOpen, setSidebarOpen }) {
  const { t } = useLanguage();
  const location = useLocation();

  const isMoreActive =
    sidebarOpen ||
    [
      "/workers",
      "/staff",
      "/quotations",
      "/returns-refunds",
      "/inventory",
      "/offline-sales",
      "/archived-orders",
      "/shares",
      "/reviews",
    ].some((path) => location.pathname === path);

  return (
    <nav className="mobile-app-bottom-nav" aria-label="Mobile Navigation">
      <NavLink
        to="/"
        end
        className={({ isActive }) =>
          `bottom-nav-item ${isActive ? "active gold" : ""}`
        }
        onClick={() => setSidebarOpen(false)}
      >
        <div className="nav-icon-wrap">
          <LayoutDashboard size={20} />
        </div>
        <span className="nav-label">{t("Home", "होम")}</span>
      </NavLink>

      <NavLink
        to="/products"
        className={({ isActive }) =>
          `bottom-nav-item ${isActive ? "active amber" : ""}`
        }
        onClick={() => setSidebarOpen(false)}
      >
        <div className="nav-icon-wrap">
          <Package size={20} />
        </div>
        <span className="nav-label">{t("Products", "उत्पाद")}</span>
      </NavLink>

      <NavLink
        to="/orders"
        className={({ isActive }) =>
          `bottom-nav-item ${isActive ? "active blue" : ""}`
        }
        onClick={() => setSidebarOpen(false)}
      >
        <div className="nav-icon-wrap">
          <ClipboardList size={20} />
        </div>
        <span className="nav-label">{t("Orders", "ऑर्डर्स")}</span>
      </NavLink>

      <NavLink
        to="/invoices"
        className={({ isActive }) =>
          `bottom-nav-item ${isActive ? "active emerald" : ""}`
        }
        onClick={() => setSidebarOpen(false)}
      >
        <div className="nav-icon-wrap">
          <FileText size={20} />
        </div>
        <span className="nav-label">{t("Invoices", "बिलिंग")}</span>
      </NavLink>

      <button
        type="button"
        className={`bottom-nav-item ${isMoreActive ? "active purple" : ""}`}
        onClick={() => setSidebarOpen(!sidebarOpen)}
        aria-label="Toggle All Sections Menu"
      >
        <div className="nav-icon-wrap">
          <Menu size={20} />
        </div>
        <span className="nav-label">{t("Menu", "मेन्यू")}</span>
      </button>
    </nav>
  );
}
