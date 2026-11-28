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
  const [form, setForm] = useState(blank);
  const [imageFiles, setImageFiles] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [videoFile, setVideoFile] = useState(null);
  const [videoPreview, setVideoPreview] = useState("");
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  // Edit / Update State
  const [editingProduct, setEditingProduct] = useState(null);
  const [editForm, setEditForm] = useState(blank);
  const [editImageFiles, setEditImageFiles] = useState([]);
  const [editImagePreviews, setEditImagePreviews] = useState([]);
  const [editVideoFile, setEditVideoFile] = useState(null);
  const [editVideoPreview, setEditVideoPreview] = useState("");
  const [editBusy, setEditBusy] = useState(false);
  const [editError, setEditError] = useState("");

  const loadProducts = async () => {
    try {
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
      setForm(blank);
      setImageFiles([]);
      setImagePreviews([]);
      setVideoFile(null);
      setVideoPreview("");
      e.target.reset();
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
      usedMaterials: Array.isArray(p.usedMaterials) ? p.usedMaterials.join(", ") : (p.usedMaterials || ""),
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

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this product?")) return;
    try {
      await api.delete(`/products/${id}`);
      setNotice("Product deleted successfully.");
      loadProducts();
    } catch (err) {
      setError(err.response?.data?.message || "Delete failed.");
    }
  };

  const filteredProducts = products.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name?.toLowerCase().includes(q) ||
      p.category?.toLowerCase().includes(q) ||
      p.description?.toLowerCase().includes(q)
    );
  });

  return (
    <main className="products-page container section">
      <div className="page-heading">
        <span className="eyebrow">CATALOGUE MANAGEMENT</span>
        <h1>Products</h1>
        <p>Create new fabricated creations, upload photos & videos, and manage catalog pricing.</p>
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

      <div className="products-layout">
        {/* ADD PRODUCT PANEL */}
        <section className="product-form-panel">
          <form className="form-card" onSubmit={handleSubmit}>
            <h2><Plus size={20} /> Add New Product</h2>

            <label>
              Product Name *
              <input
                type="text"
                required
                placeholder="e.g. Ornate Royal Iron Gate"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </label>

            <div className="two-fields">
              <label>
                Category
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </label>

              <label>
                Selling Price (₹) *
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

            <div className="two-fields">
              <label>
                Cost Price (₹)
                <input
                  type="number"
                  min="0"
                  step="any"
                  placeholder="e.g. 18000"
                  value={form.costPrice}
                  onChange={(e) => setForm({ ...form, costPrice: e.target.value })}
                />
              </label>

              <label>
                Stock Units
                <input
                  type="number"
                  min="0"
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                />
              </label>
            </div>

            <div className="three-fields">
              <label>
                Height (cm)
                <input
                  type="number"
                  min="0"
                  step="any"
                  placeholder="Height"
                  value={form.heightCm}
                  onChange={(e) => setForm({ ...form, heightCm: e.target.value })}
                />
              </label>
              <label>
                Width (cm)
                <input
                  type="number"
                  min="0"
                  step="any"
                  placeholder="Width"
                  value={form.widthCm}
                  onChange={(e) => setForm({ ...form, widthCm: e.target.value })}
                />
              </label>
              <label>
                Discount (%)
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

            <label>
              Materials Used
              <input
                type="text"
                placeholder="e.g. Mild Steel (MS), Wrought Iron, 304 SS"
                value={form.usedMaterials}
                onChange={(e) => setForm({ ...form, usedMaterials: e.target.value })}
              />
            </label>

            <label>
              Product Description
              <textarea
                rows="3"
                placeholder="Detailed fabrication specs, finish, rust-protection..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </label>

            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setForm({ ...form, featured: e.target.checked })}
              />
              <span>Feature this product on homepage</span>
            </label>

            {/* Media Upload */}
            <div className="file-upload-section">
              <label>
                <span className="file-label-title"><ImageIcon size={16} /> Product Images * (Max 10, max 5MB each)</span>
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

              <label>
                <span className="file-label-title"><Video size={16} /> Product Video (Optional, max 50MB)</span>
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

            <button type="submit" className="btn btn-gold full" disabled={busy}>
              {busy ? "Uploading Product..." : "Save and Publish Product"}
            </button>
          </form>
        </section>

        {/* PRODUCT LIST PANEL */}
        <section className="product-list-panel">
          <div className="product-list-header">
            <h2 className="admin-list-title">Published Products ({products.length})</h2>
            <div className="product-search-bar">
              <Search size={16} />
              <input
                type="text"
                placeholder="Search products..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          {loading ? (
            <p className="loading-state">Loading products catalogue...</p>
          ) : filteredProducts.length === 0 ? (
            <div className="empty-state">
              <Package size={36} />
              <p>No products found matching your filter.</p>
            </div>
          ) : (
            <div className="product-cards-list">
              {filteredProducts.map((p) => {
                const img = p.images?.[0]?.url || p.images?.[0] || p.image || "/placeholder.png";
                return (
                  <article key={p._id} className="admin-product-card">
                    <img src={img} alt={p.name} className="admin-product-thumb" />
                    <div className="admin-product-body">
                      <div className="admin-product-title-row">
                        <h3>{p.name}</h3>
                        {p.featured && <span className="featured-pill">Featured</span>}
                      </div>
                      <span className="admin-product-cat">{p.category}</span>
                      <div className="admin-product-pricing">
                        <strong>₹{Number(p.price || 0).toLocaleString("en-IN")}</strong>
                        {p.costPrice && (
                          <small className="cost-tag">Cost: ₹{Number(p.costPrice).toLocaleString("en-IN")}</small>
                        )}
                        <span className="stock-tag">Stock: {p.stock || 0}</span>
                        <Link
                          to={`/shares`}
                          className="admin-product-share-tag"
                          title="View product share analytics"
                        >
                          <Share2 size={12} /> {p.shareCount || 0} shares
                        </Link>
                      </div>
                      {p.heightCm && p.widthCm && (
                        <p className="dim-tag">{p.heightCm} × {p.widthCm} cm</p>
                      )}
                    </div>

                    <div className="admin-product-actions">
                      <button
                        type="button"
                        className="btn-edit-icon"
                        onClick={() => openEditModal(p)}
                        title="Edit / Update Product"
                      >
                        <Pencil size={16} />
                      </button>

                      <button
                        type="button"
                        className="btn-delete-icon"
                        onClick={() => handleDelete(p._id)}
                        title="Delete Product"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* EDIT / UPDATE PRODUCT MODAL */}
      {editingProduct && (
        <div className="admin-edit-modal-overlay" onClick={() => !editBusy && setEditingProduct(null)}>
          <div className="admin-edit-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-edit-modal-header">
              <h3>
                <Pencil size={18} color="var(--gold, #e5a900)" />
                Update Product: {editingProduct.name}
              </h3>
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
              <div className="admin-edit-modal-body">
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

                <label>
                  Product Name *
                  <input
                    type="text"
                    required
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  />
                </label>

                <div className="two-fields">
                  <label>
                    Category
                    <select
                      value={editForm.category}
                      onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Selling Price (₹) *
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
                  <label>
                    Cost Price (₹)
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={editForm.costPrice}
                      onChange={(e) => setEditForm({ ...editForm, costPrice: e.target.value })}
                    />
                  </label>

                  <label>
                    Stock Units
                    <input
                      type="number"
                      min="0"
                      value={editForm.stock}
                      onChange={(e) => setEditForm({ ...editForm, stock: e.target.value })}
                    />
                  </label>
                </div>

                <div className="three-fields">
                  <label>
                    Height (cm)
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={editForm.heightCm}
                      onChange={(e) => setEditForm({ ...editForm, heightCm: e.target.value })}
                    />
                  </label>
                  <label>
                    Width (cm)
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={editForm.widthCm}
                      onChange={(e) => setEditForm({ ...editForm, widthCm: e.target.value })}
                    />
                  </label>
                  <label>
                    Discount (%)
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={editForm.discountPercent}
                      onChange={(e) => setEditForm({ ...editForm, discountPercent: e.target.value })}
                    />
                  </label>
                </div>

                <label>
                  Materials Used
                  <input
                    type="text"
                    placeholder="e.g. Mild Steel (MS), Wrought Iron, 304 SS"
                    value={editForm.usedMaterials}
                    onChange={(e) => setEditForm({ ...editForm, usedMaterials: e.target.value })}
                  />
                </label>

                <label>
                  Product Description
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
                  <span>Feature this product on homepage</span>
                </label>

                {/* Optional Media Replacement */}
                <div className="file-upload-section">
                  <label>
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

                  <label>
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

              <div className="admin-edit-modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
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
    </main>
  );
}
