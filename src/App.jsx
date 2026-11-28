import React, { useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { LanguageProvider } from "./context/LanguageContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Header from "./components/Header";
import Sidebar from "./components/Sidebar";
import Dashboard from "./pages/Dashboard";
import Products from "./pages/Products";
import ShareAnalytics from "./pages/ShareAnalytics";
import Orders from "./pages/Orders";
import ArchivedOrders from "./pages/ArchivedOrders";
import OfflineSales from "./pages/OfflineSales";
import Inventory from "./pages/Inventory";
import WorkerManagement from "./pages/WorkerManagement";
import AdminWorkers from "./pages/AdminWorkers";
import Reviews from "./pages/Reviews";
import Invoices from "./pages/Invoices";
import Quotations from "./pages/Quotations";
import ReturnRefundManagement from "./pages/ReturnRefundManagement";
import Login from "./pages/Login";
import "./App.css";

function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="admin-app-layout">
      <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <main className="admin-app-main">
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
      </main>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <LanguageProvider>
        <AuthProvider>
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
        </AuthProvider>
      </LanguageProvider>
    </BrowserRouter>
  );
}
