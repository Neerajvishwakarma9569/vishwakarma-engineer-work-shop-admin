import React, { useEffect, useState } from "react";
import {
  Archive,
  Search,
  Pencil,
  Trash2,
  UserRound,
  X,
  AlertCircle,
  CheckCircle2,
  ZoomIn,
} from "lucide-react";
import api from "../services/api";
import ImageZoomModal from "../components/ImageZoomModal";
import "./Css/ArchivedOrders.css";

export default function ArchivedOrders() {
  const [archivedOrders, setArchivedOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [editingOrder, setEditingOrder] = useState(null);
  const [editForm, setEditForm] = useState({ name: "", email: "", phone: "" });
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingId, setDeletingId] = useState("");

  // Zoom modal state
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

  const loadArchived = async () => {
    try {
      const { data } = await api.get("/orders/archived");
      setArchivedOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load cancelled order archive.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadArchived();
  }, []);

  const openCustomerEditor = (order) => {
    const customer = order.archive?.customerSnapshot || {};
    setEditForm({
      name: customer.name || order.user?.name || order.customerName || "",
      email: customer.email || order.user?.email || "",
      phone: customer.phone || order.user?.phone || order.phone || "",
    });
    setError("");
    setNotice("");
    setEditingOrder(order);
  };

  const handleSaveCustomer = async (e) => {
    e.preventDefault();
    if (!editingOrder) return;
    setSavingEdit(true);
    setError("");
    setNotice("");
    try {
      const { data } = await api.patch(
        `/orders/archived/${editingOrder._id}/customer`,
        editForm
      );
      const userId = String(data.user.id);
      setArchivedOrders((current) =>
        current.map((order) => {
          const linkedUserId =
            order.archive?.customerSnapshot?.userId ||
            order.user?._id ||
            order.user?.id ||
            order.user;
          if (String(linkedUserId) !== userId) return order;
          const customer = order.archive?.customerSnapshot || {};
          const user = order.user && typeof order.user === "object" ? order.user : {};
          return {
            ...order,
            user: {
              ...user,
              name: data.user.name,
              email: data.user.email,
              phone: data.user.phone || user.phone || "",
            },
            archive: {
              ...order.archive,
              customerSnapshot: {
                ...customer,
                name: data.user.name,
                email: data.user.email,
                phone: data.user.phone || customer.phone,
              },
            },
          };
        })
      );
      setEditingOrder(null);
      setNotice(data.message || "Customer snapshot details updated.");
    } catch (err) {
      setError(err.response?.data?.message || "Could not update customer details.");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeletePermanent = async (order) => {
    if (
      !window.confirm(
        `Permanently delete archived order #${order._id.slice(-6).toUpperCase()} and its saved details? This action cannot be undone.`
      )
    ) {
      return;
    }
    setError("");
    setNotice("");
    setDeletingId(order._id);
    try {
      const { data } = await api.delete(`/orders/archived/${order._id}`);
      setArchivedOrders((current) => current.filter((item) => item._id !== order._id));
      setNotice(data.message || "Archived order permanently deleted.");
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete archived order.");
    } finally {
      setDeletingId("");
    }
  };

  const searchTerm = search.trim().toLowerCase();
  const filteredOrders = archivedOrders.filter((order) => {
    if (!searchTerm) return true;
    const customer = order.archive?.customerSnapshot || {};
    const text = [
      order._id,
      customer.name,
      customer.email,
      customer.phone,
      customer.address,
      order.customerName,
      order.phone,
      order.cancellation?.cancelledByName,
      order.cancellation?.cancelledByEmail,
      order.archive?.deletedBy?.name,
      order.archive?.deletedBy?.email,
      ...(order.items || []).map((item) => item.name),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return text.includes(searchTerm);
  });

  return (
    <main className="archived-orders-page container section">
      <div className="page-heading">
        <span className="eyebrow">REMOVED ORDERS AUDIT</span>
        <h1>Cancelled Orders Archive</h1>
        <p>Permanent record of cancelled and removed customer fabrication orders.</p>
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

      <div className="archive-toolbar">
        <span className="archive-count">Total Archived: {archivedOrders.length}</span>
        <div className="archive-search">
          <Search size={16} />
          <input
            type="text"
            placeholder="Search by ID, customer name, email, phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <p className="loading-state">Loading archive...</p>
      ) : filteredOrders.length === 0 ? (
        <div className="empty-state">
          <Archive size={38} />
          <p>No cancelled orders found in the archive.</p>
        </div>
      ) : (
        <div className="archive-cards-list">
          {filteredOrders.map((order) => {
            const customer = order.archive?.customerSnapshot || order.user || {};
            const cancelledBy = order.cancellation || {};
            const deletedBy = order.archive?.deletedBy || {};

            return (
              <article key={order._id} className="archived-card">
                <header className="archived-card-header">
                  <div>
                    <span className="archive-id-badge">#{order._id.slice(-6).toUpperCase()}</span>
                    <span className="archived-date">
                      Cancelled {cancelledBy.cancelledAt ? new Date(cancelledBy.cancelledAt).toLocaleDateString("en-IN") : "Date unavailable"}
                    </span>
                  </div>
                  <strong className="archived-total">
                    ₹{Number(order.totalAmount || 0).toLocaleString("en-IN")}
                  </strong>
                </header>

                <div className="archived-body">
                  <div className="archived-customer-col">
                    <h4>Customer Snapshot</h4>
                    <p className="customer-name"><strong>{customer.name || "Customer unavailable"}</strong></p>
                    <p>📞 {customer.phone || "No phone"}</p>
                    <p>✉️ {customer.email || "No email"}</p>
                    <p>📍 {customer.address || "No address"}</p>
                  </div>

                  <div className="archived-audit-col">
                    <h4>Audit Trail</h4>
                    <p>
                      Cancelled By:{" "}
                      <strong>
                        {cancelledBy.cancelledByName ||
                          (cancelledBy.cancelledByRole === "admin" ? "Workshop Admin" : "Customer")}
                      </strong>
                    </p>
                    {cancelledBy.reason && <p>Reason: <em>"{cancelledBy.reason}"</em></p>}
                    <p>
                      Archived By:{" "}
                      <strong>{deletedBy.name || "Workshop Admin"}</strong>
                    </p>
                  </div>

                  <div className="archived-items-col">
                    <h4>Ordered Products</h4>
                    <ul className="archived-items-list">
                      {(order.items || []).map((item, idx) => {
                        const img =
                          item.image ||
                          item.product?.image ||
                          (item.product?.images && item.product.images[0]?.url) ||
                          "/Images/vishlogo.png";
                        const productName = item.name || item.product?.name || "Product";
                        const dims = (item.heightCm || item.product?.heightCm) && (item.widthCm || item.product?.widthCm)
                          ? `${item.heightCm || item.product?.heightCm} × ${item.widthCm || item.product?.widthCm} cm`
                          : "";

                        return (
                          <li key={idx} className="archived-item-entry">
                            <div
                              className="archived-item-thumb-wrap"
                              onClick={() =>
                                setZoomModal({
                                  isOpen: true,
                                  imageUrl: img,
                                  title: productName,
                                  category: item.category || item.product?.category,
                                  price: item.price || item.product?.price,
                                  quantity: item.quantity || 1,
                                  dimensions: dims,
                                  materials: item.usedMaterials || item.product?.usedMaterials,
                                })
                              }
                              title="Click to view & zoom image"
                            >
                              <img src={img} alt={productName} />
                              <span className="archived-thumb-hover">
                                <ZoomIn size={12} />
                              </span>
                            </div>
                            <div className="archived-item-info">
                              <strong>{productName}</strong>
                              <span>Qty: {item.quantity || 1} · ₹{Number(item.price || 0).toLocaleString("en-IN")}</span>
                              {dims && <small>{dims}</small>}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>

                <footer className="archived-card-footer">
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => openCustomerEditor(order)}
                  >
                    <Pencil size={13} /> Edit Customer Snapshot
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDeletePermanent(order)}
                    disabled={deletingId === order._id}
                  >
                    <Trash2 size={13} /> Delete Permanently
                  </button>
                </footer>
              </article>
            );
          })}
        </div>
      )}

      {editingOrder && (
        <div className="modal-backdrop">
          <div className="archive-modal">
            <header className="archive-modal-header">
              <h3>Edit Customer Snapshot · #{editingOrder._id.slice(-6).toUpperCase()}</h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setEditingOrder(null)}
              >
                <X size={18} />
              </button>
            </header>

            <form onSubmit={handleSaveCustomer} className="archive-modal-form">
              <label>
                Customer Name
                <input
                  type="text"
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                />
              </label>

              <label>
                Email
                <input
                  type="email"
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                />
              </label>

              <label>
                Phone
                <input
                  type="tel"
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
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
                <button type="submit" className="btn btn-gold" disabled={savingEdit}>
                  {savingEdit ? "Saving..." : "Save Changes"}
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
