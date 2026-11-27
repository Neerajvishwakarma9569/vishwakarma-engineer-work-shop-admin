import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  IndianRupee,
  Package,
  ClipboardList,
  Archive,
  Boxes,
  Users,
  Contact2,
  TrendingUp,
  Clock,
  CheckCircle2,
  XCircle,
  ArrowRight,
  RefreshCw,
} from "lucide-react";
import api from "../services/api";
import "./Css/Dashboard.css";

export default function Dashboard() {
  const [orders, setOrders] = useState([]);
  const [archivedOrders, setArchivedOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [offlineSummary, setOfflineSummary] = useState({ cashReceived: 0, balanceDue: 0, totalCost: 0, profit: 0, entries: 0 });
  const [inventorySummary, setInventorySummary] = useState({ materials: 0, purchasedQuantity: 0, usedQuantity: 0, remainingQuantity: 0, purchaseCost: 0 });
  const [workersCount, setWorkersCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);

    try {
      const [productsRes, ordersRes, archivedRes, offlineRes, inventoryRes, workersRes] = await Promise.allSettled([
        api.get("/products"),
        api.get("/orders"),
        api.get("/orders/archived"),
        api.get("/offline-earnings"),
        api.get("/material-inventory"),
        api.get("/workers"),
      ]);

      if (productsRes.status === "fulfilled") setProducts(productsRes.value.data || []);
      if (ordersRes.status === "fulfilled") setOrders(ordersRes.value.data || []);
      if (archivedRes.status === "fulfilled") setArchivedOrders(Array.isArray(archivedRes.value.data) ? archivedRes.value.data : []);
      if (offlineRes.status === "fulfilled") {
        setOfflineSummary(offlineRes.value.data.summary || { cashReceived: 0, balanceDue: 0, totalCost: 0, profit: 0, entries: 0 });
      }
      if (inventoryRes.status === "fulfilled") {
        setInventorySummary(inventoryRes.value.data.summary || { materials: 0, purchasedQuantity: 0, usedQuantity: 0, remainingQuantity: 0, purchaseCost: 0 });
      }
      if (workersRes.status === "fulfilled") {
        const list = workersRes.value.data.workers || [];
        setWorkersCount(list.length);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const metrics = (() => {
    const earningOrders = orders.filter(
      (order) => order.paymentStatus === "paid" && order.status !== "cancelled",
    );
    const onlineEarning = earningOrders
      .filter((order) => order.paymentMethod === "online")
      .reduce((sum, order) => sum + Number(order.totalAmount || 0), 0);
    const orderOfflineEarning = earningOrders
      .filter((order) => ["offline", "cash-on-delivery"].includes(order.paymentMethod) ||
        (!order.paymentMethod && !order.razorpayPaymentId))
      .reduce((sum, order) => sum + Number(order.totalAmount || 0), 0);
    const offlineEarning = orderOfflineEarning + (offlineSummary.cashReceived || 0);
    const earnedCost = earningOrders.reduce((sum, order) => {
      const itemCost = (order.items || []).reduce((itemSum, item) => {
        if (item.costPrice === null || item.costPrice === undefined) return itemSum;
        return itemSum + Number(item.costPrice || 0) * Number(item.quantity || 0);
      }, 0);
      return sum + itemCost;
    }, 0);
    const totalEarning = onlineEarning + offlineEarning;
    const profit = totalEarning - earnedCost + (offlineSummary.profit || 0);

    return {
      onlineEarning,
      offlineEarning,
      totalEarning,
      profit,
      pending: orders.filter((order) => order.status === "pending").length,
      confirmed: orders.filter((order) => order.status === "confirmed").length,
      completed: orders.filter((order) => ["completed", "delivered"].includes(order.status)).length,
      cancelled: orders.filter((order) => order.status === "cancelled").length + archivedOrders.length,
    };
  })();

  const formatCurrency = (amount) =>
    `₹${Number(amount || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

  return (
    <main className="dashboard-page container section">
      <div className="dashboard-header">
        <div className="page-heading">
          <span className="eyebrow">WORKSHOP OVERVIEW</span>
          <h1>Admin Dashboard</h1>
          <p>Real-time analytics, order tracking, inventory, and workshop management.</p>
        </div>
        <button
          className="btn btn-outline btn-sm dashboard-refresh-btn"
          onClick={() => loadData(true)}
          disabled={refreshing || loading}
        >
          <RefreshCw size={15} className={refreshing ? "spinning" : ""} />
          <span>{refreshing ? "Refreshing..." : "Refresh Data"}</span>
        </button>
      </div>

      <section className="dashboard-finance-grid" aria-label="Financial and order statistics">
        <div className="finance-card">
          <span className="finance-label">Online Earnings</span>
          <strong className="finance-value">{formatCurrency(metrics.onlineEarning)}</strong>
          <small className="finance-sub">Razorpay & Online</small>
        </div>
        <div className="finance-card">
          <span className="finance-label">Offline Earnings</span>
          <strong className="finance-value">{formatCurrency(metrics.offlineEarning)}</strong>
          <small className="finance-sub">Direct cash & workshop</small>
        </div>
        <div className="finance-card highlight">
          <span className="finance-label">Total Revenue</span>
          <strong className="finance-value">{formatCurrency(metrics.totalEarning)}</strong>
          <small className="finance-sub">Gross revenue combined</small>
        </div>
        <div className={`finance-card ${metrics.profit < 0 ? "loss" : "profit"}`}>
          <span className="finance-label">{metrics.profit < 0 ? "Net Loss" : "Net Profit"}</span>
          <strong className="finance-value">{formatCurrency(Math.abs(metrics.profit))}</strong>
          <small className="finance-sub">Revenue minus costs</small>
        </div>
        <div className="finance-card">
          <span className="finance-label"><Clock size={14} /> Pending</span>
          <strong className="finance-value">{metrics.pending}</strong>
          <small className="finance-sub">Awaiting confirmation</small>
        </div>
        <div className="finance-card">
          <span className="finance-label"><TrendingUp size={14} /> Confirmed</span>
          <strong className="finance-value">{metrics.confirmed}</strong>
          <small className="finance-sub">In progress</small>
        </div>
        <div className="finance-card">
          <span className="finance-label"><CheckCircle2 size={14} /> Delivered</span>
          <strong className="finance-value">{metrics.completed}</strong>
          <small className="finance-sub">Successfully fulfilled</small>
        </div>
        <div className="finance-card">
          <span className="finance-label"><XCircle size={14} /> Cancelled</span>
          <strong className="finance-value">{metrics.cancelled}</strong>
          <small className="finance-sub">Orders & archived</small>
        </div>
      </section>

      <section className="dashboard-modules-grid">
        <div className="module-card">
          <div className="module-header">
            <div className="module-icon-wrap" style={{ background: "#e0f2fe", color: "#0369a1" }}>
              <Package size={22} />
            </div>
            <div>
              <h3>Products Catalogue</h3>
              <p>{products.length} products published</p>
            </div>
          </div>
          <p className="module-desc">Add new wrought iron gates, railings, furniture, and manage pricing & stock.</p>
          <Link to="/products" className="module-link">
            <span>Manage Products</span>
            <ArrowRight size={16} />
          </Link>
        </div>

        <div className="module-card">
          <div className="module-header">
            <div className="module-icon-wrap" style={{ background: "#fef3c7", color: "#b45309" }}>
              <ClipboardList size={22} />
            </div>
            <div>
              <h3>Live Customer Orders</h3>
              <p>{orders.length} orders total</p>
            </div>
          </div>
          <p className="module-desc">Track shipment timelines, update status, view delivery details and payments.</p>
          <Link to="/orders" className="module-link">
            <span>Manage Orders</span>
            <ArrowRight size={16} />
          </Link>
        </div>

        <div className="module-card">
          <div className="module-header">
            <div className="module-icon-wrap" style={{ background: "#fee2e2", color: "#b91c1c" }}>
              <Archive size={22} />
            </div>
            <div>
              <h3>Cancelled Archive</h3>
              <p>{archivedOrders.length} archived orders</p>
            </div>
          </div>
          <p className="module-desc">Review customer cancellation snapshots, edit details or permanently remove.</p>
          <Link to="/archived-orders" className="module-link">
            <span>View Archive</span>
            <ArrowRight size={16} />
          </Link>
        </div>

        <div className="module-card">
          <div className="module-header">
            <div className="module-icon-wrap" style={{ background: "#dcfce7", color: "#15803d" }}>
              <IndianRupee size={22} />
            </div>
            <div>
              <h3>Offline Client Sales</h3>
              <p>{formatCurrency(offlineSummary.balanceDue)} pending due</p>
            </div>
          </div>
          <p className="module-desc">Record custom project client payments, material costs, advance, and due balance.</p>
          <Link to="/offline-sales" className="module-link">
            <span>Manage Offline Sales</span>
            <ArrowRight size={16} />
          </Link>
        </div>

        <div className="module-card">
          <div className="module-header">
            <div className="module-icon-wrap" style={{ background: "#f3e8ff", color: "#7e22ce" }}>
              <Boxes size={22} />
            </div>
            <div>
              <h3>Material Inventory</h3>
              <p>{inventorySummary.materials} materials tracked</p>
            </div>
          </div>
          <p className="module-desc">Track raw steel, paints, welding rods, purchase invoices, and log usage per job.</p>
          <Link to="/inventory" className="module-link">
            <span>Manage Inventory</span>
            <ArrowRight size={16} />
          </Link>
        </div>

        <div className="module-card">
          <div className="module-header">
            <div className="module-icon-wrap" style={{ background: "#f1f5f9", color: "#334155" }}>
              <Users size={22} />
            </div>
            <div>
              <h3>Workshop Staff</h3>
              <p>{workersCount} active workers</p>
            </div>
          </div>
          <p className="module-desc">Manage daily worker attendance, monthly salaries, advance payments, and staff directory.</p>
          <div className="module-multi-links">
            <Link to="/workers" className="module-link">
              <span>Attendance & Salaries</span>
              <ArrowRight size={14} />
            </Link>
            <Link to="/staff" className="module-link secondary">
              <span>Staff Profiles & UPI</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      {orders.length > 0 && (
        <section className="dashboard-recent-orders">
          <div className="recent-header">
            <h2>Recent Customer Orders</h2>
            <Link to="/orders" className="text-link">View all orders &rarr;</Link>
          </div>
          <div className="recent-table-wrap">
            <table className="recent-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Total Amount</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {orders.slice(0, 5).map((order) => (
                  <tr key={order._id}>
                    <td><strong>#{order._id.slice(-6).toUpperCase()}</strong></td>
                    <td>{order.user?.name || order.customerName || "Customer"}</td>
                    <td>{formatCurrency(order.totalAmount)}</td>
                    <td>
                      <span className={`status-badge payment-${order.paymentStatus || "pending"}`}>
                        {order.paymentStatus || "pending"}
                      </span>
                    </td>
                    <td>
                      <span className={`status-badge order-${order.status}`}>
                        {order.status}
                      </span>
                    </td>
                    <td>{order.createdAt ? new Date(order.createdAt).toLocaleDateString("en-IN") : "N/A"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </main>
  );
}
