import ExcelJS from "exceljs";

// Strip newlines/extra spaces so EVERY customer record strictly occupies ONE single line
function oneLine(value) {
  if (value === null || value === undefined) return "";
  return String(value).replace(/\s*[\r\n]+\s*/g, ", ").replace(/\s{2,}/g, " ").trim();
}

function formatDateOnly(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

function formatTimeOnly(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function formatDateTime(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return `${formatDateOnly(d)} ${formatTimeOnly(d)}`;
}

function formatIsoDate(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

function toNum(value) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.round((n + Number.EPSILON) * 100) / 100 : 0;
}

function titleCaseStatus(val) {
  if (!val) return "";
  return String(val)
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function makeOrderNumber(order) {
  if (!order) return "";
  const datePart = order.createdAt
    ? new Date(order.createdAt).toISOString().slice(0, 10).replace(/-/g, "")
    : "00000000";
  const idPart = String(order._id || "").slice(-6).toUpperCase();
  return `ONL-${datePart}-${idPart}`;
}

function makeOfflineBillNumber(record) {
  if (!record) return "";
  const datePart = record.saleDate
    ? new Date(record.saleDate).toISOString().slice(0, 10).replace(/-/g, "")
    : record.createdAt
    ? new Date(record.createdAt).toISOString().slice(0, 10).replace(/-/g, "")
    : "00000000";
  const idPart = String(record._id || "").slice(-6).toUpperCase();
  return `OFF-${datePart}-${idPart}`;
}

function getFileDateStamp() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const hh = String(now.getHours()).padStart(2, "0");
  const min = String(now.getMinutes()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}_${hh}${min}`;
}

function getColLetter(colIndex1Based) {
  let letter = "";
  let num = colIndex1Based;
  while (num > 0) {
    const rem = (num - 1) % 26;
    letter = String.fromCharCode(65 + rem) + letter;
    num = Math.floor((num - 1) / 26);
  }
  return letter;
}

const CURRENCY_FMT = '"₹"#,##0.00';
const INT_FMT = "#,##0";

const COLORS = {
  navy: "FF0F172A",
  blueHeader: "FF1E3A8A",
  greenHeader: "FF14532D",
  tealHeader: "FF134E4A",
  purpleHeader: "FF4C1D95",
  gold: "FFD97706",
  goldLight: "FFFEF3C7",
  goldSubBg: "FFFFFBEB",
  goldSubText: "FF92400E",
  white: "FFFFFFFF",
  zebra: "FFF8FAFC",
  border: "FFCBD5E1",
  borderDark: "FF334155",
  textDark: "FF0F172A",
  textMuted: "FF475569",
  greenBg: "FFDCFCE7",
  greenText: "FF166534",
  amberBg: "FFFEF3C7",
  amberText: "FFB45309",
  redBg: "FFFEE2E2",
  redText: "FFB91C1C",
  blueBg: "FFDBEAFE",
  blueText: "FF1E40AF",
  purpleBg: "FFEDE9FE",
  purpleText: "FF6D28D9",
  slateBg: "FFE2E8F0",
  slateText: "FF334155",
};

const THIN_BORDER = {
  top: { style: "thin", color: { argb: COLORS.border } },
  left: { style: "thin", color: { argb: COLORS.border } },
  bottom: { style: "thin", color: { argb: COLORS.border } },
  right: { style: "thin", color: { argb: COLORS.border } },
};

function getBadgeStyle(rawValue) {
  const val = String(rawValue || "").toLowerCase().trim();
  if (["paid", "settled", "delivered", "completed", "offline"].includes(val)) {
    return { bg: COLORS.greenBg, fg: COLORS.greenText };
  }
  if (["online"].includes(val)) {
    return { bg: COLORS.blueBg, fg: COLORS.blueText };
  }
  if (["partial", "pending", "in progress", "in-progress", "confirmed", "processing", "manual required"].includes(val)) {
    return { bg: COLORS.amberBg, fg: COLORS.amberText };
  }
  if (["ready", "shipped", "out for delivery", "out-for-delivery", "initiated", "processed"].includes(val)) {
    return { bg: COLORS.purpleBg, fg: COLORS.purpleText };
  }
  if (["cancelled", "failed", "yes"].includes(val)) {
    return { bg: COLORS.redBg, fg: COLORS.redText };
  }
  if (["untracked", "not required", "not-required", "no"].includes(val)) {
    return { bg: COLORS.slateBg, fg: COLORS.slateText };
  }
  return null;
}

function getDateRangeText(fromDate, toDate) {
  if (fromDate && toDate) return `${formatDateOnly(fromDate)} to ${formatDateOnly(toDate)}`;
  if (fromDate) return `From ${formatDateOnly(fromDate)}`;
  if (toDate) return `Up to ${formatDateOnly(toDate)}`;
  return "All Dates (Complete Data)";
}

/**
 * Core styled table builder:
 * - Row 1: Merged Dark Navy/Gold Title Banner
 * - Row 2: Merged Subtitle (Date Range, Record Count, Generated Time)
 * - Row 3: Thin spacer row
 * - Row 4: Bold Column Titles (Frozen header + AutoFilter)
 * - Row 5..N: 1 single clean line per customer/record (alternating zebra colors)
 * - Last Row: Styled Total Row with real Excel SUM() formulas
 */
function createStyledSheet(workbook, {
  sheetName,
  title,
  subtitle,
  tabColor = "0F172A",
  headerColor = COLORS.navy,
  columns,
  rows,
  showTotals = true,
  totalLabel = "TOTAL",
}) {
  const ws = workbook.addWorksheet(sheetName, {
    properties: { tabColor: { argb: tabColor }, defaultRowHeight: 23 },
    views: [{ state: "frozen", ySplit: 4, showGridLines: true }],
    pageSetup: {
      orientation: "landscape",
      paperSize: 9, // A4
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      margins: { left: 0.3, right: 0.3, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 },
    },
  });

  const colCount = columns.length;
  const lastColLetter = getColLetter(colCount);

  // Set worksheet column keys & baseline widths
  ws.columns = columns.map((col) => ({
    key: col.key,
    width: col.minWidth || 14,
  }));

  // Row 1: Title Banner
  ws.mergeCells(`A1:${lastColLetter}1`);
  const titleCell = ws.getCell("A1");
  titleCell.value = title;
  titleCell.font = { name: "Calibri", size: 15, bold: true, color: { argb: COLORS.white } };
  titleCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: headerColor } };
  titleCell.alignment = { vertical: "middle", horizontal: "center", wrapText: false };
  titleCell.border = { bottom: { style: "medium", color: { argb: COLORS.gold } } };
  ws.getRow(1).height = 34;

  // Row 2: Subtitle Info Strip
  ws.mergeCells(`A2:${lastColLetter}2`);
  const subCell = ws.getCell("A2");
  subCell.value = subtitle;
  subCell.font = { name: "Calibri", size: 10, italic: true, bold: true, color: { argb: COLORS.goldSubText } };
  subCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.goldSubBg } };
  subCell.alignment = { vertical: "middle", horizontal: "center", wrapText: false };
  subCell.border = { bottom: { style: "thin", color: { argb: COLORS.gold } } };
  ws.getRow(2).height = 22;

  // Row 3: Thin spacer
  ws.getRow(3).height = 8;

  // Row 4: Column Headers (single clear title per column)
  const headerRow = ws.getRow(4);
  headerRow.height = 30;
  columns.forEach((col, i) => {
    const cell = headerRow.getCell(i + 1);
    cell.value = col.header;
    cell.font = { name: "Calibri", size: 10.5, bold: true, color: { argb: COLORS.white } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: headerColor } };
    cell.alignment = { vertical: "middle", horizontal: col.headerAlign || "center", wrapText: false };
    cell.border = {
      top: { style: "thin", color: { argb: COLORS.borderDark } },
      left: { style: "thin", color: { argb: "FF475569" } },
      right: { style: "thin", color: { argb: "FF475569" } },
      bottom: { style: "medium", color: { argb: COLORS.gold } },
    };
  });

  // Data Rows (Row 5 onwards — strictly 1 row per customer/record!)
  const firstDataRow = 5;
  if (rows.length === 0) {
    ws.mergeCells(`A5:${lastColLetter}5`);
    const emptyCell = ws.getCell("A5");
    emptyCell.value = "No records found for the selected filter / date range.";
    emptyCell.font = { name: "Calibri", size: 11, italic: true, color: { argb: COLORS.textMuted } };
    emptyCell.alignment = { vertical: "middle", horizontal: "center" };
    emptyCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.zebra } };
    emptyCell.border = THIN_BORDER;
    ws.getRow(5).height = 28;
  } else {
    rows.forEach((rowObj, idx) => {
      const excelRowNum = firstDataRow + idx;
      const row = ws.getRow(excelRowNum);
      row.height = 23;
      const isEven = idx % 2 === 1;
      const rowBg = isEven ? COLORS.zebra : COLORS.white;

      columns.forEach((col, cIdx) => {
        const cell = row.getCell(cIdx + 1);
        const rawVal = rowObj[col.key];
        const value = col.type === "currency" || col.type === "int" || col.type === "num"
          ? (rawVal === "" || rawVal === null || rawVal === undefined ? 0 : toNum(rawVal))
          : oneLine(rawVal);

        cell.value = value;
        cell.font = {
          name: "Calibri",
          size: 10,
          bold: Boolean(col.bold),
          color: { argb: COLORS.textDark },
        };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: rowBg } };
        cell.alignment = {
          vertical: "middle",
          horizontal: col.align || (col.type === "currency" || col.type === "int" || col.type === "num" ? "right" : "left"),
          wrapText: false,
        };
        cell.border = THIN_BORDER;

        if (col.type === "currency") {
          cell.numFmt = CURRENCY_FMT;
        } else if (col.type === "int") {
          cell.numFmt = INT_FMT;
        }

        // Profit / Loss color highlight
        if (col.highlightProfit && typeof value === "number") {
          if (value < 0) {
            cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: COLORS.redText } };
          } else if (value > 0) {
            cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: COLORS.greenText } };
          }
        }

        // Balance Due color highlight
        if (col.highlightDue && typeof value === "number" && value > 0) {
          cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: COLORS.amberText } };
        }

        // Status / Sale Type colored badge
        if (col.badge) {
          const style = getBadgeStyle(value);
          if (style) {
            cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: style.bg } };
            cell.font = { name: "Calibri", size: 9.5, bold: true, color: { argb: style.fg } };
            cell.alignment = { vertical: "middle", horizontal: "center", wrapText: false };
          }
        }
      });
    });

    // Enable AutoFilter on header + data
    const lastDataRow = firstDataRow + rows.length - 1;
    ws.autoFilter = `A4:${lastColLetter}${lastDataRow}`;

    // Styled TOTAL Row with real Excel SUM() formulas
    if (showTotals) {
      const totalRowNum = lastDataRow + 1;
      const totalRow = ws.getRow(totalRowNum);
      totalRow.height = 28;

      columns.forEach((col, cIdx) => {
        const cell = totalRow.getCell(cIdx + 1);
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.goldLight } };
        cell.font = { name: "Calibri", size: 10.5, bold: true, color: { argb: COLORS.navy } };
        cell.border = {
          top: { style: "medium", color: { argb: COLORS.gold } },
          bottom: { style: "double", color: { argb: COLORS.navy } },
          left: { style: "thin", color: { argb: COLORS.gold } },
          right: { style: "thin", color: { argb: COLORS.gold } },
        };

        if (cIdx === 0) {
          cell.value = totalLabel;
          cell.alignment = { vertical: "middle", horizontal: "center" };
        } else if (cIdx === 1) {
          cell.value = `${rows.length} Records`;
          cell.alignment = { vertical: "middle", horizontal: "center" };
        } else if (col.sum) {
          const letter = getColLetter(cIdx + 1);
          const sumVal = toNum(rows.reduce((s, r) => s + toNum(r[col.key]), 0));
          cell.value = {
            formula: `SUM(${letter}${firstDataRow}:${letter}${lastDataRow})`,
            result: sumVal,
          };
          cell.numFmt = col.type === "int" ? INT_FMT : CURRENCY_FMT;
          cell.alignment = { vertical: "middle", horizontal: "right" };
          if (col.highlightProfit) {
            cell.font = {
              name: "Calibri",
              size: 10.5,
              bold: true,
              color: { argb: sumVal < 0 ? COLORS.redText : COLORS.greenText },
            };
          }
        } else {
          cell.value = "";
        }
      });
    }
  }

  // Auto-calculate generous column widths (so nothing gets truncated or turns into ###)
  columns.forEach((col, cIdx) => {
    let maxLen = String(col.header || "").length;
    rows.forEach((r) => {
      const v = r[col.key];
      if (v === null || v === undefined) return;
      const str = col.type === "currency" ? `₹${toNum(v).toLocaleString("en-IN")}.00` : oneLine(v);
      if (str.length > maxLen) maxLen = str.length;
    });
    const minW = col.minWidth || 12;
    const maxW = col.maxWidth || 46;
    ws.getColumn(cIdx + 1).width = Math.min(maxW, Math.max(minW, maxLen + 4));
  });

  // Repeat title + headers when printing multi-page sheets
  ws.pageSetup.printTitlesRow = "1:4";

  return ws;
}

export function filterRecordsByDateRange(records, dateField, fromDate, toDate) {
  if (!Array.isArray(records)) return [];
  return records.filter((rec) => {
    const raw = rec?.[dateField] || rec?.createdAt;
    if (!raw) return !fromDate && !toDate;
    const iso = formatIsoDate(raw);
    if (!iso) return !fromDate && !toDate;
    if (fromDate && iso < fromDate) return false;
    if (toDate && iso > toDate) return false;
    return true;
  });
}

function buildOnlineData(orders = []) {
  const columns = [
    { key: "sr", header: "Sr. No.", type: "int", align: "center", minWidth: 8, bold: true },
    { key: "orderNo", header: "Order Number", align: "center", minWidth: 19, bold: true },
    { key: "date", header: "Order Date", align: "center", minWidth: 13 },
    { key: "time", header: "Time", align: "center", minWidth: 11 },
    { key: "customerName", header: "Customer Name", minWidth: 20, bold: true },
    { key: "phone", header: "Phone Number", align: "center", minWidth: 15 },
    { key: "email", header: "Email", minWidth: 22 },
    { key: "address", header: "Address", minWidth: 28, maxWidth: 48 },
    { key: "pinCode", header: "PIN Code", align: "center", minWidth: 11 },
    { key: "colony", header: "Colony", minWidth: 14 },
    { key: "village", header: "Village", minWidth: 14 },
    { key: "products", header: "Ordered Products", minWidth: 28, maxWidth: 48 },
    { key: "categories", header: "Category", minWidth: 16 },
    { key: "dimensions", header: "Size (H x W cm)", align: "center", minWidth: 16 },
    { key: "materials", header: "Materials", minWidth: 20, maxWidth: 38 },
    { key: "totalQty", header: "Qty", type: "int", align: "center", sum: true, minWidth: 8 },
    { key: "subtotal", header: "Subtotal (₹)", type: "currency", sum: true, minWidth: 15 },
    { key: "discount", header: "Discount (₹)", type: "currency", sum: true, minWidth: 14 },
    { key: "gst", header: "GST (₹)", type: "currency", sum: true, minWidth: 13 },
    { key: "delivery", header: "Delivery (₹)", type: "currency", sum: true, minWidth: 14 },
    { key: "totalAmount", header: "Total Amount (₹)", type: "currency", sum: true, minWidth: 17, bold: true },
    { key: "costPrice", header: "Cost Price (₹)", type: "currency", sum: true, minWidth: 15 },
    { key: "profit", header: "Profit / Loss (₹)", type: "currency", sum: true, highlightProfit: true, minWidth: 16 },
    { key: "paymentMethod", header: "Payment Mode", align: "center", minWidth: 15 },
    { key: "paymentStatus", header: "Payment Status", badge: true, align: "center", minWidth: 15 },
    { key: "orderStatus", header: "Order Status", badge: true, align: "center", minWidth: 16 },
    { key: "razorpayOrderId", header: "Razorpay Order ID", minWidth: 22 },
    { key: "razorpayPaymentId", header: "Razorpay Payment ID", minWidth: 22 },
    { key: "trackingNumber", header: "Tracking No.", align: "center", minWidth: 16 },
    { key: "expectedDelivery", header: "Expected Delivery", align: "center", minWidth: 16 },
    { key: "refundStatus", header: "Refund Status", badge: true, align: "center", minWidth: 15 },
    { key: "refundAmount", header: "Refund Amt (₹)", type: "currency", sum: true, minWidth: 15 },
    { key: "archived", header: "Archived", badge: true, align: "center", minWidth: 10 },
    { key: "remarks", header: "Cancellation / Tracking Note", minWidth: 24, maxWidth: 44 },
  ];

  const itemColumns = [
    { key: "sr", header: "Sr. No.", type: "int", align: "center", minWidth: 8, bold: true },
    { key: "orderNo", header: "Order Number", align: "center", minWidth: 19, bold: true },
    { key: "date", header: "Order Date", align: "center", minWidth: 13 },
    { key: "customerName", header: "Customer Name", minWidth: 20, bold: true },
    { key: "phone", header: "Phone Number", align: "center", minWidth: 15 },
    { key: "productName", header: "Product Name", minWidth: 24, maxWidth: 42 },
    { key: "category", header: "Category", minWidth: 16 },
    { key: "dimensions", header: "Size (H x W cm)", align: "center", minWidth: 15 },
    { key: "materials", header: "Used Materials", minWidth: 20, maxWidth: 36 },
    { key: "unitPrice", header: "Unit Price (₹)", type: "currency", minWidth: 15 },
    { key: "costPrice", header: "Cost Price (₹)", type: "currency", minWidth: 15 },
    { key: "discountPercent", header: "Disc %", type: "num", align: "center", minWidth: 9 },
    { key: "discountAmount", header: "Discount (₹)", type: "currency", sum: true, minWidth: 14 },
    { key: "qty", header: "Qty", type: "int", align: "center", sum: true, minWidth: 8 },
    { key: "lineTotal", header: "Line Total (₹)", type: "currency", sum: true, minWidth: 16, bold: true },
    { key: "paymentStatus", header: "Payment Status", badge: true, align: "center", minWidth: 15 },
    { key: "orderStatus", header: "Order Status", badge: true, align: "center", minWidth: 15 },
  ];

  const rows = [];
  const itemRows = [];
  let itemSr = 1;

  orders.forEach((order, index) => {
    const items = Array.isArray(order.items) ? order.items : [];
    const orderNo = makeOrderNumber(order);
    const customerName = order.customerName || order.user?.name || "Customer";
    const customerEmail = order.user?.email || "";
    const phone = order.phone || order.user?.phone || "";
    const address = order.address || order.shippingAddress || order.user?.address || "";

    const totalQty = items.reduce((s, it) => s + toNum(it.quantity || 1), 0);
    const products = items
      .map((it) => `${oneLine(it.name || it.product?.name || "Item")} x${it.quantity || 1}`)
      .join(", ");
    const categories = [...new Set(items.map((it) => oneLine(it.category || it.product?.category)).filter(Boolean))].join(", ");
    const dimensions = items
      .map((it) => {
        const h = it.heightCm ?? it.product?.heightCm;
        const w = it.widthCm ?? it.product?.widthCm;
        return h || w ? `${h || "-"}x${w || "-"}` : "";
      })
      .filter(Boolean)
      .join(", ");
    const materials = items
      .map((it) => {
        const m = it.usedMaterials || it.product?.usedMaterials;
        return Array.isArray(m) ? m.join(", ") : oneLine(m);
      })
      .filter(Boolean)
      .join(", ");

    const costPrice = items.reduce((s, it) => {
      const c = it.costPrice ?? it.product?.costPrice;
      return c !== null && c !== undefined ? s + toNum(c) * toNum(it.quantity || 1) : s;
    }, 0);

    const subtotal = toNum(order.subtotalAmount || items.reduce((s, it) => s + toNum(it.price) * toNum(it.quantity || 1), 0));
    const discount = toNum(order.discountAmount);
    const gst = toNum(order.gstAmount);
    const delivery = toNum(order.deliveryAmount);
    const totalAmount = toNum(order.totalAmount);
    const profit = toNum(totalAmount - costPrice);

    const lastTracking = Array.isArray(order.trackingHistory) && order.trackingHistory.length > 0
      ? order.trackingHistory[order.trackingHistory.length - 1]
      : null;

    const paymentMethod = order.razorpayOrderId || order.razorpayPaymentId
      ? "Online"
      : titleCaseStatus(order.paymentMethod || "Offline");

    const remarks = order.cancellation?.cancelledByName
      ? `Cancelled by ${order.cancellation.cancelledByName} (${formatDateOnly(order.cancellation.cancelledAt)})`
      : lastTracking?.message || "";

    rows.push({
      sr: index + 1,
      orderNo,
      date: formatDateOnly(order.createdAt),
      time: formatTimeOnly(order.createdAt),
      customerName,
      phone,
      email: customerEmail,
      address,
      pinCode: order.pinCode || "",
      colony: order.colony || "",
      village: order.village || "",
      products,
      categories,
      dimensions,
      materials,
      totalQty,
      subtotal,
      discount,
      gst,
      delivery,
      totalAmount,
      costPrice: toNum(costPrice),
      profit,
      paymentMethod,
      paymentStatus: titleCaseStatus(order.paymentStatus || "pending"),
      orderStatus: titleCaseStatus(order.orderStatus || order.status || "pending"),
      razorpayOrderId: order.razorpayOrderId || "",
      razorpayPaymentId: order.razorpayPaymentId || "",
      trackingNumber: order.trackingNumber || "",
      expectedDelivery: formatDateOnly(order.expectedDelivery),
      refundStatus: titleCaseStatus(order.refund?.status || "not-required"),
      refundAmount: toNum(order.refund?.amount),
      archived: order.archive?.archivedAt ? "Yes" : "No",
      remarks,
    });

    items.forEach((it) => {
      const qty = toNum(it.quantity || 1);
      const unitPrice = toNum(it.price);
      const discAmt = toNum(it.discountAmount);
      const lineTotal = toNum(unitPrice * qty - discAmt);
      const h = it.heightCm ?? it.product?.heightCm;
      const w = it.widthCm ?? it.product?.widthCm;
      const mats = Array.isArray(it.usedMaterials)
        ? it.usedMaterials.join(", ")
        : Array.isArray(it.product?.usedMaterials)
        ? it.product.usedMaterials.join(", ")
        : it.usedMaterials || "";

      itemRows.push({
        sr: itemSr++,
        orderNo,
        date: formatDateOnly(order.createdAt),
        customerName,
        phone,
        productName: it.name || it.product?.name || "",
        category: it.category || it.product?.category || "",
        dimensions: h || w ? `${h || "-"}x${w || "-"}` : "",
        materials: mats,
        unitPrice,
        costPrice: toNum(it.costPrice ?? it.product?.costPrice ?? 0),
        discountPercent: toNum(it.discountPercent),
        discountAmount: discAmt,
        qty,
        lineTotal,
        paymentStatus: titleCaseStatus(order.paymentStatus || "pending"),
        orderStatus: titleCaseStatus(order.orderStatus || order.status || "pending"),
      });
    });
  });

  const totals = {
    count: rows.length,
    totalAmount: toNum(rows.reduce((s, r) => s + r.totalAmount, 0)),
    paidAmount: toNum(
      orders
        .filter((o) => o.paymentStatus === "paid" && o.status !== "cancelled")
        .reduce((s, o) => s + toNum(o.totalAmount), 0)
    ),
    pendingAmount: toNum(
      orders
        .filter((o) => o.paymentStatus !== "paid" && o.status !== "cancelled")
        .reduce((s, o) => s + toNum(o.totalAmount), 0)
    ),
    gstTotal: toNum(rows.reduce((s, r) => s + r.gst, 0)),
    profit: toNum(rows.reduce((s, r) => s + r.profit, 0)),
  };

  return { columns, rows, itemColumns, itemRows, totals };
}

function buildOfflineData(records = []) {
  const columns = [
    { key: "sr", header: "Sr. No.", type: "int", align: "center", minWidth: 8, bold: true },
    { key: "billNo", header: "Bill / Sale No.", align: "center", minWidth: 19, bold: true },
    { key: "saleDate", header: "Order / Sale Date", align: "center", minWidth: 16 },
    { key: "deliveryDate", header: "Delivery Date", align: "center", minWidth: 14 },
    { key: "customerName", header: "Customer Name", minWidth: 20, bold: true },
    { key: "phone", header: "Primary Phone", align: "center", minWidth: 15 },
    { key: "secondaryPhone", header: "Alt. Phone", align: "center", minWidth: 14 },
    { key: "email", header: "Email", minWidth: 22 },
    { key: "address", header: "Site / Address", minWidth: 26, maxWidth: 46 },
    { key: "productName", header: "Product / Project Name", minWidth: 25, maxWidth: 44 },
    { key: "dimensions", header: "Size (H x W)", align: "center", minWidth: 15 },
    { key: "qty", header: "Qty", type: "int", align: "center", sum: true, minWidth: 8 },
    { key: "saleAmount", header: "Agreed Amount (₹)", type: "currency", sum: true, minWidth: 17, bold: true },
    { key: "advancePaid", header: "Advance Paid (₹)", type: "currency", sum: true, minWidth: 16 },
    { key: "cashReceived", header: "Total Received (₹)", type: "currency", sum: true, minWidth: 17 },
    { key: "balanceDue", header: "Balance Due (₹)", type: "currency", sum: true, highlightDue: true, minWidth: 16 },
    { key: "paymentStatus", header: "Payment Status", badge: true, align: "center", minWidth: 15 },
    { key: "deliveryStatus", header: "Delivery Status", badge: true, align: "center", minWidth: 15 },
    { key: "materials", header: "Materials Used", minWidth: 24, maxWidth: 44 },
    { key: "materialCost", header: "Material Cost (₹)", type: "currency", sum: true, minWidth: 16 },
    { key: "labourCost", header: "Labour Cost (₹)", type: "currency", sum: true, minWidth: 15 },
    { key: "otherCost", header: "Other Cost (₹)", type: "currency", sum: true, minWidth: 14 },
    { key: "totalCost", header: "Total Cost (₹)", type: "currency", sum: true, minWidth: 15 },
    { key: "profit", header: "Profit / Loss (₹)", type: "currency", sum: true, highlightProfit: true, minWidth: 16 },
    { key: "installments", header: "Payments Count", type: "int", align: "center", sum: true, minWidth: 14 },
    { key: "paymentDetails", header: "Payment History", minWidth: 24, maxWidth: 44 },
    { key: "recordedBy", header: "Recorded By", minWidth: 16 },
    { key: "note", header: "Notes / Terms", minWidth: 22, maxWidth: 42 },
  ];

  const paymentColumns = [
    { key: "sr", header: "Sr. No.", type: "int", align: "center", minWidth: 8, bold: true },
    { key: "billNo", header: "Bill / Sale No.", align: "center", minWidth: 19, bold: true },
    { key: "saleDate", header: "Sale Date", align: "center", minWidth: 13 },
    { key: "customerName", header: "Customer Name", minWidth: 20, bold: true },
    { key: "phone", header: "Phone Number", align: "center", minWidth: 15 },
    { key: "productName", header: "Product / Project", minWidth: 24, maxWidth: 42 },
    { key: "type", header: "Payment Type", badge: true, align: "center", minWidth: 14 },
    { key: "amount", header: "Amount Paid (₹)", type: "currency", sum: true, minWidth: 16, bold: true },
    { key: "paidDate", header: "Paid Date", align: "center", minWidth: 13 },
    { key: "paidTime", header: "Time", align: "center", minWidth: 11 },
    { key: "receivedBy", header: "Received By", minWidth: 16 },
    { key: "note", header: "Note", minWidth: 22, maxWidth: 40 },
  ];

  const materialColumns = [
    { key: "sr", header: "Sr. No.", type: "int", align: "center", minWidth: 8, bold: true },
    { key: "billNo", header: "Bill / Sale No.", align: "center", minWidth: 19, bold: true },
    { key: "saleDate", header: "Sale Date", align: "center", minWidth: 13 },
    { key: "customerName", header: "Customer Name", minWidth: 20, bold: true },
    { key: "productName", header: "Product / Project", minWidth: 24, maxWidth: 42 },
    { key: "materialName", header: "Material Name", minWidth: 22, maxWidth: 38 },
    { key: "quantity", header: "Quantity", type: "num", align: "center", minWidth: 11 },
    { key: "unit", header: "Unit", align: "center", minWidth: 10 },
    { key: "cost", header: "Cost (₹)", type: "currency", sum: true, minWidth: 15, bold: true },
  ];

  const rows = [];
  const paymentRows = [];
  const materialRows = [];
  let paySr = 1;
  let matSr = 1;

  records.forEach((rec, index) => {
    const billNo = makeOfflineBillNumber(rec);
    const mats = Array.isArray(rec.materials) ? rec.materials : [];
    const pays = Array.isArray(rec.paymentHistory) ? rec.paymentHistory : [];

    const saleAmount = rec.saleAmount !== null && rec.saleAmount !== undefined
      ? toNum(rec.saleAmount)
      : toNum(rec.cashReceived);
    const advancePaid = toNum(rec.advancePaid);
    const cashReceived = toNum(rec.cashReceived);
    const balanceDue = rec.balanceDue !== null && rec.balanceDue !== undefined
      ? toNum(rec.balanceDue)
      : Math.max(0, toNum(saleAmount - cashReceived));
    const materialCost = toNum(rec.materialCost);
    const labourCost = toNum(rec.labourCost);
    const otherCost = toNum(rec.otherCost);
    const totalCost = toNum(materialCost + labourCost + otherCost);
    const profit = toNum(rec.profit);
    const dims = rec.height || rec.width ? `${rec.height || "-"} x ${rec.width || "-"}` : "";

    const materialsStr = mats
      .map((m) => `${oneLine(m.name)} (${m.quantity || 0} ${oneLine(m.unit)} - ₹${toNum(m.cost)})`.trim())
      .join(", ");

    const payStr = pays
      .map((p) => `${titleCaseStatus(p.type)} ₹${toNum(p.amount)} on ${formatDateOnly(p.paidAt)}`)
      .join(", ");

    rows.push({
      sr: index + 1,
      billNo,
      saleDate: formatDateOnly(rec.saleDate),
      deliveryDate: formatDateOnly(rec.deliveryDate),
      customerName: rec.customerName || "Customer",
      phone: rec.phone || "",
      secondaryPhone: rec.secondaryPhone || "",
      email: rec.customerEmail || "",
      address: rec.customerAddress || "",
      productName: rec.productName || "",
      dimensions: dims,
      qty: toNum(rec.quantity || 1),
      saleAmount,
      advancePaid,
      cashReceived,
      balanceDue,
      paymentStatus: titleCaseStatus(rec.paymentStatus || (balanceDue <= 0 ? "paid" : "pending")),
      deliveryStatus: titleCaseStatus(rec.deliveryStatus || "pending"),
      materials: materialsStr,
      materialCost,
      labourCost,
      otherCost,
      totalCost,
      profit,
      installments: pays.length,
      paymentDetails: payStr,
      recordedBy: rec.recordedBy?.name || "",
      note: rec.note || "",
    });

    pays.forEach((p) => {
      paymentRows.push({
        sr: paySr++,
        billNo,
        saleDate: formatDateOnly(rec.saleDate),
        customerName: rec.customerName || "Customer",
        phone: rec.phone || "",
        productName: rec.productName || "",
        type: titleCaseStatus(p.type || "payment"),
        amount: toNum(p.amount),
        paidDate: formatDateOnly(p.paidAt),
        paidTime: formatTimeOnly(p.paidAt),
        receivedBy: p.receivedByName || "",
        note: p.note || "",
      });
    });

    mats.forEach((m) => {
      materialRows.push({
        sr: matSr++,
        billNo,
        saleDate: formatDateOnly(rec.saleDate),
        customerName: rec.customerName || "Customer",
        productName: rec.productName || "",
        materialName: m.name || "",
        quantity: toNum(m.quantity),
        unit: m.unit || "",
        cost: toNum(m.cost),
      });
    });
  });

  const totals = {
    count: rows.length,
    agreedAmount: toNum(rows.reduce((s, r) => s + r.saleAmount, 0)),
    cashReceived: toNum(rows.reduce((s, r) => s + r.cashReceived, 0)),
    balanceDue: toNum(rows.reduce((s, r) => s + r.balanceDue, 0)),
    totalCost: toNum(rows.reduce((s, r) => s + r.totalCost, 0)),
    profit: toNum(rows.reduce((s, r) => s + r.profit, 0)),
  };

  return { columns, rows, paymentColumns, paymentRows, materialColumns, materialRows, totals };
}

/**
 * Combined master table: 1 single line per customer (BOTH Online & Offline together)
 */
function buildMasterCombinedData(orders = [], offlineRecords = []) {
  const columns = [
    { key: "sr", header: "Sr. No.", type: "int", align: "center", minWidth: 8, bold: true },
    { key: "saleType", header: "Sale Type", badge: true, align: "center", minWidth: 12 },
    { key: "date", header: "Date", align: "center", minWidth: 13 },
    { key: "refNo", header: "Order / Bill No.", align: "center", minWidth: 19, bold: true },
    { key: "customerName", header: "Customer Name", minWidth: 20, bold: true },
    { key: "phone", header: "Phone Number", align: "center", minWidth: 15 },
    { key: "email", header: "Email", minWidth: 22 },
    { key: "address", header: "Address", minWidth: 28, maxWidth: 46 },
    { key: "product", header: "Product / Project Details", minWidth: 28, maxWidth: 46 },
    { key: "qty", header: "Qty", type: "int", align: "center", sum: true, minWidth: 8 },
    { key: "dimensions", header: "Size (H x W)", align: "center", minWidth: 15 },
    { key: "totalAmount", header: "Total Amount (₹)", type: "currency", sum: true, minWidth: 17, bold: true },
    { key: "paidAmount", header: "Paid Amount (₹)", type: "currency", sum: true, minWidth: 16 },
    { key: "balanceDue", header: "Balance Due (₹)", type: "currency", sum: true, highlightDue: true, minWidth: 16 },
    { key: "totalCost", header: "Total Cost (₹)", type: "currency", sum: true, minWidth: 15 },
    { key: "profit", header: "Profit / Loss (₹)", type: "currency", sum: true, highlightProfit: true, minWidth: 16 },
    { key: "paymentMode", header: "Payment Mode", align: "center", minWidth: 15 },
    { key: "paymentStatus", header: "Payment Status", badge: true, align: "center", minWidth: 15 },
    { key: "status", header: "Order / Delivery Status", badge: true, align: "center", minWidth: 18 },
    { key: "deliveryDate", header: "Delivery Date", align: "center", minWidth: 14 },
    { key: "reference", header: "Tracking / Payment ID", minWidth: 22 },
    { key: "notes", header: "Notes", minWidth: 22, maxWidth: 40 },
  ];

  const merged = [];

  orders.forEach((order) => {
    const items = Array.isArray(order.items) ? order.items : [];
    const totalAmt = toNum(order.totalAmount);
    const isPaid = order.paymentStatus === "paid";
    const paidAmt = isPaid ? totalAmt : 0;
    const balanceDue = order.status === "cancelled" ? 0 : toNum(totalAmt - paidAmt);
    const cost = items.reduce((s, it) => {
      const c = it.costPrice ?? it.product?.costPrice;
      return c !== null && c !== undefined ? s + toNum(c) * toNum(it.quantity || 1) : s;
    }, 0);
    const dims = items
      .map((it) => {
        const h = it.heightCm ?? it.product?.heightCm;
        const w = it.widthCm ?? it.product?.widthCm;
        return h || w ? `${h || "-"}x${w || "-"}` : "";
      })
      .filter(Boolean)
      .join(", ");

    merged.push({
      sortDate: new Date(order.createdAt || 0).getTime(),
      saleType: "Online",
      date: formatDateOnly(order.createdAt),
      refNo: makeOrderNumber(order),
      customerName: order.customerName || order.user?.name || "Customer",
      phone: order.phone || order.user?.phone || "",
      email: order.user?.email || "",
      address: [order.address || order.shippingAddress || order.user?.address || "", order.pinCode ? `PIN: ${order.pinCode}` : ""].filter(Boolean).join(", "),
      product: items.map((it) => `${oneLine(it.name || it.product?.name || "Item")} x${it.quantity || 1}`).join(", "),
      qty: items.reduce((s, it) => s + toNum(it.quantity || 1), 0),
      dimensions: dims,
      totalAmount: totalAmt,
      paidAmount: paidAmt,
      balanceDue,
      totalCost: toNum(cost),
      profit: toNum(totalAmt - cost),
      paymentMode: order.razorpayOrderId || order.razorpayPaymentId ? "Online (Razorpay)" : titleCaseStatus(order.paymentMethod || "COD"),
      paymentStatus: titleCaseStatus(order.paymentStatus || "pending"),
      status: titleCaseStatus(order.orderStatus || order.status || "pending"),
      deliveryDate: formatDateOnly(order.expectedDelivery),
      reference: order.razorpayPaymentId || order.trackingNumber || "",
      notes: order.cancellation?.cancelledByName ? `Cancelled by ${order.cancellation.cancelledByName}` : "",
    });
  });

  offlineRecords.forEach((rec) => {
    const totalAmt = rec.saleAmount !== null && rec.saleAmount !== undefined ? toNum(rec.saleAmount) : toNum(rec.cashReceived);
    const paidAmt = toNum(rec.cashReceived);
    const balanceDue = rec.balanceDue !== null && rec.balanceDue !== undefined
      ? toNum(rec.balanceDue)
      : Math.max(0, toNum(totalAmt - paidAmt));
    const totalCost = toNum(toNum(rec.materialCost) + toNum(rec.labourCost) + toNum(rec.otherCost));

    merged.push({
      sortDate: new Date(rec.saleDate || rec.createdAt || 0).getTime(),
      saleType: "Offline",
      date: formatDateOnly(rec.saleDate),
      refNo: makeOfflineBillNumber(rec),
      customerName: rec.customerName || "Customer",
      phone: [rec.phone, rec.secondaryPhone].filter(Boolean).join(" / "),
      email: rec.customerEmail || "",
      address: rec.customerAddress || "",
      product: rec.productName || "",
      qty: toNum(rec.quantity || 1),
      dimensions: rec.height || rec.width ? `${rec.height || "-"} x ${rec.width || "-"}` : "",
      totalAmount: totalAmt,
      paidAmount: paidAmt,
      balanceDue,
      totalCost,
      profit: toNum(rec.profit),
      paymentMode: "Offline / Cash",
      paymentStatus: titleCaseStatus(rec.paymentStatus || (balanceDue <= 0 ? "paid" : "pending")),
      status: titleCaseStatus(rec.deliveryStatus || "pending"),
      deliveryDate: formatDateOnly(rec.deliveryDate),
      reference: rec.recordedBy?.name ? `By: ${rec.recordedBy.name}` : "",
      notes: rec.note || "",
    });
  });

  // Sort newest first, then assign Sr. No.
  merged.sort((a, b) => b.sortDate - a.sortDate);
  const rows = merged.map((r, i) => ({ sr: i + 1, ...r }));

  return { columns, rows };
}

function buildSummarySheet(workbook, { reportTitle, fromDate, toDate, onlineTotals, offlineTotals }) {
  const ws = workbook.addWorksheet("Summary", {
    properties: { tabColor: { argb: "D97706" }, defaultRowHeight: 24 },
    views: [{ showGridLines: true }],
    pageSetup: { orientation: "portrait", paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 1 },
  });

  ws.columns = [
    { width: 38 },
    { width: 28 },
  ];

  // Title banner
  ws.mergeCells("A1:B1");
  const titleCell = ws.getCell("A1");
  titleCell.value = "VISHWAKARMA ENGINEER WORKSHOP";
  titleCell.font = { name: "Calibri", size: 16, bold: true, color: { argb: COLORS.white } };
  titleCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.navy } };
  titleCell.alignment = { vertical: "middle", horizontal: "center" };
  titleCell.border = { bottom: { style: "medium", color: { argb: COLORS.gold } } };
  ws.getRow(1).height = 36;

  ws.mergeCells("A2:B2");
  const subCell = ws.getCell("A2");
  subCell.value = `${reportTitle}  |  ${getDateRangeText(fromDate, toDate)}`;
  subCell.font = { name: "Calibri", size: 10.5, bold: true, color: { argb: COLORS.goldSubText } };
  subCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.goldSubBg } };
  subCell.alignment = { vertical: "middle", horizontal: "center" };
  subCell.border = { bottom: { style: "thin", color: { argb: COLORS.gold } } };
  ws.getRow(2).height = 24;

  ws.getRow(3).height = 10;

  let rowNum = 4;
  const addSectionHeader = (text, bgArgb) => {
    ws.mergeCells(`A${rowNum}:B${rowNum}`);
    const cell = ws.getCell(`A${rowNum}`);
    cell.value = text;
    cell.font = { name: "Calibri", size: 11, bold: true, color: { argb: COLORS.white } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bgArgb } };
    cell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
    cell.border = { bottom: { style: "medium", color: { argb: COLORS.gold } } };
    ws.getRow(rowNum).height = 26;
    rowNum += 1;
  };

  const addKV = (label, value, { currency = false, int = false, highlight = "" } = {}) => {
    const r = ws.getRow(rowNum);
    r.height = 23;
    const isEven = rowNum % 2 === 0;
    const bg = highlight === "gold" ? COLORS.goldLight : isEven ? COLORS.zebra : COLORS.white;

    const c1 = r.getCell(1);
    const c2 = r.getCell(2);
    c1.value = label;
    c2.value = value;

    c1.font = { name: "Calibri", size: 10.5, bold: highlight === "gold", color: { argb: COLORS.textDark } };
    c2.font = {
      name: "Calibri",
      size: 10.5,
      bold: true,
      color: {
        argb:
          highlight === "green"
            ? COLORS.greenText
            : highlight === "red"
            ? COLORS.redText
            : highlight === "amber"
            ? COLORS.amberText
            : COLORS.navy,
      },
    };
    c1.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bg } };
    c2.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bg } };
    c1.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
    c2.alignment = { vertical: "middle", horizontal: currency || int ? "right" : "left", indent: currency || int ? 0 : 1 };
    c1.border = THIN_BORDER;
    c2.border = THIN_BORDER;

    if (currency) c2.numFmt = CURRENCY_FMT;
    if (int) c2.numFmt = INT_FMT;

    rowNum += 1;
  };

  addSectionHeader("REPORT DETAILS", COLORS.navy);
  addKV("Generated On", formatDateTime(new Date()));
  addKV("Date Range", getDateRangeText(fromDate, toDate));
  addKV("Layout Format", "1 Customer / Sale = 1 Single Row");
  rowNum += 1;

  if (onlineTotals) {
    addSectionHeader("ONLINE SALES SUMMARY (WEBSITE ORDERS)", COLORS.blueHeader);
    addKV("Total Online Orders", onlineTotals.count, { int: true });
    addKV("Total Order Value", onlineTotals.totalAmount, { currency: true });
    addKV("Online Paid Revenue", onlineTotals.paidAmount, { currency: true, highlight: "green" });
    addKV("Online Pending / COD Amount", onlineTotals.pendingAmount, { currency: true, highlight: onlineTotals.pendingAmount > 0 ? "amber" : "" });
    addKV("Total GST Collected", onlineTotals.gstTotal, { currency: true });
    addKV("Estimated Online Profit / Loss", onlineTotals.profit, { currency: true, highlight: onlineTotals.profit < 0 ? "red" : "green" });
    rowNum += 1;
  }

  if (offlineTotals) {
    addSectionHeader("OFFLINE SALES SUMMARY (WORKSHOP PROJECTS)", COLORS.greenHeader);
    addKV("Total Offline Sales", offlineTotals.count, { int: true });
    addKV("Total Agreed Sale Amount", offlineTotals.agreedAmount, { currency: true });
    addKV("Total Cash Collected", offlineTotals.cashReceived, { currency: true, highlight: "green" });
    addKV("Total Pending Balance Due", offlineTotals.balanceDue, { currency: true, highlight: offlineTotals.balanceDue > 0 ? "amber" : "" });
    addKV("Total Fabrication Cost", offlineTotals.totalCost, { currency: true });
    addKV("Offline Net Profit / Loss", offlineTotals.profit, { currency: true, highlight: offlineTotals.profit < 0 ? "red" : "green" });
    rowNum += 1;
  }

  if (onlineTotals && offlineTotals) {
    const grandTotal = toNum(onlineTotals.totalAmount + offlineTotals.agreedAmount);
    const grandPaid = toNum(onlineTotals.paidAmount + offlineTotals.cashReceived);
    const grandDue = toNum(onlineTotals.pendingAmount + offlineTotals.balanceDue);
    const grandProfit = toNum(onlineTotals.profit + offlineTotals.profit);

    addSectionHeader("COMBINED TOTALS (ONLINE + OFFLINE)", COLORS.navy);
    addKV("Total Customers / Sales Records", onlineTotals.count + offlineTotals.count, { int: true, highlight: "gold" });
    addKV("Combined Gross Sales Value", grandTotal, { currency: true, highlight: "gold" });
    addKV("Combined Collected Revenue", grandPaid, { currency: true, highlight: "green" });
    addKV("Combined Pending / Due Amount", grandDue, { currency: true, highlight: grandDue > 0 ? "amber" : "" });
    addKV("Combined Net Profit / Loss", grandProfit, { currency: true, highlight: grandProfit < 0 ? "red" : "green" });
  }
}

async function downloadWorkbook(workbook, filename) {
  workbook.creator = "Vishwakarma Engineer Workshop";
  workbook.created = new Date();
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportOfflineSalesExcel(records = [], { fromDate = "", toDate = "" } = {}) {
  const filtered = filterRecordsByDateRange(records, "saleDate", fromDate, toDate);
  const offline = buildOfflineData(filtered);
  const workbook = new ExcelJS.Workbook();
  const sub = `Generated: ${formatDateTime(new Date())}  |  Filter: ${getDateRangeText(fromDate, toDate)}  |  Total Sales: ${filtered.length}  |  1 Customer = 1 Row`;

  createStyledSheet(workbook, {
    sheetName: "Offline Sales",
    title: "VISHWAKARMA ENGINEER WORKSHOP — OFFLINE SALES REGISTER",
    subtitle: sub,
    tabColor: "14532D",
    headerColor: COLORS.greenHeader,
    columns: offline.columns,
    rows: offline.rows,
  });

  createStyledSheet(workbook, {
    sheetName: "Offline Payments",
    title: "VISHWAKARMA ENGINEER WORKSHOP — OFFLINE PAYMENT HISTORY",
    subtitle: `Generated: ${formatDateTime(new Date())}  |  Total Payments: ${offline.paymentRows.length}`,
    tabColor: "134E4A",
    headerColor: COLORS.tealHeader,
    columns: offline.paymentColumns,
    rows: offline.paymentRows,
  });

  createStyledSheet(workbook, {
    sheetName: "Offline Materials",
    title: "VISHWAKARMA ENGINEER WORKSHOP — OFFLINE MATERIALS USED",
    subtitle: `Generated: ${formatDateTime(new Date())}  |  Total Material Entries: ${offline.materialRows.length}`,
    tabColor: "4C1D95",
    headerColor: COLORS.purpleHeader,
    columns: offline.materialColumns,
    rows: offline.materialRows,
  });

  buildSummarySheet(workbook, {
    reportTitle: "Offline Sales Report",
    fromDate,
    toDate,
    offlineTotals: offline.totals,
  });

  const filename = `VEW_Offline_Sales_${getFileDateStamp()}.xlsx`;
  await downloadWorkbook(workbook, filename);
  return { filename, offlineCount: filtered.length };
}

export async function exportOnlineSalesExcel(orders = [], { fromDate = "", toDate = "" } = {}) {
  const filtered = filterRecordsByDateRange(orders, "createdAt", fromDate, toDate);
  const online = buildOnlineData(filtered);
  const workbook = new ExcelJS.Workbook();
  const sub = `Generated: ${formatDateTime(new Date())}  |  Filter: ${getDateRangeText(fromDate, toDate)}  |  Total Orders: ${filtered.length}  |  1 Order = 1 Row`;

  createStyledSheet(workbook, {
    sheetName: "Online Sales",
    title: "VISHWAKARMA ENGINEER WORKSHOP — ONLINE ORDERS REGISTER",
    subtitle: sub,
    tabColor: "1E3A8A",
    headerColor: COLORS.blueHeader,
    columns: online.columns,
    rows: online.rows,
  });

  createStyledSheet(workbook, {
    sheetName: "Online Sale Items",
    title: "VISHWAKARMA ENGINEER WORKSHOP — ONLINE ORDERED ITEMS",
    subtitle: `Generated: ${formatDateTime(new Date())}  |  Total Items: ${online.itemRows.length}`,
    tabColor: "4C1D95",
    headerColor: COLORS.purpleHeader,
    columns: online.itemColumns,
    rows: online.itemRows,
  });

  buildSummarySheet(workbook, {
    reportTitle: "Online Sales Report",
    fromDate,
    toDate,
    onlineTotals: online.totals,
  });

  const filename = `VEW_Online_Sales_${getFileDateStamp()}.xlsx`;
  await downloadWorkbook(workbook, filename);
  return { filename, onlineCount: filtered.length };
}

export async function exportCombinedSalesExcel(orders = [], offlineRecords = [], { fromDate = "", toDate = "" } = {}) {
  const filteredOrders = filterRecordsByDateRange(orders, "createdAt", fromDate, toDate);
  const filteredOffline = filterRecordsByDateRange(offlineRecords, "saleDate", fromDate, toDate);

  const online = buildOnlineData(filteredOrders);
  const offline = buildOfflineData(filteredOffline);
  const master = buildMasterCombinedData(filteredOrders, filteredOffline);
  const workbook = new ExcelJS.Workbook();

  // Sheet 1: Master single-line table with ALL customers (Online + Offline)
  createStyledSheet(workbook, {
    sheetName: "All Customers Sales",
    title: "VISHWAKARMA ENGINEER WORKSHOP — ALL SALES (ONLINE + OFFLINE)",
    subtitle: `Generated: ${formatDateTime(new Date())}  |  Filter: ${getDateRangeText(fromDate, toDate)}  |  Total: ${master.rows.length} (Online: ${filteredOrders.length}, Offline: ${filteredOffline.length})  |  1 Customer = 1 Row`,
    tabColor: "0F172A",
    headerColor: COLORS.navy,
    columns: master.columns,
    rows: master.rows,
  });

  // Sheet 2: Online Sales full details
  createStyledSheet(workbook, {
    sheetName: "Online Sales",
    title: "VISHWAKARMA ENGINEER WORKSHOP — ONLINE ORDERS REGISTER",
    subtitle: `Generated: ${formatDateTime(new Date())}  |  Filter: ${getDateRangeText(fromDate, toDate)}  |  Total Online Orders: ${filteredOrders.length}`,
    tabColor: "1E3A8A",
    headerColor: COLORS.blueHeader,
    columns: online.columns,
    rows: online.rows,
  });

  // Sheet 3: Offline Sales full details
  createStyledSheet(workbook, {
    sheetName: "Offline Sales",
    title: "VISHWAKARMA ENGINEER WORKSHOP — OFFLINE SALES REGISTER",
    subtitle: `Generated: ${formatDateTime(new Date())}  |  Filter: ${getDateRangeText(fromDate, toDate)}  |  Total Offline Sales: ${filteredOffline.length}`,
    tabColor: "14532D",
    headerColor: COLORS.greenHeader,
    columns: offline.columns,
    rows: offline.rows,
  });

  // Sheet 4..6: Itemized breakdown sheets
  createStyledSheet(workbook, {
    sheetName: "Online Sale Items",
    title: "VISHWAKARMA ENGINEER WORKSHOP — ONLINE ORDERED ITEMS",
    subtitle: `Generated: ${formatDateTime(new Date())}  |  Total Items: ${online.itemRows.length}`,
    tabColor: "4C1D95",
    headerColor: COLORS.purpleHeader,
    columns: online.itemColumns,
    rows: online.itemRows,
  });

  createStyledSheet(workbook, {
    sheetName: "Offline Payments",
    title: "VISHWAKARMA ENGINEER WORKSHOP — OFFLINE PAYMENT HISTORY",
    subtitle: `Generated: ${formatDateTime(new Date())}  |  Total Payments: ${offline.paymentRows.length}`,
    tabColor: "134E4A",
    headerColor: COLORS.tealHeader,
    columns: offline.paymentColumns,
    rows: offline.paymentRows,
  });

  createStyledSheet(workbook, {
    sheetName: "Offline Materials",
    title: "VISHWAKARMA ENGINEER WORKSHOP — OFFLINE MATERIALS USED",
    subtitle: `Generated: ${formatDateTime(new Date())}  |  Total Material Entries: ${offline.materialRows.length}`,
    tabColor: "334155",
    headerColor: COLORS.navy,
    columns: offline.materialColumns,
    rows: offline.materialRows,
  });

  // Summary KPI Dashboard Sheet
  buildSummarySheet(workbook, {
    reportTitle: "Complete Sales Report (Online + Offline)",
    fromDate,
    toDate,
    onlineTotals: online.totals,
    offlineTotals: offline.totals,
  });

  const filename = `VEW_All_Sales_Online_Offline_${getFileDateStamp()}.xlsx`;
  await downloadWorkbook(workbook, filename);
  return {
    filename,
    onlineCount: filteredOrders.length,
    offlineCount: filteredOffline.length,
  };
}
