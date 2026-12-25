import React, { useEffect, useState } from "react";
import {
  MapPin,
  PackageCheck,
  Pencil,
  Search,
  Trash2,
  Truck,
  UserRound,
  X,
  XCircle,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  ZoomIn,
  Package,
  FileText,
  CreditCard,
  RefreshCw,
} from "lucide-react";
import api from "../services/api";
import ExcelExportButton from "../components/ExcelExportButton";
import OrderTrackingTimeline from "../components/OrderTrackingTimeline";
import ImageZoomModal from "../components/ImageZoomModal";
import {
  ORDER_STATUS_OPTIONS,
  formatOrderStatus,
  normalizeOrderStatus,
} from "../utils/orderTracking";
import "./Css/Orders.css";

const formatDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
};

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyOrderId, setBusyOrderId] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [editingOrder, setEditingOrder] = useState(null);
  const [trackingForm, setTrackingForm] = useState({
    status: "pending",
    trackingNumber: "",
    expectedDelivery: "",
    trackingMessage: "",
  });
  const [savingTracking, setSavingTracking] = useState(false);

  // Lightbox Zoom Modal State
  const [zoomModal, setZoomModal] = useState({
    isOpen: false,
    imageUrl: "",
    title: "",
    category: "",
    price: "",
    quantity: "",
    dimensions: "",
    materials: "",
  });

  const loadOrders = async () => {
    try {
      const { data } = await api.get("/admin/orders");
      setOrders(Array.isArray(data) ? data : data.orders || []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not load orders.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
    const interval = setInterval(loadOrders, 20000); // Live poll for new orders & payments
    return () => clearInterval(interval);
  }, []);

  const updateStatus = async (order, status) => {
    setError("");
    setNotice("");
    setBusyOrderId(order._id);
    try {
      const { data } = await api.patch(`/orders/${order._id}/status`, { status });
      setOrders((current) =>
        current.map((item) =>
          item._id === order._id
            ? { ...item, ...data.order, user: item.user, items: item.items }
            : item
        )
      );
      setNotice(data.message || "Order status updated.");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not update this order.");
    } finally {
      setBusyOrderId("");
    }
  };

  const openTrackingEditor = (order) => {
    setTrackingForm({
      status: normalizeOrderStatus(order.orderStatus || order.status),
      trackingNumber: order.trackingNumber || "",
      expectedDelivery: formatDate(order.expectedDelivery),
      trackingMessage: "",
    });
    setEditingOrder(order);
    setError("");
    setNotice("");
  };

  const saveTracking = async (event) => {
    event.preventDefault();
    if (!editingOrder) return;

    setError("");
    setNotice("");
    setSavingTracking(true);
    setBusyOrderId(editingOrder._id);
    try {
      const { data } = await api.put(`/admin/orders/status/${editingOrder._id}`, {
        orderStatus: trackingForm.status,
        trackingNumber: trackingForm.trackingNumber,
        expectedDelivery: trackingForm.expectedDelivery || null,
        trackingMessage: trackingForm.trackingMessage,
      });
      setOrders((current) =>
        current.map((item) =>
          item._id === editingOrder._id
            ? { ...item, ...data.order, user: item.user, items: item.items }
            : item
        )
      );
      setEditingOrder(null);
      setNotice(data.message || "Order tracking updated.");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not update order tracking.");
    } finally {
      setSavingTracking(false);
      setBusyOrderId("");
    }
  };

  const handleDownloadInvoice = async (orderId) => {
    try {
      const token = localStorage.getItem("adminToken") || localStorage.getItem("token");
      const res = await fetch(`/api/invoices/order/${orderId}/pdf`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.message || "Invoice PDF not available yet.");
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Invoice-${orderId}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (downloadErr) {
      setError(downloadErr.message || "Failed to download invoice PDF.");
    }
  };

  const cancelOrder = (order) => {
    const refundNotice =
      order.paymentStatus === "paid"
        ? " A refund request will be sent for online payments; the bank/provider controls when funds arrive."
        : "";
    if (window.confirm(`Cancel order #${order._id.slice(-6).toUpperCase()}?${refundNotice}`)) {
      updateStatus(order, "cancelled");
    }
  };

  const archiveOrder = async (order) => {
    if (
      !window.confirm(
        `Delete cancelled order #${order._id.slice(-6).toUpperCase()} from active orders? Customer details will remain in the cancelled archive.`
      )
    ) {
      return;
    }

    setError("");
    setNotice("");
    setBusyOrderId(order._id);
    try {
      const { data } = await api.patch(`/orders/${order._id}/archive`);
      setOrders((current) => current.filter((item) => item._id !== order._id));
      setNotice(data.message || "Cancelled order archived.");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not archive this cancelled order.");
    } finally {
      setBusyOrderId("");
    }
  };

  const visibleOrders = orders.filter((order) => {
    const query = search.trim().toLowerCase();
    const matchesSearch =
      !query ||
      [
        order._id,
        String(order._id || "").slice(-6),
        order.user?.name,
        order.user?.email,
        order.user?.phone,
        order.customerName,
        order.phone,
        order.trackingNumber,
        ...(order.items || []).map((item) => item.name),
      ]
        .filter(Boolean)
        .some((text) => String(text).toLowerCase().includes(query));

    if (!matchesSearch) return false;
    if (statusFilter === "all") return true;
    const s = normalizeOrderStatus(order.orderStatus || order.status);
    return s === statusFilter;
  });

  return (
    <main className="orders-page container section">
      <div className="page-heading">
        <span className="eyebrow">ORDER FULFILLMENT</span>
        <h1>Customer Orders</h1>
        <p>Monitor live fabrication orders, inspect product design photos with interactive zoom, and manage delivery progress.</p>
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

      <div className="orders-toolbar">
        <div className="order-status-tabs">
          {["all", "pending", "confirmed", "in-progress", "shipped", "delivered", "cancelled"].map((st) => (
            <button
              key={st}
              className={`order-tab-btn ${statusFilter === st ? "active" : ""}`}
              onClick={() => setStatusFilter(st)}
            >
              {st === "all" ? `All (${orders.length})` : formatOrderStatus(st)}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
          <div className="orders-search-input">
            <Search size={16} />
            <input
              type="text"
              placeholder="Search order #, customer name, phone, product..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <ExcelExportButton
            defaultMode="online"
            label="Export Excel"
            ordersData={orders}
            onSuccess={(msg) => {
              setError("");
              setNotice(msg);
            }}
            onError={(msg) => {
              setNotice("");
              setError(msg);
            }}
          />

          <button
            type="button"
            className="btn-refresh-orders"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "9px 14px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              background: "#ffffff",
              cursor: "pointer",
              fontSize: "13px",
              fontWeight: 600,
              color: "#334155",
            }}
            onClick={loadOrders}
            title="Refresh Orders"
          >
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
      </div>

      {loading ? (
        <p className="loading-state">Loading active customer orders...</p>
      ) : visibleOrders.length === 0 ? (
        <div className="empty-state">
          <PackageCheck size={38} />
          <p>No orders found for the selected filter.</p>
        </div>
      ) : (
        <div className="orders-cards-list">
          {visibleOrders.map((order) => {
            const customer = order.user || {};
            const customerName = order.customerName || customer.name || "Customer";
            const customerPhone = order.phone || customer.phone || "No phone";
            const customerAddress = order.shippingAddress || customer.address || "Address not specified";
            const isCancelled = order.status === "cancelled";
            const currentStatus = normalizeOrderStatus(order.orderStatus || order.status);

            return (
              <article key={order._id} className="order-manage-card">
                <header className="order-manage-card-header">
                  <div className="order-info-left">
                    <span className="order-tag-num">#{order._id.slice(-6).toUpperCase()}</span>
                    <span className="order-date-text">
                      Placed on {new Date(order.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>

                  <div className="order-info-right">
                    <span className={`status-badge payment-${order.paymentStatus || "pending"}`}>
                      Payment: {order.paymentStatus === "paid" ? "Paid ✓" : "Pending (COD)"}
                    </span>
                    <span className={`status-badge order-${currentStatus}`}>
                      {formatOrderStatus(currentStatus)}
                    </span>
                    {order.paymentStatus === "paid" && order.razorpayPaymentId && (
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px",
                          fontSize: "11px",
                          color: "#15803d",
                          background: "#f0fdf4",
                          padding: "2px 7px",
                          borderRadius: "4px",
                          border: "1px solid #bbf7d0",
                          fontFamily: "monospace",
                        }}
                        title={`Paid online via Razorpay ID: ${order.razorpayPaymentId}`}
                      >
                        <CreditCard size={11} /> {order.razorpayPaymentId}
                      </span>
                    )}
                  </div>
                </header>

                <div className="order-manage-body">
                  <div className="customer-info-box">
                    <div className="customer-header">
                      <UserRound size={16} />
                      <strong>{customerName}</strong>
                    </div>
                    <p className="customer-contact">📞 {customerPhone}</p>
                    {customer.email && <p className="customer-email">✉️ {customer.email}</p>}
                    <p className="customer-addr">
                      <MapPin size={14} />
                      <span>{customerAddress}</span>
                    </p>
                    {order.pinCode && <p className="customer-pincode">📮 PIN: <strong>{order.pinCode}</strong></p>}
                    {order.colony && <p className="customer-sub-loc">Colony: {order.colony}</p>}
                    {order.village && <p className="customer-sub-loc">Village: {order.village}</p>}
                    {customerAddress && customerAddress !== "Address not specified" && (
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(customerAddress)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="map-nav-link"
                      >
                        <ExternalLink size={12} /> Open in Google Maps
                      </a>
                    )}
                  </div>

                  <div className="order-products-box">
                    <div className="order-products-header">
                      <h4>Ordered Products ({order.items?.length || 0})</h4>
                      <small className="order-products-note">Click product image to inspect & zoom</small>
                    </div>

                    <div className="order-items-grid">
                      {(order.items || []).map((item, idx) => {
                        const img =
                          item.image ||
                          item.product?.image ||
                          (item.product?.images && item.product.images[0]?.url) ||
                          (item.product?.images && typeof item.product.images[0] === "string" ? item.product.images[0] : "") ||
                          "/Images/vishlogo.png";
                        const productName = item.name || item.product?.name || "Custom Fabrication Product";
                        const category = item.category || item.product?.category || "Fabrication";
                        const dims = (item.heightCm || item.product?.heightCm) && (item.widthCm || item.product?.widthCm)
                          ? `${item.heightCm || item.product?.heightCm} × ${item.widthCm || item.product?.widthCm} cm`
                          : "";
                        const mats = Array.isArray(item.usedMaterials) && item.usedMaterials.length
                          ? item.usedMaterials.join(", ")
                          : Array.isArray(item.product?.usedMaterials) && item.product.usedMaterials.length
                            ? item.product.usedMaterials.join(", ")
                            : typeof item.usedMaterials === "string" ? item.usedMaterials : "";

                        return (
                          <div key={idx} className="ordered-product-card">
                            <div
                              className="ordered-product-thumb-wrap"
                              onClick={() =>
                                setZoomModal({
                                  isOpen: true,
                                  imageUrl: img,
                                  title: productName,
                                  category,
                                  price: item.price || item.product?.price,
                                  quantity: item.quantity || 1,
                                  dimensions: dims,
                                  materials: mats,
                                })
                              }
                              title="Click to view & zoom image"
                            >
                              <img src={img} alt={productName} className="ordered-product-thumb" />
                              <div className="thumb-zoom-overlay">
                                <ZoomIn size={16} />
                                <span>Zoom</span>
                              </div>
                            </div>

                            <div className="ordered-product-details">
                              <div className="product-name-row">
                                <span className="product-main-name">{productName}</span>
                                <span className="product-category-badge">{category}</span>
                              </div>

                              <div className="product-specs-row">
                                {dims && <span className="product-spec-tag">📐 {dims}</span>}
                                {mats && <span className="product-spec-tag">🔩 {mats}</span>}
                              </div>

                              <div className="product-pricing-row">
                                <span className="product-unit-price">
                                  ₹{Number(item.price || 0).toLocaleString("en-IN")} × {item.quantity || 1}
                                </span>
                                <strong className="product-line-total">
                                  ₹{(Number(item.price || 0) * Number(item.quantity || 1)).toLocaleString("en-IN")}
                                </strong>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="order-total-bar">
                      <span>Total Amount:</span>
                      <strong>₹{Number(order.totalAmount || 0).toLocaleString("en-IN")}</strong>
                    </div>
                  </div>
                </div>

                <div className="order-tracking-preview">
                  <div className="tracking-meta-bar">
                    <div>
                      {order.trackingNumber && (
                        <span className="tracking-number-badge">
                          <Truck size={14} /> Tracking: <strong>{order.trackingNumber}</strong>
                        </span>
                      )}
                      {order.expectedDelivery && (
                        <span className="delivery-date-badge">
                          Est. Delivery: {new Date(order.expectedDelivery).toLocaleDateString("en-IN")}
                        </span>
                      )}
                    </div>
                    {!isCancelled && (
                      <button
                        type="button"
                        className="btn btn-dark btn-sm"
                        onClick={() => openTrackingEditor(order)}
                      >
                        <Pencil size={13} /> Update Tracking & Status
                      </button>
                    )}
                  </div>

                  <OrderTrackingTimeline
                    status={order.orderStatus || order.status}
                    paymentStatus={order.paymentStatus}
                    trackingHistory={order.trackingHistory}
                  />
                </div>

                <footer className="order-manage-card-footer">
                  <div className="order-actions-left">
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => handleDownloadInvoice(order._id)}
                      title="Download Invoice PDF"
                    >
                      <FileText size={14} /> Invoice PDF
                    </button>
                    {!isCancelled ? (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => cancelOrder(order)}
                        disabled={busyOrderId === order._id}
                      >
                        <XCircle size={14} /> Cancel Order
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => archiveOrder(order)}
                        disabled={busyOrderId === order._id}
                      >
                        <Trash2 size={14} /> Move to Archive
                      </button>
                    )}
                  </div>

                  <div className="order-quick-status">
                    <label>
                      Quick Status:
                      <select
                        value={currentStatus}
                        onChange={(e) => updateStatus(order, e.target.value)}
                        disabled={busyOrderId === order._id || isCancelled}
                      >
                        {ORDER_STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </label>
                  </div>
                </footer>
              </article>
            );
          })}
        </div>
      )}

      {editingOrder && (
        <div className="modal-backdrop">
          <div className="tracking-modal">
            <header className="tracking-modal-header">
              <h3>Update Tracking · #{editingOrder._id.slice(-6).toUpperCase()}</h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setEditingOrder(null)}
              >
                <X size={18} />
              </button>
            </header>

            <form onSubmit={saveTracking} className="tracking-modal-form">
              <label>
                Order Status
                <select
                  value={trackingForm.status}
                  onChange={(e) => setTrackingForm({ ...trackingForm, status: e.target.value })}
                >
                  {ORDER_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                  <option value="cancelled">Cancelled</option>
                </select>
              </label>

              <label>
                Tracking / Consignment Number
                <input
                  type="text"
                  placeholder="e.g. VEW-TRK-9842"
                  value={trackingForm.trackingNumber}
                  onChange={(e) => setTrackingForm({ ...trackingForm, trackingNumber: e.target.value })}
                />
              </label>

              <label>
                Estimated Delivery Date
                <input
                  type="date"
                  value={trackingForm.expectedDelivery}
                  onChange={(e) => setTrackingForm({ ...trackingForm, expectedDelivery: e.target.value })}
                />
              </label>

              <label>
                Update Note (visible to customer)
                <textarea
                  rows={2}
                  placeholder="e.g. Iron gate completed welding and sent for powder coating."
                  value={trackingForm.trackingMessage}
                  onChange={(e) => setTrackingForm({ ...trackingForm, trackingMessage: e.target.value })}
                />
              </label>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setEditingOrder(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-gold" disabled={savingTracking}>
                  {savingTracking ? "Saving..." : "Save Tracking Update"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ImageZoomModal
        isOpen={zoomModal.isOpen}
        onClose={() => setZoomModal({ ...zoomModal, isOpen: false })}
        imageUrl={zoomModal.imageUrl}
        title={zoomModal.title}
        category={zoomModal.category}
        price={zoomModal.price}
        quantity={zoomModal.quantity}
        dimensions={zoomModal.dimensions}
        materials={zoomModal.materials}
      />
    </main>
  );
}
