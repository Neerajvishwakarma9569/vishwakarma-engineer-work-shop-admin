import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Plus,
  Trash2,
  Package,
  Search,
  Image as ImageIcon,
  Video,
  Check,
  AlertCircle,
  Share2,
  Pencil,
  X,
  Upload,
  Filter,
  Sparkles,
  RefreshCw,
  Star,
} from "lucide-react";
import api from "../services/api";
import "./Css/Products.css";

const blank = {
  name: "",
  description: "",
  category: "Iron Gates",
  price: "",
  costPrice: "",
  heightCm: "",
  widthCm: "",
  usedMaterials: "",
  discountPercent: "",
  stock: "0",
  featured: false,
};

const CATEGORIES = [
  "Iron Gates",
  "Steel Railings",
  "Railings",
  "Windows & Grills",
  "Grills & Windows",
  "Aluminium",
  "Furniture",
  "Custom Fabrication",
  "Others",
];

export default function Products() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  // Add Product Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [form, setForm] = useState(blank);
  const [imageFiles, setImageFiles] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [videoFile, setVideoFile] = useState(null);
  const [videoPreview, setVideoPreview] = useState("");
  const [busy, setBusy] = useState(false);

  // Edit / Update Product Modal State
  const [editingProduct, setEditingProduct] = useState(null);
  const [editForm, setEditForm] = useState(blank);
  const [editImageFiles, setEditImageFiles] = useState([]);
  const [editImagePreviews, setEditImagePreviews] = useState([]);
  const [editVideoFile, setEditVideoFile] = useState(null);
  const [editVideoPreview, setEditVideoPreview] = useState("");
  const [editBusy, setEditBusy] = useState(false);
  const [editError, setEditError] = useState("");

  // Delete Product Confirmation Modal State
  const [productToDelete, setProductToDelete] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const loadProducts = async () => {
    try {
      setLoading(true);
      const { data } = await api.get("/products");
      setProducts(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load products list.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  // Media Handlers for Add Modal
  const chooseImages = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 10) {
      setError("Please choose no more than 10 product images.");
      e.target.value = "";
      return;
    }
    if (files.some((file) => file.size > 5 * 1024 * 1024)) {
      setError("Each product image must be 5 MB or smaller.");
      e.target.value = "";
      return;
    }
    setError("");
    setImageFiles(files);
    setImagePreviews(files.map((file) => URL.createObjectURL(file)));
  };

  const chooseVideo = (e) => {
    const file = e.target.files?.[0] || null;
    if (file && file.size > 50 * 1024 * 1024) {
      setError("The product video must be 50 MB or smaller.");
      e.target.value = "";
      return;
    }
    setError("");
    setVideoFile(file);
    setVideoPreview(file ? URL.createObjectURL(file) : "");
  };

  const resetAddForm = () => {
    setForm(blank);
    setImageFiles([]);
    setImagePreviews([]);
    setVideoFile(null);
    setVideoPreview("");
    setIsAddModalOpen(false);
  };

  // Submit Add Product Form
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!imageFiles.length) {
      setError("Please choose at least one product image.");
      return;
    }
    setBusy(true);
    setNotice("");
    setError("");
    try {
      const data = new FormData();
      Object.entries(form).forEach(([k, v]) => data.append(k, String(v)));
      imageFiles.forEach((file) => data.append("images", file));
      if (videoFile) data.append("video", videoFile);

      await api.post("/products", data);
      resetAddForm();
      setNotice("Product uploaded and published to catalog successfully!");
      loadProducts();
    } catch (err) {
      setError(err.response?.data?.message || "Upload failed. Please check backend settings.");
    } finally {
      setBusy(false);
    }
  };

  // Open Edit Modal with Pre-populated data
  const openEditModal = (p) => {
    setEditingProduct(p);
    setEditForm({
      name: p.name || "",
      description: p.description || "",
      category: p.category || "Iron Gates",
      price: p.price ?? "",
      costPrice: p.costPrice ?? "",
      heightCm: p.heightCm ?? "",
      widthCm: p.widthCm ?? "",
      usedMaterials: Array.isArray(p.usedMaterials)
        ? p.usedMaterials.join(", ")
        : p.usedMaterials || "",
      discountPercent: p.discountPercent ?? "",
      stock: p.stock ?? "0",
      featured: Boolean(p.featured),
    });
    setEditImageFiles([]);
    setEditImagePreviews([]);
    setEditVideoFile(null);
    setEditVideoPreview("");
    setEditError("");
  };

  const chooseEditImages = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 10) {
      setEditError("Please choose no more than 10 product images.");
      e.target.value = "";
      return;
    }
    if (files.some((file) => file.size > 5 * 1024 * 1024)) {
      setEditError("Each product image must be 5 MB or smaller.");
      e.target.value = "";
      return;
    }
    setEditError("");
    setEditImageFiles(files);
    setEditImagePreviews(files.map((file) => URL.createObjectURL(file)));
  };

  const chooseEditVideo = (e) => {
    const file = e.target.files?.[0] || null;
    if (file && file.size > 50 * 1024 * 1024) {
      setEditError("The product video must be 50 MB or smaller.");
      e.target.value = "";
      return;
    }
    setEditError("");
    setEditVideoFile(file);
    setEditVideoPreview(file ? URL.createObjectURL(file) : "");
  };

  // Handle Product Update
  const handleUpdateProduct = async (e) => {
    e.preventDefault();
    if (!editingProduct) return;

    setEditBusy(true);
    setEditError("");
    try {
      const data = new FormData();
      Object.entries(editForm).forEach(([k, v]) => data.append(k, String(v)));
      if (editImageFiles.length > 0) {
        editImageFiles.forEach((file) => data.append("images", file));
      }
      if (editVideoFile) {
        data.append("video", editVideoFile);
      }

      await api.put(`/products/${editingProduct._id}`, data);
      setNotice(`Product "${editForm.name}" updated successfully!`);
      setEditingProduct(null);
      loadProducts();
    } catch (err) {
      setEditError(err.response?.data?.message || "Failed to update product. Please try again.");
    } finally {
      setEditBusy(false);
    }
  };

  // Open Delete Confirmation Modal
  const openDeleteModal = (p) => {
    setProductToDelete(p);
  };

  // Confirm Delete
  const confirmDelete = async () => {
    if (!productToDelete) return;
    setDeleteBusy(true);
    try {
      await api.delete(`/products/${productToDelete._id}`);
      setNotice(`Product "${productToDelete.name}" deleted successfully.`);
      setProductToDelete(null);
      loadProducts();
    } catch (err) {
      setError(err.response?.data?.message || "Delete failed.");
    } finally {
      setDeleteBusy(false);
    }
  };

  // Extract unique categories from actual products + standard CATEGORIES
  const availableCategories = Array.from(
    new Set([...CATEGORIES, ...products.map((p) => p.category).filter(Boolean)])
  );

  // Filter products by search & category
  const filteredProducts = products.filter((p) => {
    const matchesCategory =
      selectedCategory === "all" ||
      (p.category || "").toLowerCase() === selectedCategory.toLowerCase();

    if (!matchesCategory) return false;

    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name?.toLowerCase().includes(q) ||
      p.category?.toLowerCase().includes(q) ||
      p.description?.toLowerCase().includes(q) ||
      (Array.isArray(p.usedMaterials)
        ? p.usedMaterials.join(" ").toLowerCase().includes(q)
        : String(p.usedMaterials || "").toLowerCase().includes(q))
    );
  });

  return (
    <main className="products-page container section">
      {/* Top Page Heading & Global Add Action */}
      <div className="products-page-header">
        <div className="page-heading">
          <span className="eyebrow"><Sparkles size={13} /> CATALOGUE MANAGEMENT</span>
          <h1>Products Catalog</h1>
          <p>Create new fabricated creations, upload photos & videos, and manage catalog pricing.</p>
        </div>

        <button
          type="button"
          className="btn-add-product-header"
          onClick={() => {
            setError("");
            setIsAddModalOpen(true);
          }}
          title="Add a new product to catalogue"
        >
          <Plus size={18} />
          <span>Add New Product</span>
        </button>
      </div>

      {notice && (
        <div className="notice" role="status">
          <Check size={18} />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div className="error-message" role="alert">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* ============================================================== */}
      {/* 📊 PUBLISHED PRODUCTS FULL-WIDTH TABLE CONTAINER               */}
      {/* ============================================================== */}
      <section className="products-fullwidth-panel">
        <div className="products-panel-toolbar">
          <div className="panel-left-info">
            <h2>Published Products <span className="count-chip">{filteredProducts.length}</span></h2>
            <span className="panel-sub-desc">
              Manage inventory pricing, view stock levels, dimensions, and customer engagement.
            </span>
          </div>

          <div className="panel-right-controls">
            {/* Realtime Search Bar */}
            <div className="product-search-bar">
              <Search size={15} />
              <input
                type="text"
                placeholder="Search products by name, specs..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button
                  type="button"
                  className="clear-search-btn"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Category Filter Dropdown */}
            <div className="product-cat-filter">
              <Filter size={14} />
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                <option value="all">All Categories</option>
                {availableCategories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            {/* + Add New Product Button */}
            <button
              type="button"
              className="btn-add-product-toolbar"
              onClick={() => {
                setError("");
                setIsAddModalOpen(true);
              }}
            >
              <Plus size={16} />
              <span>Add New Product</span>
            </button>

            {/* Refresh Button */}
            <button
              type="button"
              className="btn-refresh-products"
              onClick={loadProducts}
              title="Refresh catalogue"
            >
              <RefreshCw size={15} className={loading ? "spinning" : ""} />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="products-loading-state">
            <RefreshCw size={26} className="spinning" />
            <p>Loading products catalogue...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="empty-state">
            <Package size={44} />
            <h4>No products found</h4>
            <p>
              {search || selectedCategory !== "all"
                ? "No products match your active search or category filter. Try clearing the filter."
                : "No fabricated products have been added to the catalog yet. Click the button below to add your first product."}
            </p>
            <button
              type="button"
              className="btn btn-gold btn-sm"
              onClick={() => {
                setError("");
                setIsAddModalOpen(true);
              }}
            >
              <Plus size={16} />
              <span>Add First Product</span>
            </button>
          </div>
        ) : (
          <div className="products-table-wrapper">
            <table className="products-table">
              <thead>
                <tr>
                  <th style={{ width: "38px" }}>#</th>
                  <th style={{ width: "70px" }}>IMAGE</th>
                  <th>PRODUCT & CATEGORY</th>
                  <th>SELLING PRICE</th>
                  <th>COST & MARGIN</th>
                  <th>STOCK STATUS</th>
                  <th>DIMENSIONS</th>
                  <th>ENGAGEMENT</th>
                  <th className="th-actions">ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((p, idx) => {
                  const img = p.images?.[0]?.url || p.images?.[0] || p.image || "/Images/vishlogo.png";
                  const stockNum = Number(p.stock ?? 0);
                  const isOut = stockNum <= 0;
                  const isLow = !isOut && stockNum <= 3;
                  const selling = Number(p.price || 0);
                  const cost = Number(p.costPrice || 0);
                  const grossProfit = cost > 0 ? selling - cost : null;

                  return (
                    <tr key={p._id} className={isOut ? "row-out-of-stock" : ""}>
                      <td className="td-index">{idx + 1}</td>
                      <td className="td-thumb-col">
                        <div className="prod-thumb-box">
                          <img src={img} alt={p.name} className="table-prod-img" />
                          {p.images?.length > 1 && (
                            <span className="thumb-multi-badge">+{p.images.length - 1}</span>
                          )}
                        </div>
                      </td>
                      <td className="td-title-col">
                        <div className="prod-title-group">
                          <strong className="prod-table-name">{p.name}</strong>
                          <div className="prod-table-meta">
                            <span className="prod-cat-badge">{p.category}</span>
                            {p.featured && (
                              <span className="prod-featured-pill">
                                <Star size={10} /> Featured
                              </span>
                            )}
                            {p.discountPercent > 0 && (
                              <span className="prod-discount-pill">
                                {p.discountPercent}% OFF
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="td-price-col">
                        <strong className="prod-selling-price">
                          ₹{selling.toLocaleString("en-IN")}
                        </strong>
                      </td>
                      <td className="td-cost-col">
                        {cost > 0 ? (
                          <div className="cost-breakdown">
                            <span className="cost-val">Cost: ₹{cost.toLocaleString("en-IN")}</span>
                            {grossProfit !== null && (
                              <span className={`profit-margin-badge ${grossProfit >= 0 ? "positive" : "negative"}`}>
                                {grossProfit >= 0 ? `+₹${grossProfit.toLocaleString("en-IN")}` : `-₹${Math.abs(grossProfit).toLocaleString("en-IN")}`}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="cost-empty">-</span>
                        )}
                      </td>
                      <td className="td-stock-col">
                        <span className={`prod-stock-badge ${isOut ? "out" : isLow ? "low" : "ok"}`}>
                          <span className="stock-dot" />
                          {stockNum} units
                          {isOut ? " (Out)" : isLow ? " (Low)" : ""}
                        </span>
                      </td>
                      <td className="td-dims-col">
                        {p.heightCm && p.widthCm ? (
                          <span className="dims-text">{p.heightCm} × {p.widthCm} cm</span>
                        ) : (
                          <span className="dims-empty">-</span>
                        )}
                      </td>
                      <td className="td-shares-col">
                        <Link
                          to="/shares"
                          className="table-shares-link"
                          title="View product share analytics"
                        >
                          <Share2 size={13} />
                          <span>{p.shareCount || 0} shares</span>
                        </Link>
                      </td>
                      <td className="td-actions-col">
                        <div className="table-actions-group">
                          <button
                            type="button"
                            className="btn-action-icon edit"
                            onClick={() => openEditModal(p)}
                            title="Edit & update product"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            className="btn-action-icon delete"
                            onClick={() => openDeleteModal(p)}
                            title="Delete product"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ============================================================== */}
      {/* ✨ ADD NEW PRODUCT MODAL                                       */}
      {/* ============================================================== */}
      {isAddModalOpen && (
        <div className="admin-product-modal-overlay" onClick={() => !busy && setIsAddModalOpen(false)}>
          <div className="admin-product-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <div className="modal-title-wrap">
                <div className="modal-title-icon add">
                  <Plus size={18} />
                </div>
                <div>
                  <h3>Add New Fabricated Product</h3>
                  <p>Upload photos, set pricing, dimensions, and publish to catalog.</p>
                </div>
              </div>
              <button
                type="button"
                className="admin-modal-close-btn"
                disabled={busy}
                onClick={resetAddForm}
                title="Close"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="admin-modal-body">
                {/* Product Name */}
                <label className="form-group">
                  <span>Product Name *</span>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Royal Laser Cut Wrought Iron Gate"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </label>

                {/* Category & Selling Price */}
                <div className="two-fields">
                  <label className="form-group">
                    <span>Category *</span>
                    <select
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </label>

                  <label className="form-group">
                    <span>Selling Price (₹) *</span>
                    <input
                      type="number"
                      required
                      min="0"
                      step="any"
                      placeholder="e.g. 25000"
                      value={form.price}
                      onChange={(e) => setForm({ ...form, price: e.target.value })}
                    />
                  </label>
                </div>

                {/* Cost Price & Stock */}
                <div className="two-fields">
                  <label className="form-group">
                    <span>Cost Price (₹) (Internal)</span>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      placeholder="e.g. 18000"
                      value={form.costPrice}
                      onChange={(e) => setForm({ ...form, costPrice: e.target.value })}
                    />
                  </label>

                  <label className="form-group">
                    <span>Stock Units Available</span>
                    <input
                      type="number"
                      min="0"
                      value={form.stock}
                      onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    />
                  </label>
                </div>

                {/* Dimensions & Discount */}
                <div className="three-fields">
                  <label className="form-group">
                    <span>Height (cm)</span>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      placeholder="Height"
                      value={form.heightCm}
                      onChange={(e) => setForm({ ...form, heightCm: e.target.value })}
                    />
                  </label>
                  <label className="form-group">
                    <span>Width (cm)</span>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      placeholder="Width"
                      value={form.widthCm}
                      onChange={(e) => setForm({ ...form, widthCm: e.target.value })}
                    />
                  </label>
                  <label className="form-group">
                    <span>Discount (%)</span>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      placeholder="e.g. 10"
                      value={form.discountPercent}
                      onChange={(e) => setForm({ ...form, discountPercent: e.target.value })}
                    />
                  </label>
                </div>

                {/* Materials Used */}
                <label className="form-group">
                  <span>Materials Used</span>
                  <input
                    type="text"
                    placeholder="e.g. Mild Steel (MS), Wrought Iron, 304 SS, Primer Coated"
                    value={form.usedMaterials}
                    onChange={(e) => setForm({ ...form, usedMaterials: e.target.value })}
                  />
                </label>

                {/* Product Description */}
                <label className="form-group">
                  <span>Product Description</span>
                  <textarea
                    rows="3"
                    placeholder="Detailed fabrication specs, finish, rust-protection..."
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                  />
                </label>

                {/* Feature Checkbox */}
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                  />
                  <span>Feature this product on homepage showcase</span>
                </label>

                {/* Media Upload Section */}
                <div className="file-upload-section">
                  <label className="form-group">
                    <span className="file-label-title">
                      <ImageIcon size={16} /> Product Images * (Max 10, max 5MB each)
                    </span>
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={chooseImages}
                      required
                    />
                  </label>

                  {imagePreviews.length > 0 && (
                    <div className="image-previews-grid">
                      {imagePreviews.map((src, i) => (
                        <img key={i} src={src} alt="Preview" className="img-thumbnail-preview" />
                      ))}
                    </div>
                  )}

                  <label className="form-group" style={{ marginTop: "12px" }}>
                    <span className="file-label-title">
                      <Video size={16} /> Product Video (Optional, max 50MB)
                    </span>
                    <input
                      type="file"
                      accept="video/*"
                      onChange={chooseVideo}
                    />
                  </label>

                  {videoPreview && (
                    <div className="video-preview-wrap">
                      <video src={videoPreview} controls className="video-player-preview" />
                    </div>
                  )}
                </div>
              </div>

              <div className="admin-modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={busy}
                  onClick={resetAddForm}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-gold" disabled={busy}>
                  <Plus size={16} />
                  <span>{busy ? "Uploading Product..." : "Save and Publish Product"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* ✏️ EDIT / UPDATE PRODUCT MODAL                                 */}
      {/* ============================================================== */}
      {editingProduct && (
        <div className="admin-product-modal-overlay" onClick={() => !editBusy && setEditingProduct(null)}>
          <div className="admin-product-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <div className="modal-title-wrap">
                <div className="modal-title-icon edit">
                  <Pencil size={18} />
                </div>
                <div>
                  <h3>Update Product: {editingProduct.name}</h3>
                  <p>Modify pricing, stock availability, specifications, or media.</p>
                </div>
              </div>
              <button
                type="button"
                className="admin-modal-close-btn"
                disabled={editBusy}
                onClick={() => setEditingProduct(null)}
                title="Close"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUpdateProduct}>
              <div className="admin-modal-body">
                {editError && (
                  <div className="error-message" style={{ marginBottom: "16px" }}>
                    <AlertCircle size={16} />
                    <span>{editError}</span>
                  </div>
                )}

                {/* Current Media Preview */}
                <div className="current-media-box">
                  <span className="current-media-title">Current Published Images</span>
                  <div className="current-media-grid">
                    {editingProduct.images?.length ? (
                      editingProduct.images.map((im, i) => (
                        <img
                          key={i}
                          src={im.url || im}
                          alt={`Current ${i}`}
                          className="current-media-thumb"
                        />
                      ))
                    ) : editingProduct.image ? (
                      <img src={editingProduct.image} alt="Current" className="current-media-thumb" />
                    ) : (
                      <span style={{ fontSize: "12px", color: "#64748b" }}>No current images</span>
                    )}
                  </div>
                  {editingProduct.videoUrl && (
                    <div style={{ marginTop: "10px" }}>
                      <span className="current-media-title">Current Published Video</span>
                      <video src={editingProduct.videoUrl} controls style={{ width: "100%", maxHeight: "120px", borderRadius: "6px" }} />
                    </div>
                  )}
                </div>

                <label className="form-group">
                  <span>Product Name *</span>
                  <input
                    type="text"
                    required
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  />
                </label>

                <div className="two-fields">
                  <label className="form-group">
                    <span>Category</span>
                    <select
                      value={editForm.category}
                      onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </label>

                  <label className="form-group">
                    <span>Selling Price (₹) *</span>
                    <input
                      type="number"
                      required
                      min="0"
                      step="any"
                      value={editForm.price}
                      onChange={(e) => setEditForm({ ...editForm, price: e.target.value })}
                    />
                  </label>
                </div>

                <div className="two-fields">
                  <label className="form-group">
                    <span>Cost Price (₹)</span>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={editForm.costPrice}
                      onChange={(e) => setEditForm({ ...editForm, costPrice: e.target.value })}
                    />
                  </label>

                  <label className="form-group">
                    <span>Stock Units</span>
                    <input
                      type="number"
                      min="0"
                      value={editForm.stock}
                      onChange={(e) => setEditForm({ ...editForm, stock: e.target.value })}
                    />
                  </label>
                </div>

                <div className="three-fields">
                  <label className="form-group">
                    <span>Height (cm)</span>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={editForm.heightCm}
                      onChange={(e) => setEditForm({ ...editForm, heightCm: e.target.value })}
                    />
                  </label>
                  <label className="form-group">
                    <span>Width (cm)</span>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={editForm.widthCm}
                      onChange={(e) => setEditForm({ ...editForm, widthCm: e.target.value })}
                    />
                  </label>
                  <label className="form-group">
                    <span>Discount (%)</span>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={editForm.discountPercent}
                      onChange={(e) => setEditForm({ ...editForm, discountPercent: e.target.value })}
                    />
                  </label>
                </div>

                <label className="form-group">
                  <span>Materials Used</span>
                  <input
                    type="text"
                    placeholder="e.g. Mild Steel (MS), Wrought Iron, 304 SS"
                    value={editForm.usedMaterials}
                    onChange={(e) => setEditForm({ ...editForm, usedMaterials: e.target.value })}
                  />
                </label>

                <label className="form-group">
                  <span>Product Description</span>
                  <textarea
                    rows="3"
                    value={editForm.description}
                    onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  />
                </label>

                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={editForm.featured}
                    onChange={(e) => setEditForm({ ...editForm, featured: e.target.checked })}
                  />
                  <span>Feature this product on homepage showcase</span>
                </label>

                {/* Optional Media Replacement */}
                <div className="file-upload-section">
                  <label className="form-group">
                    <span className="file-label-title">
                      <Upload size={16} /> Replace Images (Optional - leave empty to keep current)
                    </span>
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={chooseEditImages}
                    />
                  </label>

                  {editImagePreviews.length > 0 && (
                    <div className="image-previews-grid">
                      {editImagePreviews.map((src, i) => (
                        <img key={i} src={src} alt="New Preview" className="img-thumbnail-preview" />
                      ))}
                    </div>
                  )}

                  <label className="form-group" style={{ marginTop: "12px" }}>
                    <span className="file-label-title">
                      <Video size={16} /> Replace Video (Optional - leave empty to keep current)
                    </span>
                    <input
                      type="file"
                      accept="video/*"
                      onChange={chooseEditVideo}
                    />
                  </label>

                  {editVideoPreview && (
                    <div className="video-preview-wrap">
                      <video src={editVideoPreview} controls className="video-player-preview" />
                    </div>
                  )}
                </div>
              </div>

              <div className="admin-modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={editBusy}
                  onClick={() => setEditingProduct(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-gold"
                  disabled={editBusy}
                >
                  {editBusy ? "Saving Changes..." : "Update Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 🗑️ DELETE CONFIRMATION MODAL                                   */}
      {/* ============================================================== */}
      {productToDelete && (
        <div className="admin-product-modal-overlay" onClick={() => !deleteBusy && setProductToDelete(null)}>
          <div className="admin-delete-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header delete-header">
              <div className="modal-title-wrap">
                <div className="modal-title-icon danger">
                  <Trash2 size={20} />
                </div>
                <div>
                  <h3>Delete Product</h3>
                  <p>Permanently remove this creation from the catalog</p>
                </div>
              </div>
              <button
                type="button"
                className="admin-modal-close-btn"
                disabled={deleteBusy}
                onClick={() => setProductToDelete(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="admin-delete-body">
              <p>
                Are you sure you want to permanently delete <strong>"{productToDelete.name}"</strong>?
              </p>
              <div className="delete-product-snapshot">
                <img
                  src={productToDelete.images?.[0]?.url || productToDelete.images?.[0] || productToDelete.image || "/Images/vishlogo.png"}
                  alt={productToDelete.name}
                  className="delete-snap-thumb"
                />
                <div>
                  <div className="delete-snap-title">{productToDelete.name}</div>
                  <div className="delete-snap-meta">
                    <span>{productToDelete.category}</span> · 
                    <strong> ₹{Number(productToDelete.price || 0).toLocaleString("en-IN")}</strong>
                  </div>
                </div>
              </div>
              <p className="delete-warning-box">
                ⚠️ Once deleted, this product will disappear from your online store, customer carts, and public gallery.
              </p>
            </div>

            <div className="admin-modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                disabled={deleteBusy}
                onClick={() => setProductToDelete(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger-delete"
                disabled={deleteBusy}
                onClick={confirmDelete}
              >
                {deleteBusy ? "Deleting..." : "Yes, Delete Product"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
