// src/lib/invoice.ts
// ---------------------------------------------------------------
// Generates a PDF invoice for a given order using jspdf & autopdf.
// ---------------------------------------------------------------
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { supabase } from "./supabaseClient";

type OrderItem = {
  id: string;
  product_name: string;
  quantity: number;
  price: number;
};

type Order = {
  id: string;
  created_at: string;
  total_amount: number;
  customer_name: string;
  customer_email: string;
  items: OrderItem[];
};

export async function generateInvoicePdf(orderId: string): Promise<ArrayBuffer> {
  // fetch order + items
  const { data: orderData, error: orderError } = await supabase
    .from("orders")
    .select("*, order_items(*)")
    .eq("id", orderId)
    .single();
  if (orderError) throw orderError;

  let customerName = "Walk-in Customer";
  let customerEmail = "";
  let items = [];

  const isStorePurchase = orderData.delivery_address && orderData.delivery_address.includes("IN-STORE:");

  if (isStorePurchase) {
    // Parse name and phone from the store purchase details
    const nameMatch = orderData.delivery_address.match(/Customer:\s*([^|]+)/);
    if (nameMatch && nameMatch[1]) {
      customerName = nameMatch[1].trim();
    }
    const phoneMatch = orderData.delivery_address.match(/Phone:\s*([^|]+)/);
    if (phoneMatch && phoneMatch[1]) {
      customerEmail = `Phone: ${phoneMatch[1].trim()}`;
    }

    // Parse product description from the store purchase details
    const storeMatch = orderData.delivery_address.match(/IN-STORE:\s*([^|]+)/);
    const description = storeMatch && storeMatch[1] ? storeMatch[1].trim() : "Store Purchase";

    items = [{
      id: "manual",
      product_name: description,
      quantity: 1,
      price: Number(orderData.total_amount)
    }];
  } else {
    if (orderData.customer_id) {
      const { data: customerData } = await supabase
        .from("customers")
        .select("full_name, email")
        .eq("id", orderData.customer_id)
        .single();
      if (customerData) {
        customerName = customerData.full_name || "Customer";
        customerEmail = customerData.email || "";
      }
    }

    // Fetch all products to map names
    const { data: productsData } = await supabase
      .from("products")
      .select("id, name");
    
    const productMap = new Map();
    if (productsData) {
      productsData.forEach(p => {
        productMap.set(p.id, p.name);
      });
    }

    items = orderData.order_items.map((it: any) => ({
      id: it.id,
      product_name: productMap.get(it.product_id) || `Product ${it.product_id?.substring(0,8) || ""}`,
      quantity: it.quantity,
      price: Number(it.price_at_purchase || it.price || 0),
    }));
  }

  const order: Order = {
    id: orderData.id,
    created_at: orderData.created_at,
    total_amount: Number(orderData.total_amount),
    customer_name: customerName,
    customer_email: customerEmail,
    items,
  };

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4"
  });

  // 1. Draw Outer Border (Black frame, thin)
  doc.setDrawColor(0);
  doc.setLineWidth(0.3);
  doc.rect(8, 8, 194, 281);

  // 2. Header Content
  // SC Logo (Red filled rectangle with white text)
  doc.setFillColor(218, 37, 29);
  doc.rect(12, 13, 10, 10, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  doc.text("SC", 17, 20, { align: "center" });

  // Company Title: Red bold text "Srinivasa Computers"
  doc.setTextColor(218, 37, 29); // red color from photo
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text("Srinivasa Computers", 25, 18);

  // SALES & SERVICE sub-badge
  doc.setFillColor(218, 37, 29);
  doc.rect(25, 21, 38, 5.5, "F");
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255); // white text
  doc.text("SALES & SERVICE", 27, 25);

  // Center Details (Shifted from 92 to 104 to prevent overlap)
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(0);
  doc.text("S.R. Mallaiah Complex, Beside Kapila Hotel,", 104, 15);
  doc.text("Hyderabad Road, Nizamabad-503 001", 104, 19);
  doc.text("E-mail: srinivasacomputers@hotmail.com", 104, 23);

  // Right Details
  doc.setFont("helvetica", "bold");
  doc.text("Cell: 94405 02488", 198, 15, { align: "right" });
  doc.text("GSTIN: 36AOJPB9456L1ZG", 198, 19, { align: "right" });

  // Horizontal line separator
  doc.setDrawColor(0);
  doc.setLineWidth(0.2);
  doc.line(8, 29, 202, 29);

  // 3. INVOICE Badge
  doc.rect(90, 31, 30, 7);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("INVOICE", 105, 36, { align: "center" });

  // 4. Customer and Order Metadata Row
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.text("M/s.", 12, 48);
  doc.setFont("helvetica", "normal");
  doc.text(order.customer_name, 22, 48);
  doc.line(21, 49, 135, 49); // Underline for M/s. customer name

  // Order No (No. in red)
  doc.setFont("helvetica", "bold");
  doc.text("No.:", 145, 44);
  doc.setTextColor(218, 37, 29); // Red color for invoice number
  doc.text(order.id.slice(0, 8).toUpperCase(), 158, 44);
  doc.setTextColor(0);

  // Date
  doc.setFont("helvetica", "bold");
  doc.text("Date:", 145, 51);
  doc.setFont("helvetica", "normal");
  const orderDate = new Date(order.created_at).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  });
  doc.text(orderDate, 158, 51);

  // Horizontal line separator
  doc.line(8, 56, 202, 56);

  // Table Columns matching the physical book:
  // S.No. | Description of Item | Model No. / Sr. No. | Qty. | Rate | Amount
  const tableColumn = [
    "S.No.",
    "Description of Item",
    "Model No. / Sr. No.",
    "Qty.",
    "Rate",
    "Amount"
  ];

  const tableRows = order.items.map((item, index) => [
    (index + 1).toString(),
    item.product_name,
    "-", // Model No. / Sr. No. (blank or dash as placeholder)
    item.quantity.toString(),
    `Rs. ${item.price.toLocaleString()}`,
    `Rs. ${(item.quantity * item.price).toLocaleString()}`
  ]);

  autoTable(doc, {
    startY: 58,
    head: [tableColumn],
    body: tableRows,
    theme: "grid",
    margin: { left: 8, right: 8 },
    headStyles: {
      fillColor: [255, 255, 255], // White header
      textColor: [0, 0, 0],       // Black text
      fontStyle: "bold",
      lineColor: [0, 0, 0],       // Black border lines
      lineWidth: 0.2,
      halign: "center",
      valign: "middle",
    },
    bodyStyles: {
      textColor: [0, 0, 0],
      lineColor: [0, 0, 0],
      lineWidth: 0.2,
      valign: "middle",
    },
    styles: {
      fontSize: 9,
      cellPadding: 3,
    },
    columnStyles: {
      0: { cellWidth: 12, halign: "center" },  // S.No.
      1: { cellWidth: 80, halign: "left" },    // Description
      2: { cellWidth: 35, halign: "left" },    // Model/Serial No.
      3: { cellWidth: 12, halign: "center" },  // Qty
      4: { cellWidth: 26, halign: "right" },   // Rate
      5: { cellWidth: 29, halign: "right" },   // Amount
    },
    foot: [
      ["", "TOTAL", "", "", "", `Rs. ${order.total_amount.toLocaleString()}`]
    ],
    footStyles: {
      fillColor: [255, 255, 255],
      textColor: [0, 0, 0],
      fontStyle: "bold",
      lineColor: [0, 0, 0],
      lineWidth: 0.2,
      halign: "right",
    }
  });

  // 5. Brands Footer (above terms, around y = 240)
  const brandY = 240;
  
  // Dell Logo (Text inside oval/circle)
  doc.setDrawColor(0);
  doc.setLineWidth(0.2);
  doc.circle(20, brandY, 5);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text("DELL", 20, brandY + 1, { align: "center" });

  // HP Logo (Text inside circle)
  doc.circle(42, brandY, 5);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text("hp", 42, brandY + 1, { align: "center" });

  // Lenovo Logo (Plain text)
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("lenovo", 64, brandY + 1.5, { align: "center" });

  // Compaq Logo (Plain text)
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("COMPAQ", 92, brandY + 1.5, { align: "center" });

  // 6. Terms & Conditions (Bottom Left)
  const termsY = 252;
  doc.setFontSize(7);
  doc.setFont("helvetica", "bold");
  doc.text("Terms:", 12, termsY);
  doc.setFont("helvetica", "normal");
  doc.text("1. No returns or physical damages.", 12, termsY + 4);
  doc.text("2. Goods once sold cannot be taken back.", 12, termsY + 8);
  doc.text("3. Not responsible for software conflicts, installations & data loss.", 12, termsY + 12);
  doc.text("4. Requested to avail toll-free no.s of companies for service & warranty.", 12, termsY + 16);

  // 7. Signature blocks
  const sigY = 270;
  // Signature of Customer
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.text("Signature of Customer", 95, sigY + 6, { align: "center" });
  doc.line(75, sigY + 2, 115, sigY + 2); // line above signature label

  // For Srinivasa Computers (Red, bold)
  doc.setTextColor(218, 37, 29);
  doc.setFont("helvetica", "bold");
  doc.text("For: Srinivasa Computers", 195, sigY, { align: "right" });
  doc.setTextColor(0);
  doc.setFont("helvetica", "normal");
  doc.text("Authorized Signatory", 195, sigY + 6, { align: "right" });

  // Return ArrayBuffer for API route
  return doc.output("arraybuffer");
}
