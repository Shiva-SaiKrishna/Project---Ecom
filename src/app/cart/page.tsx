"use client";

import Link from "next/link";
import {
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  MessageCircle,
  ArrowLeft,
  CreditCard,
  Smartphone,
  Landmark,
  X,
  Loader2,
  ShieldCheck,
  Package,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";
import { useState, useEffect } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export default function CartPage() {
  const {
    cart,
    removeFromCart,
    updateQuantity,
    cartCount,
    cartTotal,
    clearCart,
  } = useCart();
  const [user, setUser] = useState<any>(null); // eslint-disable-line @typescript-eslint/no-explicit-any
  const [loading, setLoading] = useState(false);
  const [isOrdered, setIsOrdered] = useState(false);

  // Payment Modal States
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("upi");
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [isLocating, setIsLocating] = useState(false);
  const [orders, setOrders] = useState<any[]>([]);
  const [orderId, setOrderId] = useState<string>("");

  const supabase = createClient();

  useEffect(() => {
    const checkUser = async () => {
      if (!supabase) return;
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        setUser(user);
        const { data: profile } = await supabase
          .from("customers")
          .select("address")
          .eq("id", user.id)
          .single();
        if (profile?.address) {
          setDeliveryAddress(profile.address);
        }

        // Fetch user's recent orders
        const { data: ordersData } = await supabase
          .from("orders")
          .select("*, order_items(*)")
          .eq("customer_id", user.id)
          .order("created_at", { ascending: false });

        const { data: productsData } = await supabase
          .from("products")
          .select("id, name");
          
        const productMap: Record<string, string> = {};
        if (productsData) {
          productsData.forEach(p => {
            productMap[p.id] = p.name;
          });
        }

        const formattedOrders = (ordersData || []).map((o) => ({
          orderId: o.id.substring(0, 8),
          items: o.order_items.map((i: any) => {
            const productName = productMap[i.product_id] || `Item ${i.product_id.substring(0, 8)}`;
            let img = "/ease-1000.png";
            if (productName.toLowerCase().includes("inx")) img = "/inx-4000.png";
            else if (productName.toLowerCase().includes("laserjet")) img = "/hp_laserjet_m126nw.png";
            else if (productName.toLowerCase().includes("camera")) img = "/cpplus_dome_camera.png";
            else if (productName.toLowerCase().includes("laptop")) img = "/cat_laptops.png";
            
            return {
              name: productName,
              quantity: i.quantity,
              price: i.price_at_purchase,
              image: img
            };
          }),
          total: `₹${o.total_amount}`,
          date: o.created_at,
        }));
        setOrders(formattedOrders);
      }
    };
    checkUser();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCheckoutClick = () => {
    if (!user) {
      alert("Please login to place an order");
      window.location.href = "/login";
      return;
    }
    setIsPaymentModalOpen(true);
  };

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser");
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`,
            {
              headers: {
                "Accept-Language": "en",
              },
            },
          );
          const data = await res.json();
          if (data && data.display_name) {
            setDeliveryAddress(data.display_name);
          } else {
            alert("Could not fetch address details.");
          }
        } catch (error) {
          console.error(error);
          alert("Error fetching address details.");
        } finally {
          setIsLocating(false);
        }
      },
      (error) => {
        setIsLocating(false);
        alert("Failed to get location. Please enter your address manually.");
      },
    );
  };

  const handlePaymentSubmit = () => {
    if (paymentMethod === "upi" && transactionId.length !== 12) {
      alert("Please enter exactly 12 digits for your UPI Transaction ID.");
      return;
    }
    handlePlaceOrder();
  };

  const handlePlaceOrder = async () => {
    setLoading(true);

    if (!supabase) {
      alert("Database connection is not configured.");
      setLoading(false);
      return;
    }

    try {
      // 1. Create Order
      const totalAmount =
        parseFloat(cartTotal.toString().replace(/[^\d.]/g, "")) || 0;
        const { data: order, error: orderError } = await supabase
          .from("orders")
          .insert([
            {
              customer_id: user.id,
              total_amount: totalAmount,
              status: "pending",
              delivery_address: `Customer: ${user.user_metadata?.full_name || user.email?.split("@")[0]} | Phone: ${user.user_metadata?.phone || "Not Provided"} | Address: ${deliveryAddress}`,
              payment_method: paymentMethod,
              transaction_id: paymentMethod === "upi" ? transactionId : null,
            },
          ])
          .select()
          .single();
        // Store order ID for later download
        setOrderId(order?.id ?? "");

      if (orderError) throw orderError;

      // 2. Create Order Items
      const orderItems = cart.map((item) => ({
        order_id: order.id,
        product_id: item.id,
        quantity: item.quantity,
        price_at_purchase:
          parseFloat(item.price.toString().replace(/[^\d.]/g, "")) || 0,
      }));

      const { error: itemsError } = await supabase
        .from("order_items")
        .insert(orderItems);
      if (itemsError) throw itemsError;

      // 3. Generate Formal PDF Receipt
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
      const customerName = user.user_metadata?.full_name || user.email?.split("@")[0] || "Valued Customer";
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.text("M/s.", 12, 48);
      doc.setFont("helvetica", "normal");
      doc.text(customerName, 22, 48);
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
      doc.text(new Date().toLocaleDateString("en-IN"), 158, 51);

      // Add Payment details under metadata
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.text(`Payment Mode: ${paymentMethod.toUpperCase()}`, 145, 55);

      // Horizontal line separator
      doc.line(8, 57, 202, 57);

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

      const tableRows: any[] = [];
      cart.forEach((item, index) => {
        const itemPrice = parseFloat(item.price.toString().replace(/[^\d.]/g, "")) || 0;
        const total = itemPrice * item.quantity;
        tableRows.push([
          (index + 1).toString(),
          item.name,
          "-", // Model No. / Sr. No.
          item.quantity.toString(),
          `Rs. ${itemPrice.toLocaleString()}`,
          `Rs. ${total.toLocaleString()}`
        ]);
      });

      autoTable(doc, {
        startY: 59,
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
          ["", "TOTAL", "", "", "", `Rs. ${totalAmount.toLocaleString()}`]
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

      // 3.5 Send Automated Email Invoice
      try {
        await fetch("/api/send-invoice", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: user.email,
            orderId: order.id,
            amount: totalAmount,
            items: cart.map(item => ({
              name: item.name,
              quantity: item.quantity,
              price: parseFloat(item.price.toString().replace(/[^\d.]/g, "")) || 0
            })),
            customerName: user.user_metadata?.full_name || user.email?.split("@")[0] || "Valued Customer"
          })
        });
      } catch (e) {
        console.error("Failed to send email invoice:", e);
      }

      doc.save(`Tax_Invoice_${order.id.slice(0, 8).toUpperCase()}.pdf`);


      // 4. Clear Cart & Show Success
      const whatsappMsg = `New Order Placed! Order ID: ${order.id}\nItems: ${cart.map((i) => `${i.name} (x${i.quantity})`).join(", ")}`;
      window.open(
        `https://wa.me/919440502488?text=${encodeURIComponent(whatsappMsg)}`,
        "_blank",
      );
      clearCart();
      setIsPaymentModalOpen(false);
      setIsOrdered(true);
    } catch (err: any /* eslint-disable-line @typescript-eslint/no-explicit-any */) {
      alert(err.message || "Failed to place order");
    } finally {
      setLoading(false);
    }
  };

  if (isOrdered) {
    return (
      <div className="bg-[#f9f9f9] min-h-screen py-20">
        <div className="max-w-2xl mx-auto px-4 text-center">
          <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-8">
            <ShoppingBag className="w-12 h-12 text-green-600" />
          </div>
          <h1 className="text-4xl font-black text-[#1a1a1a] mb-4 uppercase tracking-tighter italic">
            Order Received!
          </h1>
          <p className="text-gray-500 font-medium mb-10 leading-relaxed">
            Thank you for your order. We&apos;ve sent a notification to our
            team, and we&apos;ll contact you shortly for fulfillment.
          </p>
          <div className="flex gap-4 justify-center">
            <Link
              href="/profile"
              className="bg-[#1a1a1a] text-white px-8 py-4 font-black uppercase text-xs tracking-widest hover:bg-gray-800 transition-all inline-block"
            >
              View My Orders
            </Link>
            {orderId && (
              <a
                href={`/api/invoice/${orderId}`}
                target="_blank"
                rel="noreferrer"
                className="bg-[#0050d1] text-white px-8 py-4 font-black uppercase text-xs tracking-widest hover:bg-[#003d9e] transition-all inline-block flex items-center justify-center gap-2"
              >
                Download Invoice
              </a>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="bg-[#f9f9f9] min-h-screen pt-10 pb-20">
        <div className="max-w-7xl mx-auto px-4">
          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">
            Home / Shopping Cart
          </p>
          <h1 className="text-4xl font-black text-[#1a1a1a] mb-8 uppercase tracking-tighter">
            Your Cart
          </h1>

          <div className="bg-white border border-gray-200 p-12 flex flex-col items-center justify-center text-center shadow-sm">
            <div className="w-20 h-20 bg-[#f4f4f4] rounded-full flex items-center justify-center mb-6">
              <ShoppingBag className="w-10 h-10 text-gray-300" />
            </div>
            <h2 className="text-xl font-black text-[#1a1a1a] mb-2 uppercase tracking-tight">
              Your cart is currently empty.
            </h2>
            <p className="text-gray-500 mb-8 max-w-sm">
              Before you proceed to checkout, you must add some products to your
              shopping cart. You will find a lot of interesting products on our
              "Products" page.
            </p>

            <div className="flex flex-col sm:flex-row gap-4">
              <Link
                href="/products"
                className="bg-[#0050d1] hover:bg-[#003d9e] text-white font-bold px-10 py-4 text-sm transition-all flex items-center justify-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" /> Return To Shop
              </Link>
              
              {user && (
                <Link
                  href="/profile"
                  className="bg-[#1a1a1a] hover:bg-gray-800 text-white font-bold px-10 py-4 text-sm transition-all flex items-center justify-center gap-2"
                >
                  <Package className="w-4 h-4" /> Recent Orders
                </Link>
              )}

              <a
                href="https://wa.me/919440502488"
                target="_blank"
                rel="noreferrer"
                className="bg-[#25D366] hover:bg-[#128C7E] text-white font-bold px-10 py-4 text-sm transition-all flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4 fill-white" /> WhatsApp Support
              </a>
            </div>
          </div>

          {/* Recent Orders Section for Empty Cart */}
          {orders && orders.length > 0 && (
            <div className="mt-8 bg-white border border-gray-200 p-8 shadow-sm">
              <h3 className="text-lg font-black uppercase tracking-widest mb-8 flex items-center gap-3">
                <Package className="w-5 h-5 text-[#0050d1]" /> Your Recent Orders
              </h3>
              <div className="space-y-4">
                {orders.map((order, idx) => (
                  <div
                    key={idx}
                    className="p-6 bg-gray-50 border border-gray-100 flex flex-col md:flex-row items-start md:items-center justify-between group cursor-pointer hover:border-[#0050d1] transition-all gap-4"
                  >
                    <div className="flex flex-col gap-3">
                      <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                        Order {order.orderId} •{" "}
                        {new Date(order.date).toLocaleDateString()}
                      </p>
                      {order.items.map((item: any, iIdx: number) => (
                        <div key={iIdx} className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-white flex items-center justify-center border border-gray-200 shrink-0 overflow-hidden">
                            <img src={item.image} alt={item.name} className="w-full h-full object-contain p-1" />
                          </div>
                          <h4 className="text-sm font-black text-[#1a1a1a] uppercase mt-1">
                            {item.name} <span className="text-gray-400 text-xs">(x{item.quantity})</span>
                          </h4>
                        </div>
                      ))}
                    </div>
                    <div className="text-left md:text-right w-full md:w-auto mt-2 md:mt-0">
                      <p className="text-lg font-black text-[#0050d1]">
                        {order.total}
                      </p>
                      <p className="text-[10px] font-bold text-green-600 uppercase mt-1 bg-green-100 inline-block px-2 py-1 rounded-sm">
                        Completed
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#f9f9f9] min-h-screen py-12">
      <div className="max-w-5xl mx-auto px-4">
        {/* Payment Modal */}
        {isPaymentModalOpen && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white max-w-md w-full rounded-sm shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
              <div className="bg-[#0050d1] text-white p-6 flex justify-between items-center">
                <div>
                  <h3 className="font-black text-xl uppercase tracking-tighter">
                    Secure Checkout
                  </h3>
                  <p className="text-white/70 text-xs font-bold uppercase tracking-widest mt-1">
                    Total: ₹{cartTotal}
                  </p>
                </div>
                <button
                  onClick={() =>
                    !isProcessingPayment && setIsPaymentModalOpen(false)
                  }
                  className="text-white/70 hover:text-white transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="p-6 overflow-y-auto">
                {/* Delivery Address */}
                <div className="mb-8">
                  <div className="flex justify-between items-center mb-2">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-widest block">
                      Delivery Address
                    </label>
                    <button
                      onClick={handleGetLocation}
                      disabled={isLocating}
                      className="text-[10px] font-bold text-[#0050d1] hover:text-[#003d9e] uppercase tracking-widest flex items-center gap-1 disabled:opacity-50"
                    >
                      {isLocating ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        "📍"
                      )}{" "}
                      {isLocating ? "Locating..." : "Auto-Detect Location"}
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    placeholder="Enter your full shipping address..."
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    className="w-full border border-gray-200 p-3 rounded-sm text-sm outline-none focus:border-[#0050d1] resize-none"
                  ></textarea>
                </div>

                {/* Method Selector */}
                <div className="grid grid-cols-3 gap-2 mb-8">
                  <button
                    onClick={() => setPaymentMethod("upi")}
                    className={`flex flex-col items-center justify-center gap-2 p-3 border-2 rounded-sm transition-all ${paymentMethod === "upi" ? "border-[#0050d1] bg-blue-50 text-[#0050d1]" : "border-gray-100 hover:border-gray-200 text-gray-500"}`}
                  >
                    <Smartphone className="w-6 h-6" />
                    <span className="text-[10px] font-black uppercase tracking-wider">
                      UPI / Scan
                    </span>
                  </button>
                  <button
                    onClick={() => setPaymentMethod("card")}
                    className={`flex flex-col items-center justify-center gap-2 p-3 border-2 rounded-sm transition-all ${paymentMethod === "card" ? "border-[#0050d1] bg-blue-50 text-[#0050d1]" : "border-gray-100 hover:border-gray-200 text-gray-500"}`}
                  >
                    <CreditCard className="w-6 h-6" />
                    <span className="text-[10px] font-black uppercase tracking-wider">
                      Card
                    </span>
                  </button>
                  <button
                    onClick={() => setPaymentMethod("netbanking")}
                    className={`flex flex-col items-center justify-center gap-2 p-3 border-2 rounded-sm transition-all ${paymentMethod === "netbanking" ? "border-[#0050d1] bg-blue-50 text-[#0050d1]" : "border-gray-100 hover:border-gray-200 text-gray-500"}`}
                  >
                    <Landmark className="w-6 h-6" />
                    <span className="text-[10px] font-black uppercase tracking-wider">
                      Net Banking
                    </span>
                  </button>
                </div>

                {/* Dynamic Content Based on Selection */}
                <div className="min-h-[200px] flex flex-col justify-center">
                  {paymentMethod === "upi" && (
                    <div className="text-center space-y-4">
                      <div className="w-56 h-auto mx-auto p-2 border-2 border-gray-200 rounded-lg flex flex-col items-center justify-center relative overflow-hidden bg-white shadow-sm">
                        <Image
                          src="/phonepe-qr.jpg"
                          alt="PhonePe QR Code"
                          width={400}
                          height={600}
                          className="w-full h-auto object-contain rounded-sm"
                        />
                      </div>
                      <p className="text-sm font-bold text-gray-600">
                        Scan to pay with PhonePe
                      </p>
                      <p className="text-xs text-gray-400">
                        Please transfer ₹{cartTotal} to our UPI account using
                        the QR code above.
                      </p>
                      <div className="pt-2">
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-widest block mb-2 text-left">
                          Enter 12-Digit Transaction ID (UTR)
                        </label>
                        <input
                          type="text"
                          maxLength={12}
                          value={transactionId}
                          onChange={(e) =>
                            setTransactionId(e.target.value.replace(/\D/g, ""))
                          }
                          placeholder="e.g. 312345678901"
                          className="w-full border border-gray-200 p-3 rounded-sm font-mono text-sm outline-none focus:border-[#0050d1] text-center tracking-widest"
                        />
                      </div>
                    </div>
                  )}

                  {paymentMethod === "card" && (
                    <div className="space-y-4">
                      <div>
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-widest block mb-2">
                          Card Number
                        </label>
                        <input
                          type="text"
                          placeholder="XXXX XXXX XXXX XXXX"
                          className="w-full border border-gray-200 p-3 rounded-sm font-mono text-sm outline-none focus:border-[#0050d1]"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-xs font-bold text-gray-500 uppercase tracking-widest block mb-2">
                            Expiry
                          </label>
                          <input
                            type="text"
                            placeholder="MM/YY"
                            className="w-full border border-gray-200 p-3 rounded-sm font-mono text-sm outline-none focus:border-[#0050d1]"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-bold text-gray-500 uppercase tracking-widest block mb-2">
                            CVV
                          </label>
                          <input
                            type="password"
                            placeholder="***"
                            className="w-full border border-gray-200 p-3 rounded-sm font-mono text-sm outline-none focus:border-[#0050d1]"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-widest block mb-2">
                          Name on Card
                        </label>
                        <input
                          type="text"
                          placeholder="John Doe"
                          className="w-full border border-gray-200 p-3 rounded-sm text-sm outline-none focus:border-[#0050d1]"
                        />
                      </div>
                    </div>
                  )}

                  {paymentMethod === "netbanking" && (
                    <div className="space-y-4">
                      <label className="text-xs font-bold text-gray-500 uppercase tracking-widest block mb-2">
                        Select Your Bank
                      </label>
                      <select className="w-full border border-gray-200 p-3 rounded-sm text-sm outline-none focus:border-[#0050d1] bg-white">
                        <option>State Bank of India (SBI)</option>
                        <option>HDFC Bank</option>
                        <option>ICICI Bank</option>
                        <option>Axis Bank</option>
                        <option>Kotak Mahindra Bank</option>
                        <option>Other Banks...</option>
                      </select>
                      <p className="text-xs text-gray-400 mt-4 text-center">
                        You will be securely redirected to your bank&apos;s
                        website.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="p-6 bg-gray-50 border-t border-gray-100">
                <button
                  onClick={handlePaymentSubmit}
                  disabled={
                    loading ||
                    !deliveryAddress.trim() ||
                    (paymentMethod === "upi" && transactionId.length !== 12)
                  }
                  className="w-full bg-[#1a1a1a] text-white py-4 font-black rounded-sm hover:bg-[#0050d1] transition-all flex items-center justify-center gap-2 uppercase tracking-wider text-[13px] disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" /> Placing
                      Order...
                    </>
                  ) : !deliveryAddress.trim() ? (
                    <>Enter Address to Pay</>
                  ) : paymentMethod === "upi" && transactionId.length !== 12 ? (
                    <>Enter 12-Digit UTR to Pay</>
                  ) : (
                    <>Pay ₹{cartTotal} Securely</>
                  )}
                </button>
                <div className="mt-4 flex items-center justify-center gap-2 text-gray-400">
                  <ShieldCheck className="w-4 h-4" />
                  <span className="text-[10px] font-bold uppercase tracking-widest">
                    256-bit Secure Encryption
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="flex items-end justify-between mb-8 pb-6 border-b border-gray-200">
          <div>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">
              Shopping Cart
            </p>
            <h1 className="text-3xl font-black text-[#1a1a1a] uppercase tracking-tighter">
              Your Items ({cartCount})
            </h1>
          </div>
          <Link
            href="/products"
            className="text-sm font-bold text-[#0050d1] hover:underline uppercase tracking-wider"
          >
            Continue Shopping
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 flex flex-col gap-4">
            {cart.map((item) => (
              <div
                key={item.id}
                className="bg-white p-6 border border-gray-100 flex gap-6 items-center group hover:shadow-md transition-shadow"
              >
                <div className="w-24 h-24 bg-gray-50 flex-shrink-0 flex items-center justify-center p-4 relative overflow-hidden">
                  <Image
                    src={item.image_url || item.image}
                    alt={item.name}
                    fill
                    className="object-contain p-2"
                  />
                </div>

                <div className="flex-grow">
                  <h3 className="font-black text-[#1a1a1a] text-base uppercase tracking-tight mb-1 group-hover:text-[#0050d1] transition-colors">
                    {item.name}
                  </h3>
                  <p className="text-[#0050d1] font-black text-sm mb-4">
                    {typeof item.price === "number"
                      ? `₹${item.price}`
                      : item.price}
                  </p>

                  <div className="flex items-center gap-6">
                    <div className="flex items-center border border-gray-200 rounded-sm">
                      <button
                        onClick={() =>
                          updateQuantity(item.id, item.quantity - 1)
                        }
                        className="p-1.5 hover:bg-gray-50 transition-colors text-gray-400 hover:text-gray-600"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-10 text-center text-sm font-black text-gray-700">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() =>
                          updateQuantity(item.id, item.quantity + 1)
                        }
                        className="p-1.5 hover:bg-gray-50 transition-colors text-gray-400 hover:text-gray-600"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <button
                      onClick={() => removeFromCart(item.id)}
                      className="text-xs font-bold text-red-500 hover:text-red-700 flex items-center gap-1.5 transition-colors uppercase tracking-wider"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-1">
            <div className="bg-white border border-gray-100 p-8 sticky top-32">
              <h2 className="text-lg font-black text-[#1a1a1a] uppercase tracking-tighter mb-6 pb-4 border-b border-gray-100">
                Order Summary
              </h2>

              <div className="flex justify-between mb-4">
                <span className="text-gray-500 font-bold text-sm uppercase">
                  Total Items
                </span>
                <span className="text-[#1a1a1a] font-black text-sm">
                  {cartCount}
                </span>
              </div>

              <div className="flex justify-between mb-8">
                <span className="text-gray-500 font-bold text-sm uppercase">
                  Subtotal
                </span>
                <span className="text-[#0050d1] font-black text-lg">
                  ₹{cartTotal}
                </span>
              </div>

              <div className="space-y-3">
                <button
                  onClick={handleCheckoutClick}
                  disabled={loading}
                  className="w-full bg-[#1a1a1a] text-white py-4 font-black rounded-sm hover:bg-[#0050d1] transition-all flex items-center justify-center gap-2 uppercase tracking-wider text-[13px] disabled:opacity-50"
                >
                  {loading ? "Processing..." : "Secure Checkout"}
                </button>
                <a
                  href={`https://wa.me/919440502488?text=I want to buy: ${cart.map((i) => `${i.name} (x${i.quantity})`).join(", ")}`}
                  target="_blank"
                  className="w-full bg-[#25D366] text-white py-4 font-black rounded-sm hover:bg-[#128C7E] transition-all flex items-center justify-center gap-2 uppercase tracking-wider text-[13px]"
                >
                  <MessageCircle className="w-5 h-5 fill-white" /> WhatsApp
                  Order
                </a>
              </div>

              <p className="text-[10px] text-gray-400 mt-6 text-center leading-relaxed font-bold uppercase tracking-widest">
                Safe & Secure Payments • Nizamabad Store Pickup Available
              </p>
            </div>
          </div>
        </div>

        {/* Recent Orders Section */}
        {orders && orders.length > 0 && (
          <div className="mt-16 bg-white border border-gray-200 p-8 shadow-sm">
            <h3 className="text-lg font-black uppercase tracking-widest mb-8 flex items-center gap-3">
              <Package className="w-5 h-5 text-[#0050d1]" /> Your Recent Orders
            </h3>
            <div className="space-y-4">
              {orders.map((order, idx) => (
                <div
                  key={idx}
                  className="p-6 bg-gray-50 border border-gray-100 flex flex-col md:flex-row items-start md:items-center justify-between group cursor-pointer hover:border-[#0050d1] transition-all gap-4"
                >
                  <div className="flex flex-col gap-3">
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                      Order {order.orderId} •{" "}
                      {new Date(order.date).toLocaleDateString()}
                    </p>
                    {order.items.map((item: any, iIdx: number) => (
                      <div key={iIdx} className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-white flex items-center justify-center border border-gray-200 shrink-0 overflow-hidden">
                          <img src={item.image} alt={item.name} className="w-full h-full object-contain p-1" />
                        </div>
                        <h4 className="text-sm font-black text-[#1a1a1a] uppercase mt-1">
                          {item.name} <span className="text-gray-400 text-xs">(x{item.quantity})</span>
                        </h4>
                      </div>
                    ))}
                  </div>
                  <div className="text-left md:text-right w-full md:w-auto mt-2 md:mt-0">
                    <p className="text-lg font-black text-[#0050d1]">
                      {order.total}
                    </p>
                    <p className="text-[10px] font-bold text-green-600 uppercase mt-1 bg-green-100 inline-block px-2 py-1 rounded-sm">
                      Completed
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
