"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { Loader2, TrendingUp, Package, Users, IndianRupee, ShieldAlert, Plus } from "lucide-react";
import DayWiseReport from "@/components/admin/DayWiseReport";

const ADMIN_EMAIL = "banswadashivasaikrishna@gmail.com";

export default function AdminDashboard() {
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [orders, setOrders] = useState<any[]>([]);
  const [stats, setStats] = useState({ revenue: 0, totalOrders: 0, customers: 0 });
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    const initAdmin = async () => {
      if (!supabase) return;

      // 1. Verify Admin Auth
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user || user.email !== ADMIN_EMAIL) {
        router.push("/");
        return;
      }
      
      setIsAdmin(true);

      // 2. Fetch Data for Dashboard
      const { data: ordersData } = await supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false });

      if (ordersData) {
        setOrders(ordersData);
        
        // Calculate Stats
        const revenue = ordersData.reduce((acc, order) => acc + (order.total_amount || 0), 0);
        
        // Unique customers
        const uniqueCustomers = new Set(ordersData.map(o => o.customer_id)).size;

        setStats({
          revenue,
          totalOrders: ordersData.length,
          customers: uniqueCustomers
        });
      }

      setLoading(false);
    };

    initAdmin();
  }, [router, supabase]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f9f9f9] flex flex-col items-center justify-center">
        <Loader2 className="w-12 h-12 text-[#0050d1] animate-spin mb-4" />
        <h2 className="text-xl font-black uppercase tracking-widest text-[#1a1a1a]">Authenticating...</h2>
      </div>
    );
  }

  if (!isAdmin) return null;

  return (
    <div className="min-h-screen bg-[#f9f9f9] py-12">
      <div className="max-w-7xl mx-auto px-4">
        
        <div className="flex items-center gap-4 mb-10 border-b border-gray-200 pb-6">
          <div className="w-16 h-16 bg-[#1a1a1a] rounded-sm flex items-center justify-center shrink-0">
            <ShieldAlert className="w-8 h-8 text-white" />
          </div>
          <div>
            <p className="text-[10px] font-black text-[#0050d1] uppercase tracking-[0.3em] mb-1">
              Authorized Access Only
            </p>
            <h1 className="text-3xl md:text-4xl font-black text-[#1a1a1a] uppercase tracking-tighter italic">
              Admin Boss Mode
            </h1>
          </div>
        </div>

        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="flex-1">
            <DayWiseReport />
          </div>
          <button
            onClick={() => router.push("/admin/offline-sale")}
            className="bg-[#1a1a1a] hover:bg-[#0050d1] text-white px-8 py-6 shadow-sm border border-gray-100 flex items-center justify-center gap-3 transition-colors rounded-sm group md:w-auto w-full h-[98px]"
          >
            <div className="w-10 h-10 bg-white/10 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
              <Plus className="w-5 h-5 text-white" />
            </div>
            <div className="text-left">
              <h2 className="text-sm font-black uppercase tracking-widest text-white">Add Offline Sale</h2>
              <p className="text-[10px] text-gray-400 font-medium mt-1">Log a walk-in purchase</p>
            </div>
          </button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          {/* Revenue Card */}
          <div className="bg-white p-8 border-l-4 border-[#0050d1] shadow-sm flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Total Revenue</p>
              <h3 className="text-3xl font-black text-[#1a1a1a]">₹{stats.revenue.toLocaleString("en-IN")}</h3>
            </div>
            <div className="w-12 h-12 bg-blue-50 flex items-center justify-center rounded-full">
              <IndianRupee className="w-6 h-6 text-[#0050d1]" />
            </div>
          </div>
          
          {/* Orders Card */}
          <div className="bg-white p-8 border-l-4 border-green-500 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Total Orders</p>
              <h3 className="text-3xl font-black text-[#1a1a1a]">{stats.totalOrders}</h3>
            </div>
            <div className="w-12 h-12 bg-green-50 flex items-center justify-center rounded-full">
              <Package className="w-6 h-6 text-green-500" />
            </div>
          </div>

          {/* Customers Card */}
          <div className="bg-white p-8 border-l-4 border-purple-500 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Active Customers</p>
              <h3 className="text-3xl font-black text-[#1a1a1a]">{stats.customers}</h3>
            </div>
            <div className="w-12 h-12 bg-purple-50 flex items-center justify-center rounded-full">
              <Users className="w-6 h-6 text-purple-500" />
            </div>
          </div>
        </div>

        {/* Recent Orders Table */}
        <div className="bg-white shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-[#1a1a1a] text-white">
            <h2 className="text-lg font-black uppercase tracking-widest">Recent Transactions</h2>
            <TrendingUp className="w-5 h-5 text-gray-400" />
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="p-4 text-[10px] font-black text-gray-500 uppercase tracking-widest">Order ID</th>
                  <th className="p-4 text-[10px] font-black text-gray-500 uppercase tracking-widest">Date</th>
                  <th className="p-4 text-[10px] font-black text-gray-500 uppercase tracking-widest">Customer</th>
                  <th className="p-4 text-[10px] font-black text-gray-500 uppercase tracking-widest">Amount</th>
                  <th className="p-4 text-[10px] font-black text-gray-500 uppercase tracking-widest">Status</th>
                </tr>
              </thead>
              <tbody>
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-gray-400 font-bold uppercase text-sm">
                      No orders found in the database.
                    </td>
                  </tr>
                ) : (
                  orders.map((order) => (
                    <tr key={order.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                      <td className="p-4 text-xs font-bold text-gray-500">#{order.id.substring(0, 8)}</td>
                      <td className="p-4 text-xs text-gray-600 font-medium">
                        {new Date(order.created_at).toLocaleDateString("en-IN", {
                          day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
                        })}
                      </td>
                      <td className="p-4">
                        <p className="text-sm font-black text-[#1a1a1a]">
                          {order.delivery_address?.match(/Customer:\s*([^|]+)/)?.[1]?.trim() || "Customer"}
                        </p>
                        <p className="text-[10px] text-gray-400">
                          {order.delivery_address?.startsWith("IN-STORE:") ? "Walk-in Purchase" : "Website Order"}
                        </p>
                      </td>
                      <td className="p-4 text-sm font-black text-[#0050d1]">₹{order.total_amount?.toLocaleString("en-IN")}</td>
                      <td className="p-4">
                        <span className="bg-green-100 text-green-700 text-[10px] font-black px-2 py-1 uppercase tracking-widest rounded-sm">
                          Completed
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}
