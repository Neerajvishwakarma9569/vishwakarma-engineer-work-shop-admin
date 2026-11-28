import React, { useCallback, useEffect, useState, useMemo } from "react";
import {
  FileText,
  Search,
  Download,
  Printer,
  Calendar,
  Filter,
  RefreshCw,
  Eye,
  CheckCircle2,
  AlertCircle,
  IndianRupee,
  Layers,
  Clock,
  ShieldCheck,
  X,
  Trash2,
  Plus,
  Minus,
  CreditCard,
  ArrowUpRight,
  BarChart3,
  Users,
  Settings,
  Share2,
  FileSpreadsheet,
  RotateCcw,
  Receipt,
  Building,
  ShoppingBag,
  Phone,
  Mail,
  MapPin,
  Save,
  Check,
  HelpCircle,
} from "lucide-react";
import api from "../services/api";
import "./Css/Invoices.css";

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

const formatDateTime = (date) =>
  date
    ? new Date(date).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

const INDIAN_STATES = [
  "Madhya Pradesh",
  "Uttar Pradesh",
  "Maharashtra",
  "Rajasthan",
  "Delhi",
  "Gujarat",
  "Chhattisgarh",
  "Bihar",
  "Haryana",
  "Punjab",
  "Karnataka",
  "Tamil Nadu",
  "West Bengal",
  "Telangana",
  "Andhra Pradesh",
  "Kerala",
  "Jharkhand",
  "Odisha",
  "Assam",
  "Uttarakhand",
  "Himachal Pradesh",
  "Goa",
  "Jammu and Kashmir",
  "Chandigarh",
];

export default function Invoices() {
  const [activeTab, setActiveTab] = useState("dashboard"); // 'dashboard' | 'invoices' | 'create' | 'customers' | 'creditNotes' | 'reports' | 'settings'

  // Notification and status
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  // Invoices List State
  const [invoices, setInvoices] = useState([]);
  const [summary, setSummary] = useState({
    totalInvoices: 0,
    totalRevenue: 0,
    totalCollected: 0,
    totalPending: 0,
    totalRefunded: 0,
    paidInvoices: 0,
    partialInvoices: 0,
    pendingInvoices: 0,
  });
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [sort, setSort] = useState("latest");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });

  // Dashboard state
  const [dashboardData, setDashboardData] = useState(null);
  const [loadingDashboard, setLoadingDashboard] = useState(false);

  // Business Settings state
  const [settings, setSettings] = useState(null);
  const [savingSettings, setSavingSettings] = useState(false);

  // Products catalog for billing item picker
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [productSearchTerm, setProductSearchTerm] = useState("");

  // Customers Directory state
  const [customers, setCustomers] = useState([]);
  const [customerSearch, setCustomerSearch] = useState("");
  const [loadingCustomers, setLoadingCustomers] = useState(false);
  const [selectedCustomerHistory, setSelectedCustomerHistory] = useState(null);

  // Credit Notes state
  const [creditNotes, setCreditNotes] = useState([]);
  const [creditNoteSearch, setCreditNoteSearch] = useState("");
  const [loadingCreditNotes, setLoadingCreditNotes] = useState(false);

  // Reports state
  const [reportType, setReportType] = useState("sales_summary");
  const [reportStartDate, setReportStartDate] = useState("");
  const [reportEndDate, setReportEndDate] = useState("");
  const [reportData, setReportData] = useState(null);
  const [loadingReport, setLoadingReport] = useState(false);

  // Modals
  const [previewInvoice, setPreviewInvoice] = useState(null);
  const [paymentModalInvoice, setPaymentModalInvoice] = useState(null);
  const [creditNoteModalInvoice, setCreditNoteModalInvoice] = useState(null);

  // Create Bill Form State
  const [billingMode, setBillingMode] = useState("pos"); // 'pos' | 'standard'
  const [billCustomer, setBillCustomer] = useState({
    name: "",
    phone: "",
    email: "",
    billingAddress: "",
    shippingAddress: "",
    state: "Madhya Pradesh",
    pinCode: "",
    gstin: "",
  });
  const [billItems, setBillItems] = useState([
    {
      product: null,
      isCustomItem: true,
      name: "",
      hsnCode: "7308",
      quantity: 1,
      unit: "Nos",
      unitPrice: 0,
      discountPercent: 0,
      gstRate: 18,
    },
  ]);
  const [billAdditionalCharges, setBillAdditionalCharges] = useState({
    labourCharges: 0,
    transportationCharges: 0,
    installationCharges: 0,
    otherWorkshopCharges: 0,
    additionalDiscount: 0,
  });
  const [billGstApplicable, setBillGstApplicable] = useState(true);
  const [billPaymentMethod, setBillPaymentMethod] = useState("cash");
  const [billAmountPaid, setBillAmountPaid] = useState(0);
  const [billPaymentNote, setBillPaymentNote] = useState("");
  const [billTransactionId, setBillTransactionId] = useState("");
  const [billNotes, setBillNotes] = useState("");

  // Payment Modal inputs
  const [paymentInput, setPaymentInput] = useState({
    amount: "",
    method: "cash",
    transactionId: "",
    note: "",
  });

  // Credit Note Modal inputs
  const [creditNoteInput, setCreditNoteInput] = useState({
    reason: "sales_return",
    reasonDescription: "",
    refundStatus: "refunded_cash",
    refundTransactionId: "",
    notes: "",
    selectedItems: {}, // index -> boolean
  });

  // ================= 1. FETCH DATA HOOKS =================

  // Load Invoices
  const loadInvoices = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/admin/invoices", {
        params: {
          search,
          paymentStatus,
          source: sourceFilter,
          startDate,
          endDate,
          sort,
          page,
        },
      });
      setInvoices(data.invoices || []);
      setSummary(
        data.summary || {
          totalInvoices: 0,
          totalRevenue: 0,
          totalCollected: 0,
          totalPending: 0,
          totalRefunded: 0,
          paidInvoices: 0,
          partialInvoices: 0,
          pendingInvoices: 0,
        }
      );
      setPagination(data.pagination || { total: 0, page: 1, pages: 1 });
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not load invoices.");
    } finally {
      setLoading(false);
    }
  }, [search, paymentStatus, sourceFilter, startDate, endDate, sort, page]);

  // Load Dashboard Data
  const loadDashboard = useCallback(async () => {
    setLoadingDashboard(true);
    try {
      const { data } = await api.get("/admin/invoices/dashboard");
      setDashboardData(data);
    } catch (err) {
      console.error("Dashboard load error:", err);
    } finally {
      setLoadingDashboard(false);
    }
  }, []);

  // Load Business Settings
  const loadSettings = useCallback(async () => {
    try {
      const { data } = await api.get("/admin/invoices/settings");
      setSettings(data);
      if (data.gstRegistered !== undefined) {
        setBillGstApplicable(Boolean(data.gstRegistered));
      }
    } catch (err) {
      console.error("Settings load error:", err);
    }
  }, []);

  // Load Catalog Products for Search
  const loadProducts = useCallback(async () => {
    try {
      const { data } = await api.get("/products?limit=100");
      setCatalogProducts(data.products || data || []);
    } catch (err) {
      console.error("Products load error:", err);
    }
  }, []);

  // Load Customer Directory
  const loadCustomers = useCallback(async () => {
    setLoadingCustomers(true);
    try {
      const { data } = await api.get("/admin/invoices/customers", {
        params: { search: customerSearch },
      });
      setCustomers(data.customers || []);
    } catch (err) {
      console.error("Customers load error:", err);
    } finally {
      setLoadingCustomers(false);
    }
  }, [customerSearch]);

  // Load Credit Notes
  const loadCreditNotes = useCallback(async () => {
    setLoadingCreditNotes(true);
    try {
      const { data } = await api.get("/admin/invoices/credit-notes", {
        params: { search: creditNoteSearch },
      });
      setCreditNotes(data.creditNotes || []);
    } catch (err) {
      console.error("Credit notes load error:", err);
    } finally {
      setLoadingCreditNotes(false);
    }
  }, [creditNoteSearch]);

  // Initial Load - load core settings and dashboard data first
  useEffect(() => {
    loadInvoices();
    loadDashboard();
    loadSettings();
  }, [loadInvoices, loadDashboard, loadSettings]);

  // Tab-specific lazy data loading for fast page transitions
  useEffect(() => {
    if (activeTab === "customers") loadCustomers();
    if (activeTab === "creditNotes") loadCreditNotes();
    if (activeTab === "dashboard") loadDashboard();
    if (activeTab === "create" && catalogProducts.length === 0) loadProducts();
  }, [activeTab, loadCustomers, loadCreditNotes, loadDashboard, loadProducts, catalogProducts.length]);

  // ================= 2. BILLING CALCULATIONS (CLIENT LIVE PREVIEW) =================

  const billCalculations = useMemo(() => {
    const defaultState = settings?.state || "Madhya Pradesh";
    const custState = billCustomer.state || defaultState;
    const isInterstate =
      custState.toLowerCase().trim() !== defaultState.toLowerCase().trim();

    let subtotal = 0;
    let itemDiscountTotal = 0;
    let taxableTotal = 0;
    let cgstTotal = 0;
    let sgstTotal = 0;
    let igstTotal = 0;

    billItems.forEach((item) => {
      const qty = Math.max(1, Number(item.quantity) || 1);
      const rate = Math.max(0, Number(item.unitPrice) || 0);
      const discPercent = Math.min(100, Math.max(0, Number(item.discountPercent) || 0));
      const gross = rate * qty;
      const discAmt = (gross * discPercent) / 100;
      const taxable = gross - discAmt;

      subtotal += gross;
      itemDiscountTotal += discAmt;
      taxableTotal += taxable;

      if (billGstApplicable) {
        const gstRate = Number(item.gstRate ?? settings?.defaultGstRate ?? 18) || 18;
        if (isInterstate) {
          igstTotal += (taxable * gstRate) / 100;
        } else {
          cgstTotal += (taxable * (gstRate / 2)) / 100;
          sgstTotal += (taxable * (gstRate / 2)) / 100;
        }
      }
    });

    const labour = Math.max(0, Number(billAdditionalCharges.labourCharges) || 0);
    const transport = Math.max(0, Number(billAdditionalCharges.transportationCharges) || 0);
    const install = Math.max(0, Number(billAdditionalCharges.installationCharges) || 0);
    const other = Math.max(0, Number(billAdditionalCharges.otherWorkshopCharges) || 0);
    const addlDisc = Math.max(0, Number(billAdditionalCharges.additionalDiscount) || 0);

    const additionalChargesSum = labour + transport + install + other;
    taxableTotal += additionalChargesSum;

    if (billGstApplicable && additionalChargesSum > 0) {
      const standardGst = Number(settings?.defaultGstRate) || 18;
      if (isInterstate) {
        igstTotal += (additionalChargesSum * standardGst) / 100;
      } else {
        cgstTotal += (additionalChargesSum * (standardGst / 2)) / 100;
        sgstTotal += (additionalChargesSum * (standardGst / 2)) / 100;
      }
    }

    const gstTotal = cgstTotal + sgstTotal + igstTotal;
    const discountTotal = itemDiscountTotal + addlDisc;
    const grandTotal = Math.max(0, Math.round(taxableTotal + gstTotal - addlDisc));
    const paid = Math.min(grandTotal, Math.max(0, Number(billAmountPaid) || 0));
    const balanceDue = Math.max(0, grandTotal - paid);

    return {
      subtotal: Math.round(subtotal * 100) / 100,
      itemDiscountTotal: Math.round(itemDiscountTotal * 100) / 100,
      additionalDiscount: Math.round(addlDisc * 100) / 100,
      discountTotal: Math.round(discountTotal * 100) / 100,
      taxableTotal: Math.round(taxableTotal * 100) / 100,
      cgstTotal: Math.round(cgstTotal * 100) / 100,
      sgstTotal: Math.round(sgstTotal * 100) / 100,
      igstTotal: Math.round(igstTotal * 100) / 100,
      gstTotal: Math.round(gstTotal * 100) / 100,
      additionalChargesSum: Math.round(additionalChargesSum * 100) / 100,
      grandTotal,
      paid,
      balanceDue,
      isInterstate,
    };
  }, [
    billItems,
    billAdditionalCharges,
    billGstApplicable,
    billAmountPaid,
    billCustomer.state,
    settings,
  ]);

  // Handle adding product from search
  const handleSelectProduct = (product) => {
    setBillItems((prev) => [
      ...prev.filter((i) => i.name.trim() !== ""),
      {
        product: product._id,
        isCustomItem: false,
        name: product.name,
        hsnCode: settings?.defaultHsnCode || "7308",
        quantity: 1,
        unit: "Nos",
        unitPrice: product.price || 0,
        discountPercent: product.discountPercent || 0,
        gstRate: settings?.defaultGstRate || 18,
      },
    ]);
    setProductSearchTerm("");
  };

  const handleAddCustomItem = () => {
    setBillItems((prev) => [
      ...prev,
      {
        product: null,
        isCustomItem: true,
        name: "",
        hsnCode: "7308",
        quantity: 1,
        unit: "Nos",
        unitPrice: 0,
        discountPercent: 0,
        gstRate: 18,
      },
    ]);
  };

  const handleRemoveItem = (index) => {
    setBillItems((prev) => {
      const updated = prev.filter((_, i) => i !== index);
      return updated.length > 0
        ? updated
        : [
            {
              product: null,
              isCustomItem: true,
              name: "",
              hsnCode: "7308",
              quantity: 1,
              unit: "Nos",
              unitPrice: 0,
              discountPercent: 0,
              gstRate: 18,
            },
          ];
    });
  };

  const handleItemChange = (index, field, value) => {
    setBillItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  // ================= 3. ACTIONS =================

  // Create Bill Submit
  const handleCreateBill = async (andPrint = false) => {
    if (!billCustomer.name.trim() || !billCustomer.phone.trim()) {
      window.alert("Please provide Customer Name and Mobile Number.");
      return;
    }

    const validItems = billItems.filter((i) => i.name.trim().length > 0);
    if (validItems.length === 0) {
      window.alert("Please add at least one line item with a name.");
      return;
    }

    setBusy("create-bill");
    setError("");
    setNotice("");

    try {
      const payload = {
        customerDetails: {
          ...billCustomer,
          state: billCustomer.state || settings?.state || "Madhya Pradesh",
        },
        items: validItems,
        additionalCharges: billAdditionalCharges,
        isGstApplicable: billGstApplicable,
        invoiceType: billGstApplicable ? "tax_invoice" : "bill_of_supply",
        paymentMethod: billPaymentMethod,
        amountPaid: billAmountPaid,
        paymentNote: billPaymentNote,
        transactionId: billTransactionId,
        source: billingMode === "pos" ? "counter_pos" : "admin_manual",
        notes: billNotes,
      };

      const { data } = await api.post("/admin/invoices/create-bill", payload);
      setNotice(data.message || "Bill created successfully!");

      // Reset form
      setBillCustomer({
        name: "",
        phone: "",
        email: "",
        billingAddress: "",
        shippingAddress: "",
        state: "Madhya Pradesh",
        pinCode: "",
        gstin: "",
      });
      setBillItems([
        {
          product: null,
          isCustomItem: true,
          name: "",
          hsnCode: "7308",
          quantity: 1,
          unit: "Nos",
          unitPrice: 0,
          discountPercent: 0,
          gstRate: 18,
        },
      ]);
      setBillAdditionalCharges({
        labourCharges: 0,
        transportationCharges: 0,
        installationCharges: 0,
        otherWorkshopCharges: 0,
        additionalDiscount: 0,
      });
      setBillAmountPaid(0);
      setBillPaymentNote("");
      setBillTransactionId("");
      setBillNotes("");

      await loadInvoices();
      await loadDashboard();

      if (andPrint && data.invoice) {
        setPreviewInvoice(data.invoice);
      } else {
        setActiveTab("invoices");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Could not create bill.");
    } finally {
      setBusy("");
    }
  };

  // Download PDF
  const handleDownloadPdf = async (inv) => {
    try {
      const response = await api.get(`/invoices/${inv._id}/pdf`, {
        responseType: "blob",
      });
      const blob = new Blob([response.data], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `${inv.invoiceNumber}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch {
      window.alert("Could not download invoice PDF.");
    }
  };

  // Download Credit Note PDF
  const handleDownloadCreditNotePdf = async (cn) => {
    try {
      const response = await api.get(`/admin/invoices/credit-notes/${cn._id}/pdf`, {
        responseType: "blob",
      });
      const blob = new Blob([response.data], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `${cn.creditNoteNumber}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch {
      window.alert("Could not download credit note PDF.");
    }
  };

  // WhatsApp Share
  const handleShareWhatsApp = async (inv) => {
    try {
      const { data } = await api.post(`/admin/invoices/${inv._id}/share`, {
        channel: "whatsapp",
      });
      if (data.whatsappUrl) {
        window.open(data.whatsappUrl, "_blank");
      }
    } catch {
      window.alert("Could not generate WhatsApp share link.");
    }
  };

  // Record Payment Submit
  const handleRecordPaymentSubmit = async (e) => {
    e.preventDefault();
    if (!paymentModalInvoice) return;
    const amt = Number(paymentInput.amount);
    if (!amt || amt <= 0) {
      window.alert("Please enter a valid payment amount.");
      return;
    }

    setBusy("record-payment");
    try {
      const { data } = await api.post(
        `/admin/invoices/${paymentModalInvoice._id}/record-payment`,
        paymentInput
      );
      setNotice(data.message || "Payment recorded successfully!");
      setPaymentModalInvoice(null);
      setPaymentInput({ amount: "", method: "cash", transactionId: "", note: "" });
      await loadInvoices();
      await loadDashboard();
    } catch (err) {
      setError(err.response?.data?.message || "Could not record payment.");
    } finally {
      setBusy("");
    }
  };

  // Issue Credit Note Submit
  const handleIssueCreditNoteSubmit = async (e) => {
    e.preventDefault();
    if (!creditNoteModalInvoice) return;

    // Filter items selected
    const selected = (creditNoteModalInvoice.items || []).filter(
      (_, idx) => creditNoteInput.selectedItems[idx]
    );

    if (selected.length === 0) {
      window.alert("Please select at least one item to credit/refund.");
      return;
    }

    setBusy("issue-credit-note");
    try {
      const payload = {
        reason: creditNoteInput.reason,
        reasonDescription: creditNoteInput.reasonDescription,
        items: selected,
        refundStatus: creditNoteInput.refundStatus,
        refundTransactionId: creditNoteInput.refundTransactionId,
        notes: creditNoteInput.notes,
      };

      const { data } = await api.post(
        `/admin/invoices/${creditNoteModalInvoice._id}/credit-note`,
        payload
      );
      setNotice(data.message || "Credit note issued successfully!");
      setCreditNoteModalInvoice(null);
      setCreditNoteInput({
        reason: "sales_return",
        reasonDescription: "",
        refundStatus: "refunded_cash",
        refundTransactionId: "",
        notes: "",
        selectedItems: {},
      });
      await loadInvoices();
      await loadDashboard();
      if (activeTab === "creditNotes") await loadCreditNotes();
    } catch (err) {
      setError(err.response?.data?.message || "Could not issue credit note.");
    } finally {
      setBusy("");
    }
  };

  // Delete Invoice
  const handleDeleteInvoice = async (inv) => {
    if (!inv || !inv._id) return;
    const confirmDelete = window.confirm(
      `Are you sure you want to permanently delete Invoice "${inv.invoiceNumber}" from the database?\n\nCustomer: ${
        inv.customerDetails?.name || "Customer"
      }\nGrand Total: ₹${money(inv.priceSummary?.grandTotal)}\n\n⚠️ This will permanently remove the invoice from MongoDB.`
    );
    if (!confirmDelete) return;

    setBusy(`delete-${inv._id}`);
    setError("");
    setNotice("");

    try {
      const { data } = await api.delete(`/admin/invoices/${inv._id}`);
      setNotice(
        data.message ||
          `Invoice ${inv.invoiceNumber} deleted from database successfully.`
      );
      if (
        previewInvoice &&
        (previewInvoice._id === inv._id ||
          previewInvoice.invoiceNumber === inv.invoiceNumber)
      ) {
        setPreviewInvoice(null);
      }
      setInvoices((prev) => prev.filter((item) => item._id !== inv._id));
      await loadInvoices();
      await loadDashboard();
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not delete invoice from database."
      );
    } finally {
      setBusy("");
    }
  };

  // Save Settings Submit
  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const { data } = await api.put("/admin/invoices/settings", settings);
      setNotice(data.message || "Settings saved successfully.");
      setSettings(data.settings);
    } catch (err) {
      setError(err.response?.data?.message || "Could not save settings.");
    } finally {
      setSavingSettings(false);
    }
  };

  // Load Reports
  const handleGenerateReport = async () => {
    setLoadingReport(true);
    try {
      const { data } = await api.get("/admin/invoices/reports", {
        params: {
          type: reportType,
          startDate: reportStartDate,
          endDate: reportEndDate,
          format: "json",
        },
      });
      setReportData(data);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load report.");
    } finally {
      setLoadingReport(false);
    }
  };

  const handleExportReportCsv = () => {
    const url = `${api.defaults.baseURL}/admin/invoices/reports?type=${reportType}&startDate=${reportStartDate}&endDate=${reportEndDate}&format=csv`;
    window.open(url, "_blank");
  };

  // Filter Catalog Products for Live Bill Search
  const filteredCatalog = catalogProducts.filter((p) =>
    (p.name || "").toLowerCase().includes(productSearchTerm.toLowerCase())
  );

  return (
    <main className="admin-invoices-page container section">
      {/* Header & Title */}
      <div className="billing-page-header">
        <div>
          <span className="eyebrow">ENTERPRISE BILLING & GST SUITE</span>
          <h1>Billing & Invoice Hub</h1>
          <p>
            Unified Tax Invoicing, Counter POS Billing, Customer Ledger & GST
            Compliance for Vishwakarma Engineer Workshop.
          </p>
        </div>

        <div className="header-action-pills">
          <button
            type="button"
            className={`tab-pill-btn ${activeTab === "create" ? "active-create" : ""}`}
            onClick={() => setActiveTab("create")}
          >
            <Plus size={16} />
            <span>Create New Bill</span>
          </button>
          <button
            type="button"
            className={`tab-pill-btn ${activeTab === "dashboard" ? "active" : ""}`}
            onClick={() => setActiveTab("dashboard")}
          >
            <BarChart3 size={16} />
            <span>Analytics</span>
          </button>
        </div>
      </div>

      {/* Global Notice / Error alerts */}
      {notice && (
        <div className="notice" role="status">
          <CheckCircle2 size={18} />
          <span>{notice}</span>
          <button
            type="button"
            className="notice-dismiss-btn"
            onClick={() => setNotice("")}
          >
            <X size={14} />
          </button>
        </div>
      )}

      {error && (
        <div className="error-message" role="alert">
          <AlertCircle size={18} />
          <span>{error}</span>
          <button
            type="button"
            className="notice-dismiss-btn"
            onClick={() => setError("")}
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Primary Navigation Tabs */}
      <div className="billing-tabs-navigation">
        <button
          type="button"
          className={`billing-tab-link ${activeTab === "dashboard" ? "active" : ""}`}
          onClick={() => setActiveTab("dashboard")}
        >
          <BarChart3 size={16} />
          <span>Dashboard</span>
        </button>
        <button
          type="button"
          className={`billing-tab-link ${activeTab === "invoices" ? "active" : ""}`}
          onClick={() => setActiveTab("invoices")}
        >
          <Receipt size={16} />
          <span>All Invoices ({summary.totalInvoices || 0})</span>
        </button>
        <button
          type="button"
          className={`billing-tab-link ${activeTab === "create" ? "active" : ""}`}
          onClick={() => setActiveTab("create")}
        >
          <Plus size={16} />
          <span>Create Bill / POS</span>
        </button>
        <button
          type="button"
          className={`billing-tab-link ${activeTab === "customers" ? "active" : ""}`}
          onClick={() => setActiveTab("customers")}
        >
          <Users size={16} />
          <span>Customer Ledger</span>
        </button>
        <button
          type="button"
          className={`billing-tab-link ${activeTab === "creditNotes" ? "active" : ""}`}
          onClick={() => setActiveTab("creditNotes")}
        >
          <RotateCcw size={16} />
          <span>Credit Notes</span>
        </button>
        <button
          type="button"
          className={`billing-tab-link ${activeTab === "reports" ? "active" : ""}`}
          onClick={() => setActiveTab("reports")}
        >
          <FileSpreadsheet size={16} />
          <span>GST & Reports</span>
        </button>
        <button
          type="button"
          className={`billing-tab-link ${activeTab === "settings" ? "active" : ""}`}
          onClick={() => setActiveTab("settings")}
        >
          <Settings size={16} />
          <span>GST Settings</span>
        </button>
      </div>

      {/* =========================================================================
          TAB 1: PROFESSIONAL BILLING DASHBOARD & ANALYTICS
      ========================================================================== */}
      {activeTab === "dashboard" && (
        <section className="billing-tab-content">
          {loadingDashboard ? (
            <div className="table-loading-state">
              <RefreshCw size={24} className="spin-icon" />
              <span>Loading billing dashboard metrics...</span>
            </div>
          ) : dashboardData ? (
            <div className="dashboard-view-wrapper">
              {/* Primary Metric KPI Cards */}
              <div className="kpi-cards-grid">
                <div className="kpi-card highlight-blue">
                  <div className="kpi-card-header">
                    <span>Total Sales</span>
                    <IndianRupee size={20} className="kpi-icon blue" />
                  </div>
                  <strong>₹{money(dashboardData.cards?.totalSales)}</strong>
                  <span className="kpi-subtitle">
                    {dashboardData.cards?.totalInvoices} Invoices Issued
                  </span>
                </div>

                <div className="kpi-card highlight-green">
                  <div className="kpi-card-header">
                    <span>Today's Sales</span>
                    <Calendar size={20} className="kpi-icon green" />
                  </div>
                  <strong>₹{money(dashboardData.cards?.todaySales)}</strong>
                  <span className="kpi-subtitle">Settled today</span>
                </div>

                <div className="kpi-card highlight-gold">
                  <div className="kpi-card-header">
                    <span>This Month</span>
                    <Clock size={20} className="kpi-icon gold" />
                  </div>
                  <strong>₹{money(dashboardData.cards?.monthlySales)}</strong>
                  <span className="kpi-subtitle">Current Month Sales</span>
                </div>

                <div className="kpi-card highlight-amber">
                  <div className="kpi-card-header">
                    <span>Total GST Collected</span>
                    <ShieldCheck size={20} className="kpi-icon amber" />
                  </div>
                  <strong>₹{money(dashboardData.cards?.totalGstCollected)}</strong>
                  <span className="kpi-subtitle">
                    CGST + SGST + IGST Breakdown
                  </span>
                </div>
              </div>

              {/* Secondary Status Cards */}
              <div className="secondary-kpis-grid">
                <div className="stat-pill-box status-paid">
                  <span>Paid Invoices</span>
                  <strong>{dashboardData.cards?.paidInvoices}</strong>
                </div>
                <div className="stat-pill-box status-partial">
                  <span>Partial Payments</span>
                  <strong>{dashboardData.cards?.partialPayments}</strong>
                </div>
                <div className="stat-pill-box status-unpaid">
                  <span>Pending Invoices</span>
                  <strong>{dashboardData.cards?.unpaidInvoices}</strong>
                </div>
                <div className="stat-pill-box status-balance">
                  <span>Pending Balance Due</span>
                  <strong>₹{money(dashboardData.cards?.pendingPayments)}</strong>
                </div>
                <div className="stat-pill-box status-refunds">
                  <span>Total Refunds / Credit</span>
                  <strong>₹{money(dashboardData.cards?.totalRefunds)}</strong>
                </div>
              </div>

              {/* Visual Analytics / Charts Row */}
              <div className="analytics-charts-grid">
                {/* Daily Sales Bar Chart */}
                <div className="chart-card">
                  <div className="chart-card-title">
                    <h3>Daily Sales Trend (Last 14 Days)</h3>
                    <span className="badge-tag">Daily Volume</span>
                  </div>

                  <div className="css-bar-chart-container">
                    {(dashboardData.charts?.dailySales || []).map((day, idx) => {
                      const maxDaily = Math.max(
                        ...dashboardData.charts.dailySales.map((d) => d.sales),
                        1000
                      );
                      const heightPercent = Math.min(
                        100,
                        Math.max(4, (day.sales / maxDaily) * 100)
                      );
                      return (
                        <div key={idx} className="chart-column">
                          <div className="column-bar-track">
                            <div
                              className="column-bar-fill"
                              style={{ height: `${heightPercent}%` }}
                              title={`${day.label}: ₹${money(day.sales)} (${day.count} bills)`}
                            />
                          </div>
                          <span className="column-label">{day.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* GST Breakdown & Payment Methods */}
                <div className="chart-card">
                  <div className="chart-card-title">
                    <h3>GST Collected & Payment Methods</h3>
                    <span className="badge-tag">Tax Breakdown</span>
                  </div>

                  <div className="gst-summary-bars">
                    <div className="gst-summary-row">
                      <span>CGST (Central Tax)</span>
                      <strong>₹{money(dashboardData.charts?.gstSummary?.cgst)}</strong>
                    </div>
                    <div className="gst-summary-row">
                      <span>SGST (State Tax)</span>
                      <strong>₹{money(dashboardData.charts?.gstSummary?.sgst)}</strong>
                    </div>
                    <div className="gst-summary-row">
                      <span>IGST (Integrated Tax)</span>
                      <strong>₹{money(dashboardData.charts?.gstSummary?.igst)}</strong>
                    </div>
                    <div className="gst-summary-total">
                      <span>Net GST Realized:</span>
                      <strong>₹{money(dashboardData.charts?.gstSummary?.total)}</strong>
                    </div>
                  </div>

                  <div className="payment-methods-list">
                    <h4>Payment Distribution</h4>
                    <div className="payment-tags-wrap">
                      {(dashboardData.charts?.paymentMethods || []).map(
                        (pm, i) => (
                          <div key={i} className="payment-tag">
                            <span className="pm-label">{pm.method}</span>
                            <strong className="pm-val">₹{money(pm.amount)}</strong>
                          </div>
                        )
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="table-empty-state">No dashboard data available.</div>
          )}
        </section>
      )}

      {/* =========================================================================
          TAB 2: ALL INVOICES LIST & ACTIONS
      ========================================================================== */}
      {activeTab === "invoices" && (
        <section className="billing-tab-content">
          {/* Quick Metrics Bar */}
          <div className="invoices-summary-grid">
            <div className="inv-stat-card">
              <FileText size={24} className="icon-blue" />
              <div>
                <span>Total Invoices</span>
                <strong>{summary.totalInvoices}</strong>
              </div>
            </div>

            <div className="inv-stat-card">
              <IndianRupee size={24} className="icon-gold" />
              <div>
                <span>Total Billed</span>
                <strong>₹{money(summary.totalRevenue)}</strong>
              </div>
            </div>

            <div className="inv-stat-card">
              <CheckCircle2 size={24} className="icon-green" />
              <div>
                <span>Amount Collected</span>
                <strong>₹{money(summary.totalCollected)}</strong>
              </div>
            </div>

            <div className="inv-stat-card">
              <Clock size={24} className="icon-amber" />
              <div>
                <span>Pending Balance Due</span>
                <strong>₹{money(summary.totalPending)}</strong>
              </div>
            </div>
          </div>

          {/* Search & Filters Toolbar */}
          <div className="invoices-toolbar">
            <div className="toolbar-search-box">
              <Search size={16} />
              <input
                type="text"
                placeholder="Search invoice number, customer name, phone, or GSTIN..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
              {search && (
                <button
                  type="button"
                  className="clear-search-btn"
                  onClick={() => setSearch("")}
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <div className="toolbar-controls">
              <label>
                <Filter size={14} />
                <select
                  value={paymentStatus}
                  onChange={(e) => {
                    setPaymentStatus(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="all">All Payment Statuses</option>
                  <option value="paid">Paid</option>
                  <option value="partially_paid">Partially Paid</option>
                  <option value="pending">Pending</option>
                  <option value="refunded">Refunded</option>
                </select>
              </label>

              <label>
                <Layers size={14} />
                <select
                  value={sourceFilter}
                  onChange={(e) => {
                    setSourceFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="all">All Channels</option>
                  <option value="counter_pos">Counter POS</option>
                  <option value="online_store">Online Store</option>
                  <option value="admin_manual">Workshop Manual</option>
                </select>
              </label>

              <label>
                <Calendar size={14} />
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    setPage(1);
                  }}
                  title="From Date"
                />
              </label>

              <label>
                <span>To</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => {
                    setEndDate(e.target.value);
                    setPage(1);
                  }}
                  title="To Date"
                />
              </label>

              <button
                type="button"
                className="btn-refresh"
                onClick={loadInvoices}
                title="Refresh invoices"
              >
                <RefreshCw size={15} />
              </button>
            </div>
          </div>

          {/* Invoices Data Table */}
          <div className="invoices-table-card">
            <div className="table-responsive">
              <table className="admin-invoices-table">
                <thead>
                  <tr>
                    <th>Invoice No & Type</th>
                    <th>Date</th>
                    <th>Customer Details</th>
                    <th>Channel</th>
                    <th>Taxable</th>
                    <th>GST</th>
                    <th>Grand Total</th>
                    <th>Paid</th>
                    <th>Balance</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="11" className="table-loading-state">
                        <RefreshCw size={20} className="spin-icon" />
                        <span>Loading invoices...</span>
                      </td>
                    </tr>
                  ) : invoices.length === 0 ? (
                    <tr>
                      <td colSpan="11" className="table-empty-state">
                        No invoices match your search filters.
                      </td>
                    </tr>
                  ) : (
                    invoices.map((inv) => {
                      const pStatus = inv.paymentDetails?.paymentStatus || "pending";
                      const amtPaid =
                        inv.amountPaid ||
                        (pStatus === "paid" ? inv.priceSummary?.grandTotal : 0) ||
                        0;
                      const balDue =
                        inv.balanceDue !== undefined
                          ? inv.balanceDue
                          : Math.max(0, (inv.priceSummary?.grandTotal || 0) - amtPaid);
                      return (
                        <tr key={inv._id}>
                          <td>
                            <strong className="inv-num-link" onClick={() => setPreviewInvoice(inv)}>
                              {inv.invoiceNumber}
                            </strong>
                            <span className="inv-type-badge">
                              {inv.isGstApplicable !== false &&
                              inv.invoiceType !== "bill_of_supply"
                                ? "TAX INVOICE"
                                : "BILL OF SUPPLY"}
                            </span>
                          </td>

                          <td>
                            <div className="date-block">
                              <span>{formatDate(inv.invoiceDate)}</span>
                            </div>
                          </td>

                          <td>
                            <div className="cust-block">
                              <span className="cust-name">
                                {inv.customerDetails?.name || "Customer"}
                              </span>
                              <span className="cust-meta">
                                📞 {inv.customerDetails?.phone || "—"}
                              </span>
                              {inv.customerDetails?.gstin && (
                                <span className="cust-gstin">
                                  GSTIN: {inv.customerDetails.gstin}
                                </span>
                              )}
                            </div>
                          </td>

                          <td>
                            <span
                              className={`source-badge ${
                                inv.source === "counter_pos"
                                  ? "badge-pos"
                                  : inv.source === "online_store"
                                  ? "badge-online"
                                  : "badge-manual"
                              }`}
                            >
                              {inv.source === "counter_pos"
                                ? "POS Counter"
                                : inv.source === "online_store"
                                ? "Online Store"
                                : "Workshop"}
                            </span>
                          </td>

                          <td>₹{money(inv.priceSummary?.taxableAmount)}</td>
                          <td>₹{money(inv.priceSummary?.gstTotal)}</td>
                          <td>
                            <strong>₹{money(inv.priceSummary?.grandTotal)}</strong>
                          </td>

                          <td className="text-green">₹{money(amtPaid)}</td>

                          <td>
                            <span
                              className={
                                balDue > 0
                                  ? "balance-due-pill text-red"
                                  : "balance-due-pill text-green"
                              }
                            >
                              ₹{money(balDue)}
                            </span>
                          </td>

                          <td>
                            <span
                              className={`status-chip ${
                                pStatus === "paid"
                                  ? "chip-paid"
                                  : pStatus === "partially_paid"
                                  ? "chip-partial"
                                  : pStatus === "refunded"
                                  ? "chip-refunded"
                                  : "chip-pending"
                              }`}
                            >
                              {pStatus.replace("_", " ").toUpperCase()}
                            </span>
                          </td>

                          <td>
                            <div className="table-actions-group">
                              <button
                                type="button"
                                className="action-btn-icon view"
                                title="View & Print Invoice"
                                onClick={() => setPreviewInvoice(inv)}
                              >
                                <Eye size={15} />
                              </button>

                              <button
                                type="button"
                                className="action-btn-icon download"
                                title="Download PDF"
                                onClick={() => handleDownloadPdf(inv)}
                              >
                                <Download size={15} />
                              </button>

                              <button
                                type="button"
                                className="action-btn-icon payment"
                                title="Record Payment"
                                onClick={() => {
                                  setPaymentModalInvoice(inv);
                                  setPaymentInput({
                                    amount: String(balDue > 0 ? balDue : ""),
                                    method: "cash",
                                    transactionId: "",
                                    note: "",
                                  });
                                }}
                              >
                                <IndianRupee size={15} />
                              </button>

                              <button
                                type="button"
                                className="action-btn-icon credit"
                                title="Issue Credit Note / Return"
                                onClick={() => {
                                  setCreditNoteModalInvoice(inv);
                                  setCreditNoteInput({
                                    reason: "sales_return",
                                    reasonDescription: "",
                                    refundStatus: "refunded_cash",
                                    refundTransactionId: "",
                                    notes: "",
                                    selectedItems: {},
                                  });
                                }}
                              >
                                <RotateCcw size={15} />
                              </button>

                              <button
                                type="button"
                                className="action-btn-icon share"
                                title="Share on WhatsApp"
                                onClick={() => handleShareWhatsApp(inv)}
                              >
                                <Share2 size={15} />
                              </button>

                              <button
                                type="button"
                                className="action-btn-icon delete"
                                title="Permanently Delete Invoice"
                                disabled={busy === `delete-${inv._id}`}
                                onClick={() => handleDeleteInvoice(inv)}
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pagination.pages > 1 && (
              <div className="pagination-bar">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </button>
                <span>
                  Page {pagination.page} of {pagination.pages} ({pagination.total} total)
                </span>
                <button
                  type="button"
                  disabled={page >= pagination.pages}
                  onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
                >
                  Next
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      {/* =========================================================================
          TAB 3: CREATE NEW BILL & OFFLINE POS COUNTER
      ========================================================================== */}
      {activeTab === "create" && (
        <section className="billing-tab-content create-bill-section">
          {/* Mode Switcher */}
          <div className="pos-mode-toggle-card">
            <div className="mode-tabs">
              <button
                type="button"
                className={`mode-btn ${billingMode === "pos" ? "active" : ""}`}
                onClick={() => setBillingMode("pos")}
              >
                <Receipt size={16} />
                <span>Quick Counter POS Billing</span>
              </button>
              <button
                type="button"
                className={`mode-btn ${billingMode === "standard" ? "active" : ""}`}
                onClick={() => setBillingMode("standard")}
              >
                <Building size={16} />
                <span>Comprehensive Workshop Bill</span>
              </button>
            </div>

            <div className="gst-toggle-switch">
              <label>
                <input
                  type="checkbox"
                  checked={billGstApplicable}
                  onChange={(e) => setBillGstApplicable(e.target.checked)}
                />
                <span className="slider-label">
                  {billGstApplicable
                    ? "GST Tax Invoice (18% / Inter-state IGST)"
                    : "Non-GST / Bill of Supply Mode"}
                </span>
              </label>
            </div>
          </div>

          <div className="bill-editor-grid">
            {/* Left: Customer & Line Items */}
            <div className="bill-editor-main">
              {/* Customer Card */}
              <div className="bill-card customer-card">
                <div className="card-title-row">
                  <h3>Customer Information</h3>
                  <span className="card-hint">
                    {billingMode === "pos"
                      ? "Name & Mobile are required for POS receipt"
                      : "Enter full delivery & GST details"}
                  </span>
                </div>

                <div className="form-fields-grid-3">
                  <div className="form-group">
                    <label>
                      Customer Name <span className="req">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Ramesh Sharma"
                      value={billCustomer.name}
                      onChange={(e) =>
                        setBillCustomer({ ...billCustomer, name: e.target.value })
                      }
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>
                      Mobile Phone <span className="req">*</span>
                    </label>
                    <input
                      type="tel"
                      placeholder="e.g. 9826012345"
                      value={billCustomer.phone}
                      onChange={(e) =>
                        setBillCustomer({ ...billCustomer, phone: e.target.value })
                      }
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Email Address</label>
                    <input
                      type="email"
                      placeholder="e.g. customer@gmail.com"
                      value={billCustomer.email}
                      onChange={(e) =>
                        setBillCustomer({ ...billCustomer, email: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="form-fields-grid-3">
                  <div className="form-group">
                    <label>Billing Address</label>
                    <input
                      type="text"
                      placeholder="Workshop Counter / Site Address"
                      value={billCustomer.billingAddress}
                      onChange={(e) =>
                        setBillCustomer({
                          ...billCustomer,
                          billingAddress: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label>Place of Supply (State)</label>
                    <select
                      value={billCustomer.state}
                      onChange={(e) =>
                        setBillCustomer({ ...billCustomer, state: e.target.value })
                      }
                    >
                      {INDIAN_STATES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Buyer GSTIN (Optional)</label>
                    <input
                      type="text"
                      placeholder="23AAAAA0000A1Z5"
                      value={billCustomer.gstin}
                      onChange={(e) =>
                        setBillCustomer({
                          ...billCustomer,
                          gstin: e.target.value.toUpperCase(),
                        })
                      }
                    />
                  </div>
                </div>
              </div>

              {/* Product Search & Line Items */}
              <div className="bill-card items-card">
                <div className="card-title-row">
                  <h3>Products & Fabrication Services</h3>
                  <div className="product-quick-search-box">
                    <Search size={15} />
                    <input
                      type="text"
                      placeholder="Search existing products to add..."
                      value={productSearchTerm}
                      onChange={(e) => setProductSearchTerm(e.target.value)}
                    />
                    {productSearchTerm && (
                      <div className="search-dropdown-menu">
                        {filteredCatalog.length === 0 ? (
                          <div className="dropdown-empty">No products found</div>
                        ) : (
                          filteredCatalog.slice(0, 6).map((p) => (
                            <div
                              key={p._id}
                              className="dropdown-item"
                              onClick={() => handleSelectProduct(p)}
                            >
                              <span>{p.name}</span>
                              <strong>₹{money(p.price)}</strong>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Items Table */}
                <div className="bill-items-table-wrap">
                  <table className="bill-items-table">
                    <thead>
                      <tr>
                        <th style={{ width: "35%" }}>Item / Service Name</th>
                        <th style={{ width: "12%" }}>HSN/SAC</th>
                        <th style={{ width: "10%" }}>Qty</th>
                        <th style={{ width: "10%" }}>Unit</th>
                        <th style={{ width: "15%" }}>Rate (₹)</th>
                        <th style={{ width: "10%" }}>Disc %</th>
                        <th style={{ width: "8%" }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {billItems.map((item, idx) => (
                        <tr key={idx}>
                          <td>
                            <input
                              type="text"
                              className="item-name-input"
                              placeholder="Fabrication Item / Job Name"
                              value={item.name}
                              onChange={(e) =>
                                handleItemChange(idx, "name", e.target.value)
                              }
                            />
                          </td>
                          <td>
                            <input
                              type="text"
                              className="hsn-input"
                              value={item.hsnCode}
                              onChange={(e) =>
                                handleItemChange(idx, "hsnCode", e.target.value)
                              }
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              min="1"
                              className="qty-input"
                              value={item.quantity}
                              onChange={(e) =>
                                handleItemChange(idx, "quantity", e.target.value)
                              }
                            />
                          </td>
                          <td>
                            <select
                              value={item.unit}
                              onChange={(e) =>
                                handleItemChange(idx, "unit", e.target.value)
                              }
                            >
                              <option value="Nos">Nos</option>
                              <option value="Kg">Kg</option>
                              <option value="Ton">Ton</option>
                              <option value="Mtr">Mtr</option>
                              <option value="SqFt">SqFt</option>
                              <option value="Unit">Unit</option>
                              <option value="Job">Job</option>
                            </select>
                          </td>
                          <td>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              className="price-input"
                              value={item.unitPrice}
                              onChange={(e) =>
                                handleItemChange(idx, "unitPrice", e.target.value)
                              }
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              min="0"
                              max="100"
                              className="disc-input"
                              value={item.discountPercent}
                              onChange={(e) =>
                                handleItemChange(idx, "discountPercent", e.target.value)
                              }
                            />
                          </td>
                          <td style={{ textAlign: "center" }}>
                            <button
                              type="button"
                              className="btn-remove-line"
                              title="Remove item"
                              onClick={() => handleRemoveItem(idx)}
                            >
                              <Trash2 size={15} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="add-line-btn-wrap">
                  <button
                    type="button"
                    className="btn-add-line"
                    onClick={handleAddCustomItem}
                  >
                    <Plus size={15} />
                    <span>Add Custom Service / Line Item</span>
                  </button>
                </div>
              </div>

              {/* Additional Workshop Charges (Labour, Transport, Installation) */}
              <div className="bill-card charges-card">
                <h3>Workshop Add-ons & Extra Charges</h3>
                <div className="form-fields-grid-4">
                  <div className="form-group">
                    <label>Labour Charges (₹)</label>
                    <input
                      type="number"
                      min="0"
                      value={billAdditionalCharges.labourCharges}
                      onChange={(e) =>
                        setBillAdditionalCharges({
                          ...billAdditionalCharges,
                          labourCharges: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label>Transportation (₹)</label>
                    <input
                      type="number"
                      min="0"
                      value={billAdditionalCharges.transportationCharges}
                      onChange={(e) =>
                        setBillAdditionalCharges({
                          ...billAdditionalCharges,
                          transportationCharges: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label>Installation / Fitting (₹)</label>
                    <input
                      type="number"
                      min="0"
                      value={billAdditionalCharges.installationCharges}
                      onChange={(e) =>
                        setBillAdditionalCharges({
                          ...billAdditionalCharges,
                          installationCharges: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label>Other Workshop Charges (₹)</label>
                    <input
                      type="number"
                      min="0"
                      value={billAdditionalCharges.otherWorkshopCharges}
                      onChange={(e) =>
                        setBillAdditionalCharges({
                          ...billAdditionalCharges,
                          otherWorkshopCharges: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>

                <div className="form-group" style={{ marginTop: "10px" }}>
                  <label>Special Bill Discount (Flat ₹)</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={billAdditionalCharges.additionalDiscount}
                    onChange={(e) =>
                      setBillAdditionalCharges({
                        ...billAdditionalCharges,
                        additionalDiscount: e.target.value,
                      })
                    }
                  />
                </div>
              </div>
            </div>

            {/* Right: Payment & Live Calculation Sidebar */}
            <div className="bill-editor-sidebar">
              <div className="live-calculation-card">
                <h3>Bill Calculation & Totals</h3>

                <div className="calc-rows-list">
                  <div className="calc-row">
                    <span>Subtotal Gross:</span>
                    <span>₹{money(billCalculations.subtotal)}</span>
                  </div>

                  {billCalculations.discountTotal > 0 && (
                    <div className="calc-row text-green">
                      <span>Total Discount:</span>
                      <span>-₹{money(billCalculations.discountTotal)}</span>
                    </div>
                  )}

                  {billCalculations.additionalChargesSum > 0 && (
                    <div className="calc-row">
                      <span>Labour & Add-ons:</span>
                      <span>+₹{money(billCalculations.additionalChargesSum)}</span>
                    </div>
                  )}

                  <div className="calc-row">
                    <span>Taxable Base:</span>
                    <span>₹{money(billCalculations.taxableTotal)}</span>
                  </div>

                  {billGstApplicable ? (
                    <>
                      {billCalculations.isInterstate ? (
                        <div className="calc-row">
                          <span>IGST (Inter-state):</span>
                          <span>₹{money(billCalculations.igstTotal)}</span>
                        </div>
                      ) : (
                        <>
                          <div className="calc-row">
                            <span>CGST (Central):</span>
                            <span>₹{money(billCalculations.cgstTotal)}</span>
                          </div>
                          <div className="calc-row">
                            <span>SGST (State):</span>
                            <span>₹{money(billCalculations.sgstTotal)}</span>
                          </div>
                        </>
                      )}
                    </>
                  ) : (
                    <div className="calc-row text-muted">
                      <span>GST (Non-GST Mode):</span>
                      <span>NIL (0.00)</span>
                    </div>
                  )}

                  <div className="calc-divider"></div>

                  <div className="calc-row grand-total-row">
                    <strong>GRAND TOTAL:</strong>
                    <strong>₹{money(billCalculations.grandTotal)}</strong>
                  </div>
                </div>

                {/* Counter Payment Collection */}
                <div className="payment-collection-block">
                  <h4>Counter Payment Collection</h4>

                  <div className="form-group">
                    <label>Payment Method</label>
                    <select
                      value={billPaymentMethod}
                      onChange={(e) => setBillPaymentMethod(e.target.value)}
                    >
                      <option value="cash">Cash</option>
                      <option value="upi">UPI / QR Code</option>
                      <option value="card">Card (POS Swiped)</option>
                      <option value="bank-transfer">Direct Bank Transfer</option>
                      <option value="cheque">Cheque</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Amount Received Now (₹)</label>
                    <input
                      type="number"
                      min="0"
                      max={billCalculations.grandTotal}
                      value={billAmountPaid}
                      onChange={(e) => setBillAmountPaid(e.target.value)}
                    />
                    <div className="quick-pay-pills">
                      <button
                        type="button"
                        onClick={() => setBillAmountPaid(billCalculations.grandTotal)}
                      >
                        Full (₹{money(billCalculations.grandTotal)})
                      </button>
                      <button type="button" onClick={() => setBillAmountPaid(0)}>
                        Unpaid (₹0)
                      </button>
                    </div>
                  </div>

                  <div className="calc-row balance-display-row">
                    <span>Remaining Balance Due:</span>
                    <strong
                      className={
                        billCalculations.balanceDue > 0 ? "text-red" : "text-green"
                      }
                    >
                      ₹{money(billCalculations.balanceDue)}
                    </strong>
                  </div>

                  <div className="form-group">
                    <label>Transaction ID / UPI Ref</label>
                    <input
                      type="text"
                      placeholder="e.g. UTR / Receipt Ref"
                      value={billTransactionId}
                      onChange={(e) => setBillTransactionId(e.target.value)}
                    />
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="bill-submit-actions">
                  <button
                    type="button"
                    className="btn-create-bill-primary"
                    disabled={busy === "create-bill"}
                    onClick={() => handleCreateBill(false)}
                  >
                    <Save size={16} />
                    <span>Save & Issue Bill</span>
                  </button>

                  <button
                    type="button"
                    className="btn-create-bill-print"
                    disabled={busy === "create-bill"}
                    onClick={() => handleCreateBill(true)}
                  >
                    <Printer size={16} />
                    <span>Save & Quick Print</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* =========================================================================
          TAB 4: CUSTOMER DIRECTORY & LEDGER
      ========================================================================== */}
      {activeTab === "customers" && (
        <section className="billing-tab-content">
          <div className="invoices-toolbar">
            <div className="toolbar-search-box">
              <Search size={16} />
              <input
                type="text"
                placeholder="Search customer name, mobile, email or GSTIN..."
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
              />
            </div>
            <button
              type="button"
              className="btn-refresh"
              onClick={loadCustomers}
            >
              <RefreshCw size={15} />
            </button>
          </div>

          <div className="invoices-table-card">
            <div className="table-responsive">
              <table className="admin-invoices-table">
                <thead>
                  <tr>
                    <th>Customer Name</th>
                    <th>Phone</th>
                    <th>Email</th>
                    <th>GSTIN</th>
                    <th>State</th>
                    <th>Invoices</th>
                    <th>Total Spend</th>
                    <th>Total Paid</th>
                    <th>Outstanding Due</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingCustomers ? (
                    <tr>
                      <td colSpan="10" className="table-loading-state">
                        <RefreshCw size={20} className="spin-icon" />
                        <span>Loading customer ledger...</span>
                      </td>
                    </tr>
                  ) : customers.length === 0 ? (
                    <tr>
                      <td colSpan="10" className="table-empty-state">
                        No customer purchase history found.
                      </td>
                    </tr>
                  ) : (
                    customers.map((c, i) => (
                      <tr key={i}>
                        <td>
                          <strong>{c.name || "Customer"}</strong>
                        </td>
                        <td>{c.phone}</td>
                        <td>{c.email || "—"}</td>
                        <td>{c.gstin || "—"}</td>
                        <td>{c.state || "Madhya Pradesh"}</td>
                        <td>{c.totalInvoices}</td>
                        <td>₹{money(c.totalPurchases)}</td>
                        <td className="text-green">₹{money(c.totalPaid)}</td>
                        <td>
                          <span
                            className={
                              c.totalOutstanding > 0 ? "text-red" : "text-green"
                            }
                          >
                            ₹{money(c.totalOutstanding)}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn-view-customer-history"
                            onClick={async () => {
                              try {
                                const { data } = await api.get(
                                  `/admin/invoices/customers/${c.phone}/history`
                                );
                                setSelectedCustomerHistory({
                                  customer: c,
                                  invoices: data.invoices || [],
                                });
                              } catch {
                                window.alert("Could not load customer history.");
                              }
                            }}
                          >
                            <Receipt size={14} />
                            <span>Billing History</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* =========================================================================
          TAB 5: CREDIT NOTES & RETURNS
      ========================================================================== */}
      {activeTab === "creditNotes" && (
        <section className="billing-tab-content">
          <div className="invoices-toolbar">
            <div className="toolbar-search-box">
              <Search size={16} />
              <input
                type="text"
                placeholder="Search credit note number or original invoice number..."
                value={creditNoteSearch}
                onChange={(e) => setCreditNoteSearch(e.target.value)}
              />
            </div>
            <button
              type="button"
              className="btn-refresh"
              onClick={loadCreditNotes}
            >
              <RefreshCw size={15} />
            </button>
          </div>

          <div className="invoices-table-card">
            <div className="table-responsive">
              <table className="admin-invoices-table">
                <thead>
                  <tr>
                    <th>Credit Note No</th>
                    <th>Date</th>
                    <th>Original Invoice</th>
                    <th>Customer</th>
                    <th>Reason</th>
                    <th>Taxable Credited</th>
                    <th>Total Credited</th>
                    <th>Refund Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingCreditNotes ? (
                    <tr>
                      <td colSpan="9" className="table-loading-state">
                        <RefreshCw size={20} className="spin-icon" />
                        <span>Loading credit notes...</span>
                      </td>
                    </tr>
                  ) : creditNotes.length === 0 ? (
                    <tr>
                      <td colSpan="9" className="table-empty-state">
                        No credit notes issued.
                      </td>
                    </tr>
                  ) : (
                    creditNotes.map((cn) => (
                      <tr key={cn._id}>
                        <td>
                          <strong className="text-red">{cn.creditNoteNumber}</strong>
                        </td>
                        <td>{formatDate(cn.creditNoteDate)}</td>
                        <td>
                          <strong>{cn.originalInvoiceNumber}</strong>
                        </td>
                        <td>{cn.customerDetails?.name || "Customer"}</td>
                        <td>
                          <span className="badge-reason">
                            {(cn.reason || "sales_return")
                              .replace(/_/g, " ")
                              .toUpperCase()}
                          </span>
                        </td>
                        <td>₹{money(cn.taxableAmount)}</td>
                        <td>
                          <strong className="text-red">
                            ₹{money(cn.totalAmount)}
                          </strong>
                        </td>
                        <td>
                          <span className="chip-refunded">
                            {(cn.refundStatus || "refunded_cash")
                              .replace(/_/g, " ")
                              .toUpperCase()}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="action-btn-icon download"
                            title="Download Credit Note PDF"
                            onClick={() => handleDownloadCreditNotePdf(cn)}
                          >
                            <Download size={15} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* =========================================================================
          TAB 6: REPORTS & GSTR-1 TAX EXPORTS
      ========================================================================== */}
      {activeTab === "reports" && (
        <section className="billing-tab-content">
          <div className="reports-filter-card">
            <div className="form-fields-grid-3">
              <div className="form-group">
                <label>Report Format</label>
                <select
                  value={reportType}
                  onChange={(e) => setReportType(e.target.value)}
                >
                  <option value="sales_summary">Sales & Turnover Summary</option>
                  <option value="gstr1">
                    GSTR-1 Format (B2B, B2C, HSN Summary)
                  </option>
                </select>
              </div>

              <div className="form-group">
                <label>From Date</label>
                <input
                  type="date"
                  value={reportStartDate}
                  onChange={(e) => setReportStartDate(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label>To Date</label>
                <input
                  type="date"
                  value={reportEndDate}
                  onChange={(e) => setReportEndDate(e.target.value)}
                />
              </div>
            </div>

            <div className="reports-action-buttons">
              <button
                type="button"
                className="btn-generate-report"
                onClick={handleGenerateReport}
                disabled={loadingReport}
              >
                <FileSpreadsheet size={16} />
                <span>Generate Report</span>
              </button>

              <button
                type="button"
                className="btn-export-csv"
                onClick={handleExportReportCsv}
              >
                <Download size={16} />
                <span>Export as CSV</span>
              </button>
            </div>
          </div>

          {/* Report Display */}
          {reportData && (
            <div className="invoices-table-card" style={{ marginTop: "20px" }}>
              {reportType === "gstr1" ? (
                <div className="gstr1-view-wrap">
                  <div className="report-table-section">
                    <h4>B2B Invoices (Registered Dealers with GSTIN)</h4>
                    <div className="table-responsive">
                      <table className="admin-invoices-table">
                        <thead>
                          <tr>
                            <th>Invoice No</th>
                            <th>Date</th>
                            <th>Customer</th>
                            <th>GSTIN</th>
                            <th>Place of Supply</th>
                            <th>Taxable</th>
                            <th>CGST</th>
                            <th>SGST</th>
                            <th>IGST</th>
                            <th>Total</th>
                          </tr>
                        </thead>
                        <tbody>
                          {reportData.b2b?.length === 0 ? (
                            <tr>
                              <td colSpan="10" className="table-empty-state">
                                No B2B invoices in selected range.
                              </td>
                            </tr>
                          ) : (
                            reportData.b2b?.map((r, i) => (
                              <tr key={i}>
                                <td>{r.invoiceNumber}</td>
                                <td>{r.invoiceDate}</td>
                                <td>{r.customerName}</td>
                                <td>{r.customerGstin}</td>
                                <td>{r.placeOfSupply}</td>
                                <td>₹{money(r.taxableValue)}</td>
                                <td>₹{money(r.cgst)}</td>
                                <td>₹{money(r.sgst)}</td>
                                <td>₹{money(r.igst)}</td>
                                <td>₹{money(r.invoiceValue)}</td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="report-table-section" style={{ marginTop: "24px" }}>
                    <h4>HSN Summary of Goods & Services</h4>
                    <div className="table-responsive">
                      <table className="admin-invoices-table">
                        <thead>
                          <tr>
                            <th>HSN/SAC</th>
                            <th>Description</th>
                            <th>UQC</th>
                            <th>Total Qty</th>
                            <th>Total Taxable</th>
                            <th>Total Tax</th>
                          </tr>
                        </thead>
                        <tbody>
                          {reportData.hsnSummary?.map((h, i) => (
                            <tr key={i}>
                              <td>{h.hsnCode}</td>
                              <td>{h.description}</td>
                              <td>{h.uqc}</td>
                              <td>{h.totalQty}</td>
                              <td>₹{money(h.totalTaxable)}</td>
                              <td>₹{money(h.totalTax)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="admin-invoices-table">
                    <thead>
                      <tr>
                        <th>Invoice No</th>
                        <th>Date</th>
                        <th>Customer</th>
                        <th>Method</th>
                        <th>Taxable</th>
                        <th>GST</th>
                        <th>Grand Total</th>
                        <th>Paid</th>
                        <th>Balance</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reportData.report?.map((r, i) => (
                        <tr key={i}>
                          <td>{r.invoiceNumber}</td>
                          <td>{r.invoiceDate}</td>
                          <td>{r.customerName}</td>
                          <td>{r.paymentMethod.toUpperCase()}</td>
                          <td>₹{money(r.taxableAmount)}</td>
                          <td>₹{money(r.gstTotal)}</td>
                          <td>₹{money(r.grandTotal)}</td>
                          <td className="text-green">₹{money(r.amountPaid)}</td>
                          <td className={r.balanceDue > 0 ? "text-red" : "text-green"}>
                            ₹{money(r.balanceDue)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* =========================================================================
          TAB 7: WORKSHOP GST & BUSINESS SETTINGS
      ========================================================================== */}
      {activeTab === "settings" && settings && (
        <section className="billing-tab-content">
          <form className="settings-form-card" onSubmit={handleSaveSettings}>
            <div className="card-title-row">
              <h3>Workshop Legal Identity & GST Settings</h3>
              <p>Configure legal name, GSTIN, PAN, bank details, and invoice terms.</p>
            </div>

            <div className="form-fields-grid-3">
              <div className="form-group">
                <label>Business Legal Name</label>
                <input
                  type="text"
                  value={settings.legalName || ""}
                  onChange={(e) =>
                    setSettings({ ...settings, legalName: e.target.value })
                  }
                  required
                />
              </div>

              <div className="form-group">
                <label>Trade Name / Display</label>
                <input
                  type="text"
                  value={settings.tradeName || ""}
                  onChange={(e) =>
                    setSettings({ ...settings, tradeName: e.target.value })
                  }
                />
              </div>

              <div className="form-group">
                <label>Tagline</label>
                <input
                  type="text"
                  value={settings.tagline || ""}
                  onChange={(e) =>
                    setSettings({ ...settings, tagline: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="form-fields-grid-3">
              <div className="form-group">
                <label>Workshop Address</label>
                <input
                  type="text"
                  value={settings.address || ""}
                  onChange={(e) =>
                    setSettings({ ...settings, address: e.target.value })
                  }
                  required
                />
              </div>

              <div className="form-group">
                <label>State</label>
                <input
                  type="text"
                  value={settings.state || "Madhya Pradesh"}
                  onChange={(e) =>
                    setSettings({ ...settings, state: e.target.value })
                  }
                />
              </div>

              <div className="form-group">
                <label>State Code</label>
                <input
                  type="text"
                  value={settings.stateCode || "23"}
                  onChange={(e) =>
                    setSettings({ ...settings, stateCode: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="form-fields-grid-3">
              <div className="form-group">
                <label>Workshop Contact Phone</label>
                <input
                  type="text"
                  value={settings.phone || ""}
                  onChange={(e) =>
                    setSettings({ ...settings, phone: e.target.value })
                  }
                />
              </div>

              <div className="form-group">
                <label>Workshop Email</label>
                <input
                  type="email"
                  value={settings.email || ""}
                  onChange={(e) =>
                    setSettings({ ...settings, email: e.target.value })
                  }
                />
              </div>

              <div className="form-group">
                <label>GST Registered Business?</label>
                <select
                  value={settings.gstRegistered ? "true" : "false"}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      gstRegistered: e.target.value === "true",
                    })
                  }
                >
                  <option value="true">Yes (GST Registered Dealer)</option>
                  <option value="false">No (Non-GST / Composition Scheme)</option>
                </select>
              </div>
            </div>

            <div className="form-fields-grid-3">
              <div className="form-group">
                <label>Business GSTIN</label>
                <input
                  type="text"
                  value={settings.gstin || ""}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      gstin: e.target.value.toUpperCase(),
                    })
                  }
                />
              </div>

              <div className="form-group">
                <label>PAN Number</label>
                <input
                  type="text"
                  value={settings.pan || ""}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      pan: e.target.value.toUpperCase(),
                    })
                  }
                />
              </div>

              <div className="form-group">
                <label>Default GST Rate (%)</label>
                <input
                  type="number"
                  value={settings.defaultGstRate || 18}
                  onChange={(e) =>
                    setSettings({ ...settings, defaultGstRate: e.target.value })
                  }
                />
              </div>
            </div>

            <hr className="form-divider" />
            <h4>Workshop Bank & UPI Settlement Details</h4>

            <div className="form-fields-grid-3">
              <div className="form-group">
                <label>Bank Name</label>
                <input
                  type="text"
                  value={settings.bankDetails?.bankName || ""}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      bankDetails: {
                        ...settings.bankDetails,
                        bankName: e.target.value,
                      },
                    })
                  }
                />
              </div>

              <div className="form-group">
                <label>Account Number</label>
                <input
                  type="text"
                  value={settings.bankDetails?.accountNumber || ""}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      bankDetails: {
                        ...settings.bankDetails,
                        accountNumber: e.target.value,
                      },
                    })
                  }
                />
              </div>

              <div className="form-group">
                <label>Account Holder Name</label>
                <input
                  type="text"
                  value={settings.bankDetails?.accountHolderName || ""}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      bankDetails: {
                        ...settings.bankDetails,
                        accountHolderName: e.target.value,
                      },
                    })
                  }
                />
              </div>
            </div>

            <div className="form-fields-grid-3">
              <div className="form-group">
                <label>IFSC Code</label>
                <input
                  type="text"
                  value={settings.bankDetails?.ifscCode || ""}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      bankDetails: {
                        ...settings.bankDetails,
                        ifscCode: e.target.value.toUpperCase(),
                      },
                    })
                  }
                />
              </div>

              <div className="form-group">
                <label>Branch</label>
                <input
                  type="text"
                  value={settings.bankDetails?.branch || ""}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      bankDetails: {
                        ...settings.bankDetails,
                        branch: e.target.value,
                      },
                    })
                  }
                />
              </div>

              <div className="form-group">
                <label>Workshop UPI ID</label>
                <input
                  type="text"
                  value={settings.bankDetails?.upiId || ""}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      bankDetails: {
                        ...settings.bankDetails,
                        upiId: e.target.value,
                      },
                    })
                  }
                />
              </div>
            </div>

            <div className="settings-submit-row">
              <button
                type="submit"
                className="btn-save-settings"
                disabled={savingSettings}
              >
                <Save size={16} />
                <span>
                  {savingSettings ? "Saving Settings..." : "Save Workshop Settings"}
                </span>
              </button>
            </div>
          </form>
        </section>
      )}

      {/* =========================================================================
          MODAL 1: A4 INVOICE PREVIEW MODAL
      ========================================================================== */}
      {previewInvoice && (
        <div
          className="admin-invoice-modal-backdrop"
          onClick={() => setPreviewInvoice(null)}
        >
          <div
            className="admin-invoice-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-top-action-bar">
              <div className="modal-heading">
                <h2>{previewInvoice.invoiceNumber}</h2>
                <span className="inv-badge-live">
                  {previewInvoice.isGstApplicable !== false &&
                  previewInvoice.invoiceType !== "bill_of_supply"
                    ? "TAX INVOICE"
                    : "BILL OF SUPPLY"}
                </span>
              </div>

              <div className="modal-actions-right">
                <button
                  type="button"
                  className="modal-act-btn print"
                  onClick={() => window.print()}
                >
                  <Printer size={15} />
                  <span>Print</span>
                </button>

                <button
                  type="button"
                  className="modal-act-btn download"
                  onClick={() => handleDownloadPdf(previewInvoice)}
                >
                  <Download size={15} />
                  <span>Download PDF</span>
                </button>

                <button
                  type="button"
                  className="modal-act-btn whatsapp"
                  onClick={() => handleShareWhatsApp(previewInvoice)}
                >
                  <Share2 size={15} />
                  <span>WhatsApp</span>
                </button>

                <button
                  type="button"
                  className="modal-close-icon"
                  onClick={() => setPreviewInvoice(null)}
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* A4 Sheet Presentation */}
            <div className="a4-printable-sheet">
              {/* Header */}
              <div className="sheet-header">
                <div>
                  <h1 className="sheet-brand-name">
                    {previewInvoice.companyDetails?.name ||
                      "VISHWAKARMA ENGINEER WORKSHOP"}
                  </h1>
                  <p className="sheet-brand-tagline">
                    {previewInvoice.companyDetails?.tagline ||
                      "Master Craftsmen in Metal Fabrication & Heavy Engineering"}
                  </p>
                  <p className="sheet-brand-address">
                    {previewInvoice.companyDetails?.address ||
                      "Industrial Area, Bypass Road, Ganj Basoda, MP - 464221"}
                  </p>
                  <p className="sheet-brand-gst">
                    GSTIN: {previewInvoice.companyDetails?.gstin || "23AAAFV1234M1Z8"} |
                    State: {previewInvoice.companyDetails?.state || "Madhya Pradesh"}{" "}
                    (Code: {previewInvoice.companyDetails?.stateCode || "23"})
                  </p>
                </div>

                <div className="sheet-invoice-box">
                  <span className="box-title">
                    {previewInvoice.isGstApplicable !== false &&
                    previewInvoice.invoiceType !== "bill_of_supply"
                      ? "TAX INVOICE"
                      : "BILL OF SUPPLY"}
                  </span>
                  <strong>{previewInvoice.invoiceNumber}</strong>
                  <span>Date: {formatDate(previewInvoice.invoiceDate)}</span>
                </div>
              </div>

              {/* Customer & Place of Supply */}
              <div className="sheet-customer-grid">
                <div className="sheet-customer-col">
                  <span className="col-heading">BILLED TO (CUSTOMER):</span>
                  <strong>
                    {previewInvoice.customerDetails?.name || "Customer"}
                  </strong>
                  <span>Phone: {previewInvoice.customerDetails?.phone || "—"}</span>
                  <span>Email: {previewInvoice.customerDetails?.email || "—"}</span>
                  <span>
                    Address:{" "}
                    {previewInvoice.customerDetails?.billingAddress ||
                      "Workshop Counter"}
                  </span>
                  {previewInvoice.customerDetails?.gstin && (
                    <strong>
                      Buyer GSTIN: {previewInvoice.customerDetails.gstin}
                    </strong>
                  )}
                </div>

                <div className="sheet-customer-col">
                  <span className="col-heading">SHIPPING / SITE DETAILS:</span>
                  <span>
                    Location:{" "}
                    {previewInvoice.customerDetails?.shippingAddress ||
                      "Workshop Counter / Delivery"}
                  </span>
                  <span>
                    Place of Supply:{" "}
                    {previewInvoice.placeOfSupply || "Madhya Pradesh"} (
                    {previewInvoice.placeOfSupplyStateCode || "23"})
                  </span>
                  <span>
                    Channel:{" "}
                    {previewInvoice.source === "counter_pos"
                      ? "Offline Counter POS"
                      : "Online Order"}
                  </span>
                </div>
              </div>

              {/* Items Table */}
              <table className="sheet-items-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Item Description & Specs</th>
                    <th>HSN/SAC</th>
                    <th>Qty</th>
                    <th>Rate</th>
                    <th>Disc</th>
                    <th>Taxable</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {(previewInvoice.items || []).map((it, idx) => (
                    <tr key={idx}>
                      <td>{idx + 1}</td>
                      <td>
                        <strong>{it.name}</strong>
                      </td>
                      <td>{it.hsnCode || "7308"}</td>
                      <td>
                        {it.quantity} {it.unit || "Nos"}
                      </td>
                      <td>₹{money(it.unitPrice)}</td>
                      <td>{it.discountAmount > 0 ? `-₹${money(it.discountAmount)}` : "0.00"}</td>
                      <td>₹{money(it.taxableAmount)}</td>
                      <td>
                        <strong>₹{money(it.totalAmount)}</strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Totals & Bank Details */}
              <div className="sheet-summary-grid">
                <div className="sheet-bank-box">
                  <span className="bank-title">WORKSHOP BANK & UPI PAYMENT:</span>
                  <span>
                    Bank:{" "}
                    {previewInvoice.companyDetails?.bankDetails?.bankName ||
                      "State Bank of India"}
                  </span>
                  <span>
                    A/C No:{" "}
                    {previewInvoice.companyDetails?.bankDetails?.accountNumber ||
                      "389012345678"}
                  </span>
                  <span>
                    IFSC:{" "}
                    {previewInvoice.companyDetails?.bankDetails?.ifscCode ||
                      "SBIN0001234"}
                  </span>
                  <span>
                    UPI VPA:{" "}
                    {previewInvoice.companyDetails?.bankDetails?.upiId ||
                      "vishwakarmaworkshop@sbi"}
                  </span>
                  <div className="payment-receipt-summary">
                    <span className="text-green">
                      Paid: ₹
                      {money(
                        previewInvoice.amountPaid ||
                          (previewInvoice.paymentDetails?.paymentStatus === "paid"
                            ? previewInvoice.priceSummary?.grandTotal
                            : 0)
                      )}
                    </span>
                    <span
                      className={
                        previewInvoice.balanceDue > 0 ? "text-red" : "text-green"
                      }
                    >
                      Balance: ₹{money(previewInvoice.balanceDue || 0)}
                    </span>
                  </div>
                </div>

                <div className="sheet-totals-box">
                  <div className="totals-row">
                    <span>Subtotal:</span>
                    <span>₹{money(previewInvoice.priceSummary?.subtotal)}</span>
                  </div>

                  {previewInvoice.priceSummary?.discountTotal > 0 && (
                    <div className="totals-row text-green">
                      <span>Discount:</span>
                      <span>-₹{money(previewInvoice.priceSummary?.discountTotal)}</span>
                    </div>
                  )}

                  {previewInvoice.additionalCharges?.labourCharges > 0 && (
                    <div className="totals-row">
                      <span>Labour Charges:</span>
                      <span>
                        ₹{money(previewInvoice.additionalCharges.labourCharges)}
                      </span>
                    </div>
                  )}

                  {previewInvoice.additionalCharges?.transportationCharges > 0 && (
                    <div className="totals-row">
                      <span>Transport Charges:</span>
                      <span>
                        ₹{money(previewInvoice.additionalCharges.transportationCharges)}
                      </span>
                    </div>
                  )}

                  <div className="totals-row">
                    <span>Taxable Base:</span>
                    <span>₹{money(previewInvoice.priceSummary?.taxableAmount)}</span>
                  </div>

                  {previewInvoice.isGstApplicable !== false && (
                    <>
                      {previewInvoice.priceSummary?.cgstTotal > 0 && (
                        <div className="totals-row">
                          <span>CGST (Central Tax):</span>
                          <span>₹{money(previewInvoice.priceSummary?.cgstTotal)}</span>
                        </div>
                      )}
                      {previewInvoice.priceSummary?.sgstTotal > 0 && (
                        <div className="totals-row">
                          <span>SGST (State Tax):</span>
                          <span>₹{money(previewInvoice.priceSummary?.sgstTotal)}</span>
                        </div>
                      )}
                      {previewInvoice.priceSummary?.igstTotal > 0 && (
                        <div className="totals-row">
                          <span>IGST (Integrated Tax):</span>
                          <span>₹{money(previewInvoice.priceSummary?.igstTotal)}</span>
                        </div>
                      )}
                    </>
                  )}

                  <div className="totals-row sheet-grand-total">
                    <strong>GRAND TOTAL:</strong>
                    <strong>₹{money(previewInvoice.priceSummary?.grandTotal)}</strong>
                  </div>
                </div>
              </div>

              {/* Amount in words */}
              <div className="sheet-words-box">
                <strong>Amount in Words: </strong>
                <span>
                  {previewInvoice.priceSummary?.amountInWords || "Rupees Only"}
                </span>
              </div>

              {/* Signature */}
              <div className="sheet-signature-row">
                <div className="sheet-terms-box">
                  <span>• Standard 1-year structural fabrication warranty.</span>
                  <span>• Subject to Ganj Basoda, MP jurisdiction only.</span>
                </div>

                <div className="sheet-sig-block">
                  <strong>For VISHWAKARMA ENGINEER WORKSHOP</strong>
                  <div className="sig-line"></div>
                  <span>Authorized Signatory / Accounting</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 2: RECORD PAYMENT MODAL
      ========================================================================== */}
      {paymentModalInvoice && (
        <div
          className="admin-invoice-modal-backdrop"
          onClick={() => setPaymentModalInvoice(null)}
        >
          <div
            className="payment-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3>Record Payment against Invoice</h3>
              <button
                type="button"
                className="modal-close-icon"
                onClick={() => setPaymentModalInvoice(null)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleRecordPaymentSubmit}>
              <div className="payment-invoice-info">
                <span>Invoice: {paymentModalInvoice.invoiceNumber}</span>
                <span>Customer: {paymentModalInvoice.customerDetails?.name}</span>
                <span>
                  Grand Total: ₹{money(paymentModalInvoice.priceSummary?.grandTotal)}
                </span>
                <span className="text-red">
                  Balance Due: ₹
                  {money(
                    paymentModalInvoice.balanceDue !== undefined
                      ? paymentModalInvoice.balanceDue
                      : paymentModalInvoice.priceSummary?.grandTotal
                  )}
                </span>
              </div>

              <div className="form-group">
                <label>
                  Payment Amount (₹) <span className="req">*</span>
                </label>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  required
                  value={paymentInput.amount}
                  onChange={(e) =>
                    setPaymentInput({ ...paymentInput, amount: e.target.value })
                  }
                />
              </div>

              <div className="form-group">
                <label>Payment Method</label>
                <select
                  value={paymentInput.method}
                  onChange={(e) =>
                    setPaymentInput({ ...paymentInput, method: e.target.value })
                  }
                >
                  <option value="cash">Cash</option>
                  <option value="upi">UPI / QR Code</option>
                  <option value="card">Card (POS Swiped)</option>
                  <option value="bank-transfer">Direct Bank Transfer</option>
                  <option value="cheque">Cheque</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div className="form-group">
                <label>Transaction ID / Reference</label>
                <input
                  type="text"
                  placeholder="e.g. UTR / Receipt Ref"
                  value={paymentInput.transactionId}
                  onChange={(e) =>
                    setPaymentInput({
                      ...paymentInput,
                      transactionId: e.target.value,
                    })
                  }
                />
              </div>

              <div className="form-group">
                <label>Audit Note</label>
                <input
                  type="text"
                  placeholder="e.g. Received partial advance at workshop"
                  value={paymentInput.note}
                  onChange={(e) =>
                    setPaymentInput({ ...paymentInput, note: e.target.value })
                  }
                />
              </div>

              <div className="modal-footer-btns">
                <button
                  type="button"
                  className="btn-cancel"
                  onClick={() => setPaymentModalInvoice(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-confirm-payment"
                  disabled={busy === "record-payment"}
                >
                  Confirm & Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 3: ISSUE CREDIT NOTE MODAL
      ========================================================================== */}
      {creditNoteModalInvoice && (
        <div
          className="admin-invoice-modal-backdrop"
          onClick={() => setCreditNoteModalInvoice(null)}
        >
          <div
            className="payment-modal-card credit-note-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3>Issue Official GST Credit Note</h3>
              <button
                type="button"
                className="modal-close-icon"
                onClick={() => setCreditNoteModalInvoice(null)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleIssueCreditNoteSubmit}>
              <div className="payment-invoice-info">
                <span>Invoice: {creditNoteModalInvoice.invoiceNumber}</span>
                <span>Customer: {creditNoteModalInvoice.customerDetails?.name}</span>
                <span>
                  Invoice Total: ₹
                  {money(creditNoteModalInvoice.priceSummary?.grandTotal)}
                </span>
              </div>

              <div className="form-group">
                <label>Reason for Credit Note</label>
                <select
                  value={creditNoteInput.reason}
                  onChange={(e) =>
                    setCreditNoteInput({
                      ...creditNoteInput,
                      reason: e.target.value,
                    })
                  }
                >
                  <option value="sales_return">Sales Return (Item Returned)</option>
                  <option value="post_sale_discount">Post-Sale Discount / Rebate</option>
                  <option value="deficiency_in_service">
                    Deficiency in Workshop Service
                  </option>
                  <option value="cancellation">Order Cancellation</option>
                  <option value="correction_in_invoice">
                    Correction in Invoice
                  </option>
                  <option value="other">Other Reason</option>
                </select>
              </div>

              <div className="form-group">
                <label>Select Items to Return / Credit:</label>
                <div className="credit-items-selector">
                  {(creditNoteModalInvoice.items || []).map((it, idx) => (
                    <label key={idx} className="credit-item-checkbox-row">
                      <input
                        type="checkbox"
                        checked={Boolean(creditNoteInput.selectedItems[idx])}
                        onChange={(e) =>
                          setCreditNoteInput({
                            ...creditNoteInput,
                            selectedItems: {
                              ...creditNoteInput.selectedItems,
                              [idx]: e.target.checked,
                            },
                          })
                        }
                      />
                      <span>
                        {it.name} ({it.quantity} {it.unit || "Nos"}) — ₹
                        {money(it.totalAmount)}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label>Refund Settlement Method</label>
                <select
                  value={creditNoteInput.refundStatus}
                  onChange={(e) =>
                    setCreditNoteInput({
                      ...creditNoteInput,
                      refundStatus: e.target.value,
                    })
                  }
                >
                  <option value="refunded_cash">Cash Refunded at Workshop</option>
                  <option value="refunded_upi">UPI Refunded</option>
                  <option value="refunded_bank">Direct Bank Refund</option>
                  <option value="adjusted_in_invoice">
                    Adjusted in Customer Account / Credit
                  </option>
                </select>
              </div>

              <div className="form-group">
                <label>Refund Transaction / Audit Note</label>
                <input
                  type="text"
                  placeholder="e.g. Returned damaged gate weld; refunded via cash"
                  value={creditNoteInput.reasonDescription}
                  onChange={(e) =>
                    setCreditNoteInput({
                      ...creditNoteInput,
                      reasonDescription: e.target.value,
                    })
                  }
                />
              </div>

              <div className="modal-footer-btns">
                <button
                  type="button"
                  className="btn-cancel"
                  onClick={() => setCreditNoteModalInvoice(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-confirm-credit-note"
                  disabled={busy === "issue-credit-note"}
                >
                  Issue Credit Note
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 4: CUSTOMER BILLING HISTORY DRAWER
      ========================================================================== */}
      {selectedCustomerHistory && (
        <div
          className="admin-invoice-modal-backdrop"
          onClick={() => setSelectedCustomerHistory(null)}
        >
          <div
            className="payment-modal-card customer-history-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3>
                Billing History: {selectedCustomerHistory.customer?.name} (
                {selectedCustomerHistory.customer?.phone})
              </h3>
              <button
                type="button"
                className="modal-close-icon"
                onClick={() => setSelectedCustomerHistory(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="customer-stats-summary-bar">
              <div>
                <span>Total Purchases:</span>
                <strong>
                  ₹{money(selectedCustomerHistory.customer?.totalPurchases)}
                </strong>
              </div>
              <div>
                <span>Total Paid:</span>
                <strong className="text-green">
                  ₹{money(selectedCustomerHistory.customer?.totalPaid)}
                </strong>
              </div>
              <div>
                <span>Outstanding Due:</span>
                <strong className="text-red">
                  ₹{money(selectedCustomerHistory.customer?.totalOutstanding)}
                </strong>
              </div>
            </div>

            <div className="table-responsive" style={{ maxHeight: "350px" }}>
              <table className="admin-invoices-table">
                <thead>
                  <tr>
                    <th>Invoice No</th>
                    <th>Date</th>
                    <th>Grand Total</th>
                    <th>Paid</th>
                    <th>Balance</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedCustomerHistory.invoices?.map((inv) => (
                    <tr key={inv._id}>
                      <td>
                        <strong>{inv.invoiceNumber}</strong>
                      </td>
                      <td>{formatDate(inv.invoiceDate)}</td>
                      <td>₹{money(inv.priceSummary?.grandTotal)}</td>
                      <td className="text-green">
                        ₹
                        {money(
                          inv.amountPaid ||
                            (inv.paymentDetails?.paymentStatus === "paid"
                              ? inv.priceSummary?.grandTotal
                              : 0)
                        )}
                      </td>
                      <td className={inv.balanceDue > 0 ? "text-red" : "text-green"}>
                        ₹{money(inv.balanceDue || 0)}
                      </td>
                      <td>
                        <span className="chip-paid">
                          {(inv.paymentDetails?.paymentStatus || "pending")
                            .replace("_", " ")
                            .toUpperCase()}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="action-btn-icon download"
                          title="Download PDF"
                          onClick={() => handleDownloadPdf(inv)}
                        >
                          <Download size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
