import React, { useState, useEffect, useCallback } from 'react';
import {
  Share2,
  RefreshCw,
  Search,
  Filter,
  Users,
  Copy,
  ExternalLink,
  Trash2,
  TrendingUp,
  MessageCircle,
  Smartphone,
  Send,
  Mail,
  CheckCircle2,
  Calendar,
} from 'lucide-react';
import api from '../services/api';
import './Css/ShareAnalytics.css';

export default function ShareAnalytics() {
  const [stats, setStats] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Filters & Pagination for Logs
  const [search, setSearch] = useState('');
  const [platformFilter, setPlatformFilter] = useState('all');
  const [userTypeFilter, setUserTypeFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1, limit: 15 });

  // 1. Fetch Analytics Overview
  const fetchAnalytics = useCallback(async () => {
    try {
      const res = await api.get('/admin/shares/analytics');
      if (res.data?.stats) {
        setStats(res.data.stats);
      }
    } catch (err) {
      console.error('Failed to load share analytics:', err);
      setError(err.response?.data?.message || 'Could not load share analytics.');
    }
  }, []);

  // 2. Fetch Detailed Share Logs
  const fetchLogs = useCallback(async () => {
    try {
      const params = {
        page,
        limit: 15,
      };
      if (platformFilter !== 'all') params.platform = platformFilter;
      if (userTypeFilter !== 'all') params.userType = userTypeFilter;
      if (search.trim()) params.search = search.trim();

      const res = await api.get('/admin/shares/logs', { params });
      if (res.data?.shares) {
        setLogs(res.data.shares);
        setPagination(res.data.pagination);
      }
    } catch (err) {
      console.error('Failed to load share logs:', err);
    }
  }, [page, platformFilter, userTypeFilter, search]);

  // Initial load
  useEffect(() => {
    const loadAll = async () => {
      setLoading(true);
      await Promise.all([fetchAnalytics(), fetchLogs()]);
      setLoading(false);
    };
    loadAll();
  }, [fetchAnalytics, fetchLogs]);

  // Refresh handler
  const handleRefresh = async () => {
    setRefreshing(true);
    setNotice('');
    setError('');
    await Promise.all([fetchAnalytics(), fetchLogs()]);
    setRefreshing(false);
    setNotice('Analytics and share logs refreshed!');
    setTimeout(() => setNotice(''), 3000);
  };

  // Delete single share log
  const handleDeleteLog = async (id, productName) => {
    const confirm = window.confirm(`Are you sure you want to delete this share log for "${productName}"?`);
    if (!confirm) return;

    try {
      await api.delete(`/admin/shares/${id}`);
      setNotice('Share log deleted successfully.');
      setTimeout(() => setNotice(''), 3000);
      await Promise.all([fetchAnalytics(), fetchLogs()]);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete share log.');
    }
  };

  const formatDateTime = (dateVal) => {
    if (!dateVal) return '—';
    return new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(dateVal));
  };

  const getPlatformIcon = (platform) => {
    switch (platform) {
      case 'whatsapp':
        return <span className="platform-tag whatsapp">WhatsApp</span>;
      case 'facebook':
        return <span className="platform-tag facebook">Facebook</span>;
      case 'twitter':
        return <span className="platform-tag twitter">X / Twitter</span>;
      case 'telegram':
        return <span className="platform-tag telegram">Telegram</span>;
      case 'linkedin':
        return <span className="platform-tag linkedin">LinkedIn</span>;
      case 'email':
        return <span className="platform-tag email">Email</span>;
      case 'native_share':
        return <span className="platform-tag native_share">Mobile App</span>;
      case 'copy_link':
      default:
        return <span className="platform-tag copy_link">Copied Link</span>;
    }
  };

  return (
    <div className="share-analytics-page container">
      {/* Page Header */}
      <div className="share-page-header">
        <div className="header-title-box">
          <span className="eyebrow gold">VIRAL & SOCIAL REACH</span>
          <h1>Product Share Analytics</h1>
          <p>
            Track which products are being shared, on which platforms, and by which customers.
          </p>
        </div>
        <button
          type="button"
          className={`share-refresh-btn ${refreshing ? 'spinning' : ''}`}
          onClick={handleRefresh}
          disabled={refreshing}
        >
          <RefreshCw size={15} />
          <span>{refreshing ? 'Refreshing...' : 'Refresh Data'}</span>
        </button>
      </div>

      {notice && <p className="notice" role="status">{notice}</p>}
      {error && <p className="error-message" role="alert">{error}</p>}

      {/* 1. OVERVIEW STAT CARDS */}
      <div className="share-stats-grid">
        {/* Total Shares */}
        <div className="share-stat-card">
          <div className="share-stat-icon total">
            <Share2 size={24} />
          </div>
          <div className="share-stat-data">
            <span className="stat-label">Total Product Shares</span>
            <strong className="stat-value">{stats?.totalShares || 0}</strong>
            <span className="stat-sub">Across all workshop items</span>
          </div>
        </div>

        {/* WhatsApp Shares */}
        <div className="share-stat-card">
          <div className="share-stat-icon whatsapp">
            <MessageCircle size={24} />
          </div>
          <div className="share-stat-data">
            <span className="stat-label">WhatsApp Shares</span>
            <strong className="stat-value">{stats?.sharesByPlatform?.whatsapp || 0}</strong>
            <span className="stat-sub">
              {stats?.totalShares
                ? `${Math.round(((stats.sharesByPlatform?.whatsapp || 0) / stats.totalShares) * 100)}% of total reach`
                : 'Direct chats & groups'}
            </span>
          </div>
        </div>

        {/* Copy Link / Direct URL */}
        <div className="share-stat-card">
          <div className="share-stat-icon copylink">
            <Copy size={24} />
          </div>
          <div className="share-stat-data">
            <span className="stat-label">Link Copies</span>
            <strong className="stat-value">{stats?.sharesByPlatform?.copy_link || 0}</strong>
            <span className="stat-sub">Direct URL copies for sharing</span>
          </div>
        </div>

        {/* Customer vs Guest Breakdown */}
        <div className="share-stat-card">
          <div className="share-stat-icon social">
            <Users size={24} />
          </div>
          <div className="share-stat-data">
            <span className="stat-label">User Engagement</span>
            <strong className="stat-value">
              {stats?.userBreakdown?.registered || 0} <small style={{ fontSize: 13, color: '#64748b' }}>Users</small> / {stats?.userBreakdown?.guest || 0} <small style={{ fontSize: 13, color: '#64748b' }}>Guests</small>
            </strong>
            <span className="stat-sub">Verified customers vs Visitors</span>
          </div>
        </div>
      </div>

      {/* 2. TOP SHARED PRODUCTS LEADERBOARD */}
      <div className="share-section-card">
        <div className="share-card-header">
          <h3>
            <TrendingUp size={18} style={{ color: '#d97706' }} /> Top Most Shared Products Leaderboard
          </h3>
          <span className="share-badge-pill">Top 10 Viral Products</span>
        </div>

        <div className="share-table-responsive">
          <table className="share-data-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Price</th>
                <th>Total Shares</th>
                <th>Top Platform</th>
                <th>Last Shared</th>
              </tr>
            </thead>
            <tbody>
              {stats?.topProducts?.length ? (
                stats.topProducts.map((p, idx) => (
                  <tr key={p._id || idx}>
                    <td>
                      <div className="table-product-cell">
                        <img
                          src={p.image || '/Images/placeholder.png'}
                          alt={p.name}
                          className="table-product-thumb"
                        />
                        <div className="table-product-meta">
                          <strong>{p.name}</strong>
                          <span>{p.category}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <strong>₹{Number(p.price).toLocaleString('en-IN')}</strong>
                    </td>
                    <td>
                      <span className="share-metric-pill">
                        <Share2 size={13} /> {p.shareCount} shares
                      </span>
                    </td>
                    <td>{getPlatformIcon(p.topPlatform)}</td>
                    <td>
                      <small style={{ color: '#64748b' }}>{formatDateTime(p.lastSharedAt)}</small>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="share-empty-state">
                    <Share2 size={32} />
                    <p>No products shared yet. Shares will automatically appear here once users start sharing!</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3. DETAILED REAL-TIME SHARE LOGS */}
      <div className="share-section-card">
        <div className="share-card-header">
          <h3>
            <Calendar size={18} style={{ color: '#0284c7' }} /> Real-Time Share Activity Logs
          </h3>
          <span style={{ fontSize: 12, fontWeight: 700, color: '#64748b' }}>
            Showing {logs.length} of {pagination.total} records
          </span>
        </div>

        {/* Filter Bar */}
        <div className="share-filter-bar">
          <div className="share-search-input-wrap">
            <Search size={16} style={{ color: '#94a3b8' }} />
            <input
              type="text"
              placeholder="Search by User Name, Email, IP Address..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <select
            className="share-filter-select"
            value={platformFilter}
            onChange={(e) => {
              setPlatformFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All Platforms</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="facebook">Facebook</option>
            <option value="twitter">X / Twitter</option>
            <option value="telegram">Telegram</option>
            <option value="linkedin">LinkedIn</option>
            <option value="copy_link">Copied Link</option>
            <option value="native_share">Mobile Native Share</option>
            <option value="email">Email</option>
          </select>

          <select
            className="share-filter-select"
            value={userTypeFilter}
            onChange={(e) => {
              setUserTypeFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All Users (Registered & Guest)</option>
            <option value="registered">Registered Customers Only</option>
            <option value="guest">Guest Visitors Only</option>
          </select>
        </div>

        {/* Logs Table */}
        <div className="share-table-responsive">
          <table className="share-data-table">
            <thead>
              <tr>
                <th>Product Shared</th>
                <th>Shared By (Customer Info)</th>
                <th>Platform</th>
                <th>IP / Device</th>
                <th>Shared At</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {logs.length ? (
                logs.map((log) => (
                  <tr key={log._id}>
                    <td>
                      <div className="table-product-cell">
                        <img
                          src={log.product?.image || '/Images/placeholder.png'}
                          alt={log.product?.name || 'Product'}
                          className="table-product-thumb"
                        />
                        <div className="table-product-meta">
                          <strong>{log.product?.name || 'Product'}</strong>
                          <span>
                            {log.product?.category} · ₹{Number(log.product?.price || 0).toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="table-user-cell">
                        <span className="user-name-tag">{log.userName || 'Guest Visitor'}</span>
                        {log.userEmail && <span className="user-email-tag">{log.userEmail}</span>}
                        {log.userPhone && <span className="user-email-tag">📞 {log.userPhone}</span>}
                        <span className={`user-role-badge ${log.user ? 'registered' : 'guest'}`}>
                          {log.user ? 'Registered Customer' : 'Guest Visitor'}
                        </span>
                      </div>
                    </td>
                    <td>{getPlatformIcon(log.platform)}</td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <code style={{ fontSize: 11, color: '#334155' }}>{log.ipAddress || '—'}</code>
                        <small style={{ fontSize: 10, color: '#94a3b8' }}>
                          {(log.userAgent || '').includes('Mobile') ? '📱 Mobile' : '💻 Desktop'}
                        </small>
                      </div>
                    </td>
                    <td>
                      <span style={{ fontSize: 12, color: '#475569', whiteSpace: 'nowrap' }}>
                        {formatDateTime(log.createdAt)}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="table-delete-btn"
                        onClick={() => handleDeleteLog(log._id, log.product?.name || 'Product')}
                        title="Delete this share log"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="share-empty-state">
                    <Share2 size={36} />
                    <p>No share activity logs found matching the selected filters.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Row */}
        {pagination.pages > 1 && (
          <div className="share-pagination-row">
            <span>
              Page {pagination.page} of {pagination.pages} ({pagination.total} shares total)
            </span>
            <div className="pagination-btn-group">
              <button
                type="button"
                className="btn-page"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                &larr; Previous
              </button>
              <button
                type="button"
                className="btn-page"
                disabled={page >= pagination.pages}
                onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
              >
                Next &rarr;
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
