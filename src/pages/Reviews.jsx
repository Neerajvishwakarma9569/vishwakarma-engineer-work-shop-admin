import React, { useCallback, useEffect, useState } from "react";
import {
  Star,
  Eye,
  EyeOff,
  Trash2,
  Search,
  CheckCircle2,
  AlertCircle,
  ThumbsUp,
  Package,
  ShieldCheck,
  Filter,
} from "lucide-react";
import api from "../services/api";
import "./Css/Reviews.css";

const formatDate = (value) =>
  new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));

export default function Reviews() {
  const [reviews, setReviews] = useState([]);
  const [summary, setSummary] = useState({ totalReviews: 0, hiddenReviews: 0, visibleReviews: 0 });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("latest");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const loadReviews = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/admin/reviews", {
        params: { search, filter, sort, page },
      });
      setReviews(data.reviews || []);
      setSummary(data.summary || { totalReviews: 0, hiddenReviews: 0, visibleReviews: 0 });
      setPagination(data.pagination || { total: 0, page: 1, pages: 1 });
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not load customer reviews.");
    } finally {
      setLoading(false);
    }
  }, [search, filter, sort, page]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const toggleHide = async (review) => {
    const willHide = !review.isHidden;
    let reason = "";
    if (willHide) {
      const enteredReason = window.prompt(
        `Hide review from "${review.userName}"?\n\nEnter reason for hiding (e.g. Inappropriate language / Fake review):`,
        "Inappropriate content or violates review guidelines"
      );
      if (enteredReason === null) return; // user cancelled
      reason = enteredReason.trim();
    } else {
      const confirmed = window.confirm(`Make review from "${review.userName}" visible to public again?`);
      if (!confirmed) return;
    }

    setBusy(`hide-${review._id}`);
    setNotice("");
    setError("");
    try {
      const { data } = await api.patch(`/admin/reviews/${review._id}/hide`, {
        isHidden: willHide,
        reason,
      });
      setNotice(data.message || "Review status updated.");
      await loadReviews();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not update review visibility.");
    } finally {
      setBusy("");
    }
  };

  const removeReview = async (review) => {
    const confirmed = window.confirm(
      `Permanently delete review by "${review.userName}" for "${review.product?.name || "Product"}"? This cannot be undone.`
    );
    if (!confirmed) return;

    setBusy(`delete-${review._id}`);
    setNotice("");
    setError("");
    try {
      await api.delete(`/admin/reviews/${review._id}`);
      setNotice("Review permanently deleted.");
      await loadReviews();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not delete review.");
    } finally {
      setBusy("");
    }
  };

  return (
    <main className="admin-reviews-page container section">
      <div className="page-heading">
        <span className="eyebrow">MODERATION & FEEDBACK</span>
        <h1>Product Reviews & Ratings</h1>
        <p>Review customer feedback, quality scores, and moderate or hide inappropriate comments.</p>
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

      {/* Summary Cards */}
      <div className="reviews-summary-grid">
        <div className="review-stat-card">
          <Star size={22} className="gold-icon" />
          <div>
            <span>Total Reviews</span>
            <strong>{summary.totalReviews}</strong>
          </div>
        </div>
        <div className="review-stat-card">
          <Eye size={22} className="green-icon" />
          <div>
            <span>Public Visible</span>
            <strong>{summary.visibleReviews}</strong>
          </div>
        </div>
        <div className="review-stat-card">
          <EyeOff size={22} className="red-icon" />
          <div>
            <span>Hidden by Admin</span>
            <strong>{summary.hiddenReviews}</strong>
          </div>
        </div>
      </div>

      {/* Toolbar: Search, Filters, Sorting */}
      <div className="reviews-toolbar">
        <div className="reviews-search-box">
          <Search size={16} />
          <input
            type="search"
            placeholder="Search by customer name, email, product, or comment..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>

        <div className="reviews-filter-controls">
          <label>
            <Filter size={14} /> Filter:
            <select
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">All Reviews</option>
              <option value="visible">Visible Only</option>
              <option value="hidden">Hidden Only</option>
            </select>
          </label>

          <label>
            Sort by:
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
            >
              <option value="latest">Latest First</option>
              <option value="highest">Highest Rating</option>
              <option value="lowest">Lowest Rating</option>
              <option value="helpful">Most Helpful</option>
            </select>
          </label>
        </div>
      </div>

      {/* Review List */}
      {loading ? (
        <p className="loading-state">Loading customer reviews...</p>
      ) : reviews.length === 0 ? (
        <div className="empty-state">
          <Star size={36} />
          <p>No reviews match your current filter or search criteria.</p>
        </div>
      ) : (
        <div className="reviews-list">
          {reviews.map((rev) => (
            <article
              key={rev._id}
              className={`review-card ${rev.isHidden ? "is-hidden" : ""}`}
            >
              <header className="review-card-header">
                <div className="review-product-meta">
                  {rev.product?.image && (
                    <img
                      src={rev.product.image}
                      alt={rev.product.name}
                      className="review-product-thumb"
                    />
                  )}
                  <div>
                    <h4>{rev.product?.name || "Product"}</h4>
                    <span className="product-category">
                      <Package size={12} /> {rev.product?.category || "Workshop"} · ₹
                      {Number(rev.product?.price || 0).toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>

                <div className="review-status-badge-wrap">
                  {rev.isHidden ? (
                    <span className="badge-hidden">
                      <EyeOff size={13} /> Hidden from Public
                    </span>
                  ) : (
                    <span className="badge-visible">
                      <Eye size={13} /> Visible Publicly
                    </span>
                  )}
                </div>
              </header>

              <div className="review-author-bar">
                <div className="review-author-info">
                  <strong>{rev.userName}</strong>
                  {rev.userEmail && <small>({rev.userEmail})</small>}
                  {rev.isVerifiedPurchase && (
                    <span className="verified-badge">
                      <ShieldCheck size={13} /> Verified Buyer
                    </span>
                  )}
                </div>
                <time className="review-date">{formatDate(rev.createdAt)}</time>
              </div>

              {/* Star Rating & 4 Quality Scores */}
              <div className="review-ratings-box">
                <div className="review-overall-rating">
                  <span className="stars-row">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        size={17}
                        className={star <= rev.rating ? "star-filled" : "star-empty"}
                        fill={star <= rev.rating ? "currentColor" : "none"}
                      />
                    ))}
                  </span>
                  <span className="rating-score-num">{rev.rating} / 5</span>
                </div>

                <div className="quality-scores-grid">
                  <div className="quality-score-pill">
                    <span className="q-label">Material:</span>
                    <strong>{rev.materialQuality || 5} ★</strong>
                  </div>
                  <div className="quality-score-pill">
                    <span className="q-label">Finishing:</span>
                    <strong>{rev.finishingQuality || 5} ★</strong>
                  </div>
                  <div className="quality-score-pill">
                    <span className="q-label">Design:</span>
                    <strong>{rev.designQuality || 5} ★</strong>
                  </div>
                  <div className="quality-score-pill">
                    <span className="q-label">Delivery:</span>
                    <strong>{rev.deliveryExperience || 5} ★</strong>
                  </div>
                </div>
              </div>

              {/* Review Content */}
              <div className="review-body">
                {rev.title && <h5 className="review-title">{rev.title}</h5>}
                <p className="review-comment">{rev.comment}</p>
                {rev.isHidden && rev.hiddenReason && (
                  <p className="hidden-reason-note">
                    <b>Admin Note:</b> {rev.hiddenReason}
                  </p>
                )}
              </div>

              <footer className="review-card-footer">
                <div className="helpful-count-info">
                  <ThumbsUp size={14} />
                  <span>{rev.helpfulCount || 0} customer(s) found this helpful</span>
                </div>

                <div className="review-actions">
                  <button
                    type="button"
                    className={`btn btn-sm ${rev.isHidden ? "btn-outline" : "btn-warning"}`}
                    onClick={() => toggleHide(rev)}
                    disabled={busy === `hide-${rev._id}`}
                  >
                    {rev.isHidden ? (
                      <>
                        <Eye size={14} /> Make Public (Unhide)
                      </>
                    ) : (
                      <>
                        <EyeOff size={14} /> Hide Review
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => removeReview(rev)}
                    disabled={busy === `delete-${rev._id}`}
                  >
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </footer>
            </article>
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="reviews-pagination">
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            &larr; Previous
          </button>
          <span>
            Page {pagination.page} of {pagination.pages}
          </span>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={page >= pagination.pages}
            onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
          >
            Next &rarr;
          </button>
        </div>
      )}
    </main>
  );
}
