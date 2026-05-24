"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  Mail,
  ShieldCheck,
  LogOut,
  Package,
  Clock,
  ChevronRight,
} from "lucide-react";

export default function ProfilePage() {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    const checkUser = async () => {
      if (!supabase) {
        setLoading(false);
        router.push("/login");
        return;
      }

      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (user) {
          setUser(user);
          const { data: profileData } = await supabase
            .from("customers")
            .select("*")
            .eq("id", user.id)
            .single();
          setProfile(profileData);

          // Load real orders from Supabase
          const { data: ordersData } = await supabase
            .from("orders")
            .select("*, order_items(*)")
            .eq("customer_id", user.id)
            .order("created_at", { ascending: false });

          // Fetch all products to map names
          const { data: productsData } = await supabase
            .from("products")
            .select("id, name");
            
          const productMap: Record<string, string> = {};
          if (productsData) {
            productsData.forEach(p => {
              productMap[p.id] = p.name;
            });
          }

          // Map to match the existing UI state format roughly
          const formattedOrders = (ordersData || []).map((o) => ({
            orderId: o.id.substring(0, 8),
            items: o.order_items.map((i: any) => {
              const productName = productMap[i.product_id] || `Item ${i.product_id.substring(0, 8)}`;
              let img = "/ease-1000.png"; // Default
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
            userEmail: user.email,
          }));
          setOrders(formattedOrders);
        } else {
          router.push("/login");
        }
      } catch (err) {
        console.error(err);
        router.push("/login");
      }
      setLoading(false);
    };

    checkUser();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  const handleLogout = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    router.push("/");
    router.refresh();
  };

  if (loading)
    return (
      <div className="min-h-screen flex justify-center items-center">
        Loading...
      </div>
    );
  if (!user) return null;

  return (
    <div className="min-h-screen bg-[#f9f9f9] py-16 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-10">
          <h1 className="text-4xl font-black text-[#1a1a1a] tracking-tighter uppercase italic">
            My Account
          </h1>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-gray-400 hover:text-red-600 font-black uppercase text-xs tracking-widest transition-colors"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Profile Sidebar */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white border border-gray-200 p-8 shadow-sm">
              <div className="w-20 h-20 bg-[#0050d1] flex items-center justify-center text-white text-3xl font-black mb-6">
                {(profile?.full_name || user.email).charAt(0).toUpperCase()}
              </div>
              <h2 className="text-xl font-black text-[#1a1a1a] uppercase mb-1">
                {profile?.full_name || "New Customer"}
              </h2>
              <p className="text-gray-400 text-xs font-bold truncate mb-6">
                {user.email}
              </p>

              <div className="space-y-4 pt-6 border-t border-gray-100">
                <div className="flex items-center gap-3 text-gray-500">
                  <Mail className="w-4 h-4" />
                  <span className="text-xs font-bold uppercase">
                    {user.email}
                  </span>
                </div>
                {profile?.phone && (
                  <div className="flex items-center gap-3 text-gray-500">
                    <ShieldCheck className="w-4 h-4" />
                    <span className="text-xs font-bold uppercase">
                      {profile.phone}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white border border-gray-200 p-8 shadow-sm">
              <h3 className="text-lg font-black uppercase tracking-widest mb-8 flex items-center gap-3">
                <Package className="w-5 h-5 text-[#0050d1]" /> Recent Orders
              </h3>

              <div className="space-y-4">
                {orders.length === 0 ? (
                  <div className="p-12 text-center text-gray-400 border-2 border-dashed border-gray-100 font-bold uppercase tracking-widest text-xs">
                    You haven't placed any orders yet
                  </div>
                ) : (
                  orders.map((order, idx) => (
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
                  ))
                )}
              </div>
            </div>

            <div className="bg-white border border-gray-200 p-8 shadow-sm">
              <h3 className="text-lg font-black uppercase tracking-widest mb-8">
                Shipping Address
              </h3>
              <p className="text-sm text-gray-500 font-medium leading-relaxed">
                {profile?.address ||
                  "No address saved yet. Update your profile to add a shipping address."}
              </p>
              <button className="mt-6 text-[#0050d1] font-black uppercase text-[10px] tracking-widest hover:underline">
                Edit Address
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
