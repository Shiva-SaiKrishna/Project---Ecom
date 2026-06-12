"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ArrowLeft, Save, ShoppingBag, User, CreditCard } from "lucide-react";

export default function OfflineSalePage() {
  const router = useRouter();
  const supabase = createClient();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [lastOrderId, setLastOrderId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    customerName: "Walk-in Customer",
    phone: "",
    amount: "",
    paymentMethod: "cash",
    description: "",
  });

  const [message, setMessage] = useState("");

  const downloadInvoice = async (orderId: string, customerName: string) => {
    try {
      const response = await fetch(`/api/invoice/${orderId}`);
      if (!response.ok) throw new Error("Failed to download PDF");
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Invoice_${customerName.replace(/\s+/g, "_")}_${orderId.slice(0, 8).toUpperCase()}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Failed to download invoice:", err);
    }
  };

  useEffect(() => {
    const checkAdmin = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      // Ensure this matches your admin email check
      if (!user || user.email !== "banswadashivasaikrishna@gmail.com") {
        router.push("/");
      } else {
        setIsAdmin(true);
      }
      setLoading(false);
    };
    checkAdmin();
  }, [router, supabase]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    setLastOrderId(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not logged in");

      const totalAmount = parseFloat(formData.amount);
      if (isNaN(totalAmount) || totalAmount <= 0) {
        throw new Error("Please enter a valid amount");
      }

      // 1. Create Order
      const { data: order, error: orderError } = await supabase
        .from("orders")
        .insert([
          {
            customer_id: user.id, // Logged under admin's ID
            total_amount: totalAmount,
            status: "completed",
            delivery_address: `IN-STORE: ${formData.description} | Customer: ${formData.customerName} | Phone: ${formData.phone}`,
            payment_method: formData.paymentMethod,
          },
        ])
        .select()
        .single();

      if (orderError) throw orderError;

      // 2. Create a generic Order Item so it shows up in detailed reports if needed
      if (order && formData.description) {
        await supabase.from("order_items").insert([
          {
            order_id: order.id,
            product_id: null, // No specific product ID for manual entry
            quantity: 1,
            price_at_purchase: totalAmount,
          }
        ]);
      }

      setLastOrderId(order.id);
      setMessage("Sale recorded successfully!");
      
      // Trigger invoice download automatically
      downloadInvoice(order.id, formData.customerName);

      setFormData({
        customerName: "Walk-in Customer",
        phone: "",
        amount: "",
        paymentMethod: "cash",
        description: "",
      });
      
    } catch (err: any) {
      setMessage(`Error: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return null;
  if (!isAdmin) return null;

  return (
    <div className="min-h-screen bg-[#f9f9f9] py-12">
      <div className="max-w-3xl mx-auto px-4">
        <button
          onClick={() => router.push("/admin")}
          className="flex items-center gap-2 text-sm font-black text-gray-500 uppercase tracking-widest hover:text-[#0050d1] transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </button>

        <div className="bg-white p-8 border border-gray-200 shadow-sm">
          <div className="flex items-center gap-4 mb-8 pb-6 border-b border-gray-100">
            <div className="w-12 h-12 bg-green-50 rounded-full flex items-center justify-center">
              <ShoppingBag className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-[#1a1a1a] uppercase tracking-tighter">
                Record Offline Sale
              </h1>
              <p className="text-xs font-medium text-gray-500">
                Log a walk-in purchase to sync with your daily accounting.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Customer Details */}
              <div className="space-y-4">
                <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest flex items-center gap-2">
                  <User className="w-4 h-4" /> Customer Info
                </h3>
                
                <div>
                  <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">
                    Customer Name
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.customerName}
                    onChange={(e) => setFormData({...formData, customerName: e.target.value})}
                    className="w-full border border-gray-200 rounded-sm px-4 py-3 text-sm font-bold focus:border-[#0050d1] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">
                    Phone Number (Optional)
                  </label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                    placeholder="e.g. 9876543210"
                    className="w-full border border-gray-200 rounded-sm px-4 py-3 text-sm font-bold focus:border-[#0050d1] outline-none"
                  />
                </div>
              </div>

              {/* Payment Details */}
              <div className="space-y-4">
                <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest flex items-center gap-2">
                  <CreditCard className="w-4 h-4" /> Sale Details
                </h3>

                <div>
                  <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">
                    Total Amount (₹)
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    step="0.01"
                    value={formData.amount}
                    onChange={(e) => setFormData({...formData, amount: e.target.value})}
                    placeholder="0.00"
                    className="w-full border border-gray-200 rounded-sm px-4 py-3 text-lg font-black focus:border-[#0050d1] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">
                    Payment Method
                  </label>
                  <select
                    value={formData.paymentMethod}
                    onChange={(e) => setFormData({...formData, paymentMethod: e.target.value})}
                    className="w-full border border-gray-200 rounded-sm px-4 py-3 text-sm font-bold focus:border-[#0050d1] outline-none"
                  >
                    <option value="cash">Cash</option>
                    <option value="upi">UPI / PhonePe</option>
                    <option value="card">Card (POS)</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-gray-100">
              <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">
                Items / Description
              </label>
              <textarea
                required
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                placeholder="e.g. 1x Godrej V30 Cash Counter, 2x Laptop Bags"
                className="w-full border border-gray-200 rounded-sm px-4 py-3 text-sm font-bold focus:border-[#0050d1] outline-none resize-none"
              />
            </div>

             {message && (
              <div className={`p-4 font-bold text-sm rounded-sm flex flex-col md:flex-row md:items-center justify-between gap-4 ${message.includes("Error") ? "bg-red-50 text-red-600" : "bg-green-50 text-green-600"}`}>
                <span>{message}</span>
                {!message.includes("Error") && lastOrderId && (
                  <button
                    type="button"
                    onClick={() => downloadInvoice(lastOrderId, "Walk-in_Customer")}
                    className="bg-green-600 hover:bg-green-700 text-white font-black px-4 py-2 text-xs uppercase tracking-wider transition-colors rounded-sm cursor-pointer"
                  >
                    Download Invoice PDF
                  </button>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="w-full bg-[#1a1a1a] hover:bg-[#0050d1] text-white font-black py-4 px-6 uppercase text-sm tracking-widest flex items-center justify-center gap-2 transition-colors disabled:opacity-50 rounded-sm"
            >
              {saving ? "Recording Sale..." : "Record Offline Sale"} <Save className="w-5 h-5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
