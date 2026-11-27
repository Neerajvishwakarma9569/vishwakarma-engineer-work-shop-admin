import React, { useCallback, useEffect, useState } from "react";
import {
  Calculator,
  Search,
  Download,
  Printer,
  Plus,
  Trash2,
  Calendar,
  Filter,
  RefreshCw,
  Eye,
  CheckCircle2,
  AlertCircle,
  IndianRupee,
  Layers,
  Clock,
  ArrowRightCircle,
  FileCheck,
  X,
  Share2,
} from "lucide-react";
import api from "../services/api";
import "./Css/Quotations.css";

const money = (val) =>
  Number(val || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const formatDate = (date) =>
  date
    ? new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";

const defaultValidityDate = () => {
  const d = new Date();
  d.setDate(d.getDate() + 30);
  return d.toISOString().slice(0, 10);
};

export default function Quotations() {
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // Modal States
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [previewQuotation, setPreviewQuotation] = useState(null);

  // New Quotation Form
  const [formData, setFormData] = useState({
    customer: {
      name: "",
      phone: "",
      email: "",
      address: "",
      city: "Satna",
      state: "Madhya Pradesh",
      pinCode: "",
    },
    validUntil: defaultValidityDate(),
    items: [
      {
        itemType: "custom_fabrication",
        title: "",
        description: "",
        materialSpecification: "",
        quantity: 1,
        unit: "Unit",
        unitPrice: 0,
        materialCost: 0,
        labourCost: 0,
        discount: 0,
        taxRate: 18,
      },
    ],
    notes:
      "This estimate is prepared based on initial specifications. Final fabrication price may vary if dimensions or material specs change.",
  });

  const loadQuotations = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/quotations", {
        params: { search, status: statusFilter },
      });
      setQuotations(data.quotations || []);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message || "Could not load quotations."
      );
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    loadQuotations();
  }, [loadQuotations]);

  // Compute stats
  const totalQuotations = quotations.length;
  const totalEstimateValue = quotations.reduce(
    (sum, q) => sum + (Number(q.pricingSummary?.estimatedTotal) || 0),
    0
  );
  const acceptedOrConverted = quotations.filter((q) =>
    ["accepted", "converted_to_order"].includes(q.status)
  ).length;
  const draftsCount = quotations.filter((q) => q.status === "draft").length;

  // Add Item to Form
  const handleAddItem = () => {
    setFormData((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          itemType: "custom_fabrication",
          title: "",
          description: "",
          materialSpecification: "",
          quantity: 1,
          unit: "Unit",
          unitPrice: 0,
          materialCost: 0,
          labourCost: 0,
          discount: 0,
          taxRate: 18,
        },
      ],
    }));
  };

  // Remove Item from Form
  const handleRemoveItem = (index) => {
    if (formData.items.length === 1) return;
    setFormData((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));
  };

  // Update Item in Form
  const handleItemChange = (index, field, value) => {
    setFormData((prev) => {
      const updated = [...prev.items];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, items: updated };
    });
  };

  // Create Quotation Submit
  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");

    if (!formData.customer.name.trim() || !formData.customer.phone.trim()) {
      setError("Customer name and phone number are required.");
      return;
    }

    if (formData.items.some((it) => !it.title.trim() || Number(it.unitPrice) <= 0)) {
      setError("All items must have a title and a valid unit price.");
      return;
    }

    setBusyId("creating");
    try {
      const { data } = await api.post("/quotations", formData);
      setNotice(data.message || "Quotation generated successfully!");
      setShowCreateModal(false);
      // Reset form
      setFormData({
        customer: {
          name: "",
          phone: "",
          email: "",
          address: "",
          city: "Satna",
          state: "Madhya Pradesh",
          pinCode: "",
        },
        validUntil: defaultValidityDate(),
        items: [
          {
            itemType: "custom_fabrication",
            title: "",
            description: "",
            materialSpecification: "",
            quantity: 1,
            unit: "Unit",
            unitPrice: 0,
            materialCost: 0,
            labourCost: 0,
            discount: 0,
            taxRate: 18,
          },
        ],
        notes:
          "This estimate is prepared based on initial specifications. Final fabrication price may vary if dimensions or material specs change.",
      });
      loadQuotations();
    } catch (createError) {
      setError(
        createError.response?.data?.message || "Could not generate quotation."
      );
    } finally {
      setBusyId("");
    }
  };

  // Update Status
  const handleStatusChange = async (id, newStatus) => {
    setBusyId(id);
    setError("");
    setNotice("");
    try {
      const { data } = await api.put(`/quotations/${id}`, { status: newStatus });
      setNotice(data.message || `Quotation status updated to ${newStatus}.`);
      setQuotations((prev) =>
        prev.map((q) => (q._id === id ? { ...q, status: newStatus } : q))
      );
      if (previewQuotation?._id === id) {
        setPreviewQuotation((prev) => ({ ...prev, status: newStatus }));
      }
    } catch (statusError) {
      setError(
        statusError.response?.data?.message || "Failed to update quotation status."
      );
    } finally {
      setBusyId("");
    }
  };

  // Convert to Order
  const handleConvertToOrder = async (id) => {
    if (
      !window.confirm(
        "Convert this quotation into a live confirmed order? An automated invoice will also be generated."
      )
    ) {
      return;
    }

    setBusyId(id);
    setError("");
    setNotice("");
    try {
      const { data } = await api.post(`/quotations/${id}/convert-to-order`);
      setNotice(
        data.message || "Quotation successfully converted to a confirmed Order!"
      );
      loadQuotations();
      if (previewQuotation?._id === id) {
        setPreviewQuotation(null);
      }
    } catch (convertError) {
      setError(
        convertError.response?.data?.message ||
          "Could not convert quotation to order."
      );
    } finally {
      setBusyId("");
    }
  };

  // Delete Quotation
  const handleDeleteQuotation = async (id, quotationNumber) => {
    if (
      !window.confirm(
        `Are you sure you want to delete quotation ${quotationNumber}?`
      )
    ) {
      return;
    }

    setBusyId(id);
    try {
      await api.delete(`/quotations/${id}`);
      setNotice(`Quotation ${quotationNumber} deleted.`);
      setQuotations((prev) => prev.filter((q) => q._id !== id));
      if (previewQuotation?._id === id) setPreviewQuotation(null);
    } catch (deleteError) {
      setError(
        deleteError.response?.data?.message || "Failed to delete quotation."
      );
    } finally {
      setBusyId("");
    }
  };

  // Download PDF
  const handleDownloadPDF = async (quotation) => {
    try {
      const token =
        localStorage.getItem("adminToken") || localStorage.getItem("token");
      const res = await fetch(`/api/quotations/${quotation._id}/pdf`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        throw new Error(errJson?.message || "Failed to download quotation PDF.");
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${quotation.quotationNumber}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (downloadError) {
      setError(downloadError.message || "Could not download quotation PDF.");
    }
  };

  // Live estimate calculation for form
  const formSubtotal = formData.items.reduce(
    (sum, item) => sum + (Number(item.unitPrice) || 0) * (Number(item.quantity) || 1),
    0
  );
  const formDiscount = formData.items.reduce(
    (sum, item) => sum + (Number(item.discount) || 0),
    0
  );
  const formTaxable = Math.max(0, formSubtotal - formDiscount);
  const formTax = formData.items.reduce((sum, item) => {
    const lineGross = (Number(item.unitPrice) || 0) * (Number(item.quantity) || 1);
    const lineTaxable = Math.max(0, lineGross - (Number(item.discount) || 0));
    return sum + (lineTaxable * (Number(item.taxRate) || 18)) / 100;
  }, 0);
  const formGrandTotal = formTaxable + formTax;

  return (
    <div className="admin-quotations-page">
      {/* Header */}
      <header className="page-header">
        <div className="header-titles">
          <h1>Quotations & Estimates</h1>
          <p>
            Create commercial fabrication estimates, specify materials & labour,
            and convert accepted quotes to orders.
          </p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn btn-outline"
            onClick={loadQuotations}
            disabled={loading}
          >
            <RefreshCw size={15} className={loading ? "spin" : ""} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            className="btn btn-gold"
            onClick={() => setShowCreateModal(true)}
          >
            <Plus size={16} />
            <span>+ Create Quotation</span>
          </button>
        </div>
      </header>

      {/* Notice Banner */}
      {notice && (
        <div className="admin-banner success">
          <CheckCircle2 size={16} />
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice("")}>
            &times;
          </button>
        </div>
      )}

      {/* Error Banner */}
      {error && (
        <div className="admin-banner error">
          <AlertCircle size={16} />
          <span>{error}</span>
          <button type="button" onClick={() => setError("")}>
            &times;
          </button>
        </div>
      )}

      {/* Stats Summary Grid */}
      <div className="quotations-summary-grid">
        <div className="quo-stat-card">
          <Layers className="icon-blue" size={28} />
          <div>
            <span>Total Quotations</span>
            <strong>{totalQuotations}</strong>
          </div>
        </div>

        <div className="quo-stat-card">
          <IndianRupee className="icon-gold" size={28} />
          <div>
            <span>Total Estimated Value</span>
            <strong>₹{money(totalEstimateValue)}</strong>
          </div>
        </div>

        <div className="quo-stat-card">
          <CheckCircle2 className="icon-green" size={28} />
          <div>
            <span>Accepted / Converted</span>
            <strong>{acceptedOrConverted}</strong>
          </div>
        </div>

        <div className="quo-stat-card">
          <Clock className="icon-amber" size={28} />
          <div>
            <span>Drafts / Pending</span>
            <strong>{draftsCount}</strong>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="quotations-toolbar">
        <div className="toolbar-search-box">
          <Search size={16} />
          <input
            type="text"
            placeholder="Search quotation #, customer, phone, item..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="toolbar-filters">
          <div className="filter-group">
            <Filter size={15} />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Statuses</option>
              <option value="draft">Draft</option>
              <option value="sent">Sent to Customer</option>
              <option value="accepted">Accepted</option>
              <option value="rejected">Rejected</option>
              <option value="converted_to_order">Converted to Order</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table / List */}
      <div className="quotations-table-container">
        {loading ? (
          <div className="table-loading-state">
            <RefreshCw className="spin" size={24} />
            <p>Loading estimates & quotations...</p>
          </div>
        ) : quotations.length === 0 ? (
          <div className="table-empty-state">
            <Calculator size={44} />
            <h3>No Quotations Found</h3>
            <p>Click "+ Create Quotation" to generate your first custom fabrication estimate.</p>
          </div>
        ) : (
          <table className="quotations-data-table">
            <thead>
              <tr>
                <th>Quotation #</th>
                <th>Customer Details</th>
                <th>Fabrication Items</th>
                <th>Valid Until</th>
                <th>Estimated Total</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {quotations.map((quo) => {
                const isConverted = quo.status === "converted_to_order";
                const isExpired =
                  new Date(quo.validUntil) < new Date() && !isConverted;

                return (
                  <tr key={quo._id}>
                    <td>
                      <div className="quo-number-cell">
                        <strong>{quo.quotationNumber}</strong>
                        <span className="quo-date-sub">
                          {formatDate(quo.quotationDate)}
                        </span>
                      </div>
                    </td>
                    <td>
                      <div className="customer-cell">
                        <strong className="customer-name">
                          {quo.customer?.name}
                        </strong>
                        <span className="customer-phone">
                          {quo.customer?.phone}
                        </span>
                        {quo.customer?.city && (
                          <span className="customer-city">
                            {quo.customer.city}
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="items-summary-cell">
                        {quo.items?.map((it, idx) => (
                          <div key={idx} className="item-line-bullet">
                            • {it.title}{" "}
                            <span className="item-qty-tag">
                              ({it.quantity} {it.unit || "unit"})
                            </span>
                            {it.materialSpecification && (
                              <span className="mat-badge" title={it.materialSpecification}>
                                {it.materialSpecification.slice(0, 30)}...
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </td>
                    <td>
                      <div className="validity-cell">
                        <Calendar size={13} />
                        <span>{formatDate(quo.validUntil)}</span>
                        {isExpired && <span className="expired-tag">Expired</span>}
                      </div>
                    </td>
                    <td>
                      <div className="amount-cell">
                        <strong>
                          ₹{money(quo.pricingSummary?.estimatedTotal)}
                        </strong>
                        <span className="tax-sub">
                          (Incl. ₹{money(quo.pricingSummary?.taxAmount)} GST)
                        </span>
                      </div>
                    </td>
                    <td>
                      <select
                        className={`status-select ${quo.status}`}
                        value={quo.status}
                        onChange={(e) =>
                          handleStatusChange(quo._id, e.target.value)
                        }
                        disabled={busyId === quo._id || isConverted}
                      >
                        <option value="draft">Draft</option>
                        <option value="sent">Sent</option>
                        <option value="accepted">Accepted</option>
                        <option value="rejected">Rejected</option>
                        <option value="converted_to_order" disabled>
                          Converted to Order
                        </option>
                      </select>
                    </td>
                    <td className="text-right actions-cell">
                      <button
                        type="button"
                        className="action-icon-btn preview"
                        title="Preview Quotation"
                        onClick={() => setPreviewQuotation(quo)}
                      >
                        <Eye size={15} />
                      </button>

                      <button
                        type="button"
                        className="action-icon-btn pdf"
                        title="Download PDF"
                        onClick={() => handleDownloadPDF(quo)}
                      >
                        <Download size={15} />
                      </button>

                      {!isConverted && (
                        <button
                          type="button"
                          className="action-btn-convert"
                          title="Convert to Confirmed Order + Invoice"
                          onClick={() => handleConvertToOrder(quo._id)}
                          disabled={busyId === quo._id}
                        >
                          <ArrowRightCircle size={14} />
                          <span>To Order</span>
                        </button>
                      )}

                      {!isConverted && (
                        <button
                          type="button"
                          className="action-icon-btn delete"
                          title="Delete Quotation"
                          onClick={() =>
                            handleDeleteQuotation(quo._id, quo.quotationNumber)
                          }
                          disabled={busyId === quo._id}
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* CREATE QUOTATION MODAL */}
      {showCreateModal && (
        <div className="modal-backdrop">
          <div className="quotation-form-modal">
            <header className="modal-header">
              <div className="modal-title-wrap">
                <Calculator size={22} className="modal-icon" />
                <div>
                  <h3>Create Fabrication Estimate / Quotation</h3>
                  <p>
                    Vishwakarma Engineer Workshop · Commercial Quotation
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="close-btn"
                onClick={() => setShowCreateModal(false)}
              >
                <X size={18} />
              </button>
            </header>

            <form onSubmit={handleCreateSubmit} className="quo-modal-form">
              {/* Customer Information */}
              <fieldset className="form-section">
                <legend>Customer Information</legend>
                <div className="form-grid-3">
                  <label>
                    Customer Name *
                    <input
                      type="text"
                      required
                      placeholder="e.g. Ramesh Patel"
                      value={formData.customer.name}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          customer: {
                            ...formData.customer,
                            name: e.target.value,
                          },
                        })
                      }
                    />
                  </label>
                  <label>
                    Phone Number *
                    <input
                      type="tel"
                      required
                      placeholder="e.g. 9826012345"
                      value={formData.customer.phone}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          customer: {
                            ...formData.customer,
                            phone: e.target.value,
                          },
                        })
                      }
                    />
                  </label>
                  <label>
                    Email Address
                    <input
                      type="email"
                      placeholder="e.g. ramesh@example.com"
                      value={formData.customer.email}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          customer: {
                            ...formData.customer,
                            email: e.target.value,
                          },
                        })
                      }
                    />
                  </label>
                </div>

                <div className="form-grid-3">
                  <label>
                    Site / Delivery Address
                    <input
                      type="text"
                      placeholder="e.g. Plot 42, Rewa Road"
                      value={formData.customer.address}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          customer: {
                            ...formData.customer,
                            address: e.target.value,
                          },
                        })
                      }
                    />
                  </label>
                  <label>
                    City
                    <input
                      type="text"
                      placeholder="e.g. Satna"
                      value={formData.customer.city}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          customer: {
                            ...formData.customer,
                            city: e.target.value,
                          },
                        })
                      }
                    />
                  </label>
                  <label>
                    Validity Date (Valid Until) *
                    <input
                      type="date"
                      required
                      value={formData.validUntil}
                      onChange={(e) =>
                        setFormData({ ...formData, validUntil: e.target.value })
                      }
                    />
                  </label>
                </div>
              </fieldset>

              {/* Items & Material Specifications */}
              <fieldset className="form-section">
                <div className="section-title-bar">
                  <legend>Fabrication Items & Materials</legend>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={handleAddItem}
                  >
                    <Plus size={14} /> Add Item
                  </button>
                </div>

                <div className="form-items-list">
                  {formData.items.map((item, index) => (
                    <div key={index} className="form-item-card">
                      <div className="item-header-bar">
                        <span className="item-num-badge">Item #{index + 1}</span>
                        {formData.items.length > 1 && (
                          <button
                            type="button"
                            className="remove-item-btn"
                            onClick={() => handleRemoveItem(index)}
                          >
                            <Trash2 size={14} /> Remove
                          </button>
                        )}
                      </div>

                      <div className="form-grid-3">
                        <label>
                          Type
                          <select
                            value={item.itemType}
                            onChange={(e) =>
                              handleItemChange(index, "itemType", e.target.value)
                            }
                          >
                            <option value="custom_fabrication">
                              Custom Fabrication
                            </option>
                            <option value="catalog_product">Catalog Product</option>
                            <option value="repair_service">
                              Repair & Maintenance
                            </option>
                          </select>
                        </label>
                        <label>
                          Item Title / Work Name *
                          <input
                            type="text"
                            required
                            placeholder="e.g. Iron Main Sliding Gate"
                            value={item.title}
                            onChange={(e) =>
                              handleItemChange(index, "title", e.target.value)
                            }
                          />
                        </label>
                        <label>
                          Material Specification (Steel gauge, Pipe, Sheet)
                          <input
                            type="text"
                            placeholder="e.g. Tata 16 gauge 2x2 hollow pipe, forged spears"
                            value={item.materialSpecification}
                            onChange={(e) =>
                              handleItemChange(
                                index,
                                "materialSpecification",
                                e.target.value
                              )
                            }
                          />
                        </label>
                      </div>

                      <div className="form-grid-4">
                        <label>
                          Qty
                          <input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) =>
                              handleItemChange(index, "quantity", e.target.value)
                            }
                          />
                        </label>
                        <label>
                          Unit
                          <select
                            value={item.unit}
                            onChange={(e) =>
                              handleItemChange(index, "unit", e.target.value)
                            }
                          >
                            <option value="Unit">Unit</option>
                            <option value="Sq.Ft">Sq.Ft</option>
                            <option value="Kg">Kg</option>
                            <option value="Running Ft">Running Ft</option>
                            <option value="Piece">Piece</option>
                            <option value="Set">Set</option>
                          </select>
                        </label>
                        <label>
                          Estimated Unit Rate (₹) *
                          <input
                            type="number"
                            min="0"
                            required
                            value={item.unitPrice}
                            onChange={(e) =>
                              handleItemChange(index, "unitPrice", e.target.value)
                            }
                          />
                        </label>
                        <label>
                          Tax Rate (GST %)
                          <select
                            value={item.taxRate}
                            onChange={(e) =>
                              handleItemChange(index, "taxRate", e.target.value)
                            }
                          >
                            <option value="18">18% (Standard Metal)</option>
                            <option value="12">12%</option>
                            <option value="5">5%</option>
                            <option value="0">0% (Exempt)</option>
                          </select>
                        </label>
                      </div>

                      <div className="item-cost-breakdown-row">
                        <label>
                          Estimated Material Cost (₹):
                          <input
                            type="number"
                            min="0"
                            placeholder="0"
                            value={item.materialCost}
                            onChange={(e) =>
                              handleItemChange(
                                index,
                                "materialCost",
                                e.target.value
                              )
                            }
                          />
                        </label>
                        <label>
                          Estimated Labour Cost (₹):
                          <input
                            type="number"
                            min="0"
                            placeholder="0"
                            value={item.labourCost}
                            onChange={(e) =>
                              handleItemChange(
                                index,
                                "labourCost",
                                e.target.value
                              )
                            }
                          />
                        </label>
                        <div className="item-calc-total">
                          Line Subtotal:{" "}
                          <strong>
                            ₹
                            {money(
                              (Number(item.unitPrice) || 0) *
                                (Number(item.quantity) || 1)
                            )}
                          </strong>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </fieldset>

              {/* Estimate Calculation Summary */}
              <div className="modal-pricing-summary">
                <div className="summary-row">
                  <span>Gross Subtotal:</span>
                  <strong>₹{money(formSubtotal)}</strong>
                </div>
                <div className="summary-row">
                  <span>Estimated GST (18%):</span>
                  <strong>₹{money(formTax)}</strong>
                </div>
                <div className="summary-row total">
                  <span>Estimated Grand Total:</span>
                  <strong className="grand-total-val">
                    ₹{money(formGrandTotal)}
                  </strong>
                </div>
              </div>

              {/* Notes & Terms */}
              <fieldset className="form-section">
                <legend>Notes & Terms</legend>
                <label>
                  Quotation Notes
                  <textarea
                    rows={2}
                    value={formData.notes}
                    onChange={(e) =>
                      setFormData({ ...formData, notes: e.target.value })
                    }
                  />
                </label>
              </fieldset>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-gold"
                  disabled={busyId === "creating"}
                >
                  {busyId === "creating" ? "Generating..." : "Generate Quotation"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PREVIEW QUOTATION MODAL */}
      {previewQuotation && (
        <div className="modal-backdrop">
          <div className="preview-quotation-modal">
            <header className="preview-modal-header">
              <div className="preview-header-left">
                <Calculator size={22} className="text-gold" />
                <div>
                  <h3>Quotation {previewQuotation.quotationNumber}</h3>
                  <span className="preview-meta">
                    Created on {formatDate(previewQuotation.quotationDate)} ·
                    Valid until {formatDate(previewQuotation.validUntil)}
                  </span>
                </div>
              </div>
              <div className="preview-header-actions">
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => handleDownloadPDF(previewQuotation)}
                >
                  <Download size={14} /> Download PDF
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => window.print()}
                >
                  <Printer size={14} /> Print
                </button>
                {previewQuotation.status !== "converted_to_order" && (
                  <button
                    type="button"
                    className="btn btn-gold btn-sm"
                    onClick={() => handleConvertToOrder(previewQuotation._id)}
                    disabled={busyId === previewQuotation._id}
                  >
                    <ArrowRightCircle size={14} /> Convert to Order
                  </button>
                )}
                <button
                  type="button"
                  className="close-btn"
                  onClick={() => setPreviewQuotation(null)}
                >
                  <X size={18} />
                </button>
              </div>
            </header>

            <div className="preview-modal-body">
              {/* Workshop & Customer Header Box */}
              <div className="preview-parties-grid">
                <div className="party-box workshop-box">
                  <span className="party-label">ESTIMATE FROM</span>
                  <h4>Vishwakarma Engineer Workshop</h4>
                  <p>Near Gali No. 4, Industrial Area, Satna, MP - 485001</p>
                  <p>Phone: +91 98260 00000 | Email: info@vishwakarmaworkshop.com</p>
                  <p>GSTIN: 23ABCDE1234F1Z5</p>
                </div>
                <div className="party-box customer-box">
                  <span className="party-label">ESTIMATE PREPARED FOR</span>
                  <h4>{previewQuotation.customer?.name}</h4>
                  <p>Phone: {previewQuotation.customer?.phone}</p>
                  {previewQuotation.customer?.email && (
                    <p>Email: {previewQuotation.customer.email}</p>
                  )}
                  {previewQuotation.customer?.address && (
                    <p>
                      Address: {previewQuotation.customer.address},{" "}
                      {previewQuotation.customer.city},{" "}
                      {previewQuotation.customer.state}
                    </p>
                  )}
                </div>
              </div>

              {/* Items Table */}
              <div className="preview-table-wrap">
                <table className="preview-items-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Work / Item Description</th>
                      <th>Material Specs</th>
                      <th className="text-center">Qty</th>
                      <th className="text-right">Unit Rate</th>
                      <th className="text-right">Tax (GST)</th>
                      <th className="text-right">Estimated Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previewQuotation.items?.map((it, idx) => (
                      <tr key={idx}>
                        <td>{idx + 1}</td>
                        <td>
                          <strong>{it.title}</strong>
                          {it.description && <p>{it.description}</p>}
                        </td>
                        <td>
                          <span className="spec-text">
                            {it.materialSpecification || "As per workshop standard"}
                          </span>
                        </td>
                        <td className="text-center">
                          {it.quantity} {it.unit || "unit"}
                        </td>
                        <td className="text-right">₹{money(it.unitPrice)}</td>
                        <td className="text-right">{it.taxRate}%</td>
                        <td className="text-right font-bold">
                          ₹{money(it.total)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals & Notes */}
              <div className="preview-footer-grid">
                <div className="preview-notes-wrap">
                  <h5>Notes & Terms</h5>
                  <p>{previewQuotation.notes}</p>
                  <ul className="preview-terms-list">
                    {previewQuotation.terms?.map((term, tIdx) => (
                      <li key={tIdx}>{term}</li>
                    ))}
                  </ul>
                </div>

                <div className="preview-pricing-wrap">
                  <div className="preview-sum-row">
                    <span>Taxable Subtotal:</span>
                    <strong>
                      ₹{money(previewQuotation.pricingSummary?.taxableAmount)}
                    </strong>
                  </div>
                  <div className="preview-sum-row">
                    <span>Total GST Amount:</span>
                    <strong>
                      ₹{money(previewQuotation.pricingSummary?.taxAmount)}
                    </strong>
                  </div>
                  <div className="preview-sum-row grand">
                    <span>Estimated Total:</span>
                    <strong>
                      ₹{money(previewQuotation.pricingSummary?.estimatedTotal)}
                    </strong>
                  </div>
                  <div className="amount-words-badge">
                    Amount in words:{" "}
                    <em>{previewQuotation.pricingSummary?.amountInWords}</em>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
