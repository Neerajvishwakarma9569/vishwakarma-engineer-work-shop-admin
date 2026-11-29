import React, { useState, Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { LanguageProvider } from "./context/LanguageContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Header from "./components/Header";
import Sidebar from "./components/Sidebar";
import MobileBottomNav from "./components/MobileBottomNav";
import "./App.css";

// Lazy-loaded routes for lightning-fast page loading and code splitting
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Products = lazy(() => import("./pages/Products"));
const ShareAnalytics = lazy(() => import("./pages/ShareAnalytics"));
const Orders = lazy(() => import("./pages/Orders"));
const ArchivedOrders = lazy(() => import("./pages/ArchivedOrders"));
const OfflineSales = lazy(() => import("./pages/OfflineSales"));
const Inventory = lazy(() => import("./pages/Inventory"));
const WorkerManagement = lazy(() => import("./pages/WorkerManagement"));
const AdminWorkers = lazy(() => import("./pages/AdminWorkers"));
const Reviews = lazy(() => import("./pages/Reviews"));
const Invoices = lazy(() => import("./pages/Invoices"));
const Quotations = lazy(() => import("./pages/Quotations"));
const ReturnRefundManagement = lazy(() => import("./pages/ReturnRefundManagement"));
const Login = lazy(() => import("./pages/Login"));

function PageLoader() {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "60px 20px",
        color: "#64748b",
        fontSize: "14px",
      }}
    >
      <span>Loading...</span>
    </div>
  );
}

function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="admin-app-layout">
      <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <main className="admin-app-main">
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/products" element={<Products />} />
            <Route path="/product" element={<Navigate to="/products" replace />} />
            <Route path="/shares" element={<ShareAnalytics />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/order" element={<Navigate to="/orders" replace />} />
            <Route path="/returns" element={<Navigate to="/returns-refunds" replace />} />
            <Route path="/returns-refunds" element={<ReturnRefundManagement />} />
            <Route path="/archived-orders" element={<ArchivedOrders />} />
            <Route path="/offline-sales" element={<OfflineSales />} />
            <Route path="/inventory" element={<Inventory />} />
            <Route path="/invoices" element={<Invoices />} />
            <Route path="/invoice" element={<Navigate to="/invoices" replace />} />
            <Route path="/billing" element={<Navigate to="/invoices" replace />} />
            <Route path="/quotations" element={<Quotations />} />
            <Route path="/quotation" element={<Navigate to="/quotations" replace />} />
            <Route path="/reviews" element={<Reviews />} />
            <Route path="/workers" element={<WorkerManagement />} />
            <Route path="/staff" element={<AdminWorkers />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
      <MobileBottomNav sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <LanguageProvider>
        <AuthProvider>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route
                path="/*"
                element={
                  <ProtectedRoute>
                    <AdminLayout />
                  </ProtectedRoute>
                }
              />
            </Routes>
          </Suspense>
        </AuthProvider>
      </LanguageProvider>
    </BrowserRouter>
  );
}
