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
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import "./Css/Sidebar.css";

export default function Sidebar({ isOpen, onClose }) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const navItems = [
    { label: "Dashboard", path: "/", icon: LayoutDashboard },
    { label: "Products", path: "/products", icon: Package },
    { label: "Product Shares", path: "/shares", icon: Share2 },
    { label: "Orders", path: "/orders", icon: ClipboardList },
    { label: "Returns & Refunds", path: "/returns-refunds", icon: RotateCcw },
    { label: "Billing & Invoices", path: "/invoices", icon: FileText },
    { label: "Quotations", path: "/quotations", icon: Calculator },
    { label: "Cancelled", path: "/archived-orders", icon: Archive },
    { label: "Offline Sales", path: "/offline-sales", icon: IndianRupee },
    { label: "Inventory", path: "/inventory", icon: Boxes },
    { label: "Reviews", path: "/reviews", icon: Star },
    { label: "Workers", path: "/workers", icon: Users },
    { label: "Staff Directory", path: "/staff", icon: Contact2 },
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
          <span className="sidebar-section-title">ADMIN CONTROLS</span>
          <button
            className="sidebar-close-btn"
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="admin-sidebar-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                className={({ isActive }) =>
                  `admin-sidebar-link ${isActive ? "active" : ""}`
                }
                onClick={onClose}
              >
                <Icon size={18} className="sidebar-link-icon" />
                <span className="sidebar-link-text">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="admin-sidebar-footer">
          <button
            className="admin-sidebar-logout-btn"
            type="button"
            onClick={handleLogout}
            title="Log out from Admin Panel"
          >
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
