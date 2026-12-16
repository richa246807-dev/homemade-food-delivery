
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import {
  Users,
  ChefHat,
  Store,
  Package,
  TrendingUp,
  IndianRupee,
} from "lucide-react";
import { useEffect, useState } from "react";

import {
  collection,
  getDocs,
  updateDoc,
  doc,
  getDoc,
  addDoc,
  serverTimestamp,
} from "firebase/firestore";

import { onAuthStateChanged } from "firebase/auth";
import { auth, db } from "@/lib/firebase";

export const Route = createFileRoute("/admin")({
  component: Admin,
});

function Admin() {
  const navigate = useNavigate();

  // States
  const [authChecking, setAuthChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);

  const [deliveryPartners, setDeliveryPartners] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [usersCount, setUsersCount] = useState(0);
  const [chefsCount, setChefsCount] = useState(0);
  const [ordersCount, setOrdersCount] = useState(0);
  const [revenue, setRevenue] = useState(0);

  // 1. Check Admin Authorization
  useEffect(() => {
    let active = true;

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        if (active) {
          setAuthorized(false);
          setAuthChecking(false);
          navigate({ to: "/login", replace: true });
        }
        return;
      }

      try {
        const snap = await getDoc(doc(db, "users", user.uid));

        if (!active) return;

        if (!snap.exists()) {
          setAuthorized(false);
          navigate({ to: "/", replace: true });
          return;
        }

        const data = snap.data();

        if (data.role !== "admin") {
          setAuthorized(false);
          alert("Access Denied");
          navigate({ to: "/", replace: true });
          return;
        }

        // Admin verified successfully
        setAuthorized(true);
      } catch (error) {
        console.error("Admin authentication error:", error);

        if (active) {
          setAuthorized(false);
          navigate({ to: "/", replace: true });
        }
      } finally {
        if (active) {
          setAuthChecking(false);
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [navigate]);

  // 2. Fetch Orders
  const fetchOrders = async () => {
    try {
      const snapshot = await getDocs(collection(db, "orders"));

      const data = snapshot.docs.map((orderDoc) => ({
        id: orderDoc.id,
        ...orderDoc.data(),
      }));

      setOrders(data);
    } catch (error) {
      console.error("Fetch orders error:", error);
    }
  };

  // 3. Fetch Delivery Partners
  const fetchDeliveryPartners = async () => {
    try {
      const snap = await getDocs(collection(db, "deliveryPartners"));

      const data = snap.docs.map((partnerDoc) => ({
        id: partnerDoc.id,
        ...partnerDoc.data(),
      }));

      setDeliveryPartners(data);
    } catch (error) {
      console.error("Fetch delivery partners error:", error);
    }
  };

  // 4. Fetch Dashboard Stats
  const fetchStats = async () => {
    try {
      const usersSnap = await getDocs(collection(db, "users"));
      setUsersCount(usersSnap.size);

      const chefsSnap = await getDocs(collection(db, "chefs"));
      setChefsCount(chefsSnap.size);

      const ordersSnap = await getDocs(collection(db, "orders"));
      setOrdersCount(ordersSnap.size);

      let totalRevenue = 0;

      ordersSnap.docs.forEach((orderDoc) => {
        totalRevenue += Number(orderDoc.data().totalAmount) || 0;
      });

      setRevenue(totalRevenue);
    } catch (error) {
      console.error("Fetch stats error:", error);
    }
  };

  // 5. Load Orders ONLY after authorization
  useEffect(() => {
    if (!authorized) return;

    fetchOrders();
  }, [authorized]);

  // 6. Load Delivery Partners ONLY after authorization
  useEffect(() => {
    if (!authorized) return;

    fetchDeliveryPartners();
  }, [authorized]);

  // 7. Load Stats ONLY after authorization
  useEffect(() => {
    if (!authorized) return;

    fetchStats();
  }, [authorized]);

  // 8. Assign Delivery Partner
  const assignDelivery = async (
    orderId: string,
    deliveryId: string
  ) => {
    try {
      await updateDoc(doc(db, "orders", orderId), {
        deliveryPartnerId: deliveryId,
        status: "Out for Delivery",
      });

      await fetchOrders();
    } catch (error) {
      console.error("Assign delivery error:", error);
      alert("Could not assign delivery partner.");
    }
  };

  // 9. Update Order Status
  const updateStatus = async (
    orderId: string,
    status: string
  ) => {
    try {
      const order = orders.find((o) => o.id === orderId);

      if (!order) {
        alert("Order not found");
        return;
      }

      await updateDoc(doc(db, "orders", orderId), {
        status,
      });

      await addDoc(collection(db, "notifications"), {
        userId: order.userId,
        title: "Order Update",
        message: `Your order is now ${status}`,
        createdAt: serverTimestamp(),
        read: false,
      });

      await fetchOrders();
    } catch (error) {
      console.error("Update status error:", error);
      alert("Could not update order status.");
    }
  };

  // 10. Authorization Loading Screen
  if (authChecking) {
    return <div className="p-6">Checking authorization...</div>;
  }

  // 11. Do not show dashboard if unauthorized
  if (!authorized) {
    return null;
  }

  // 12. Admin Dashboard UI
  return (
    <div className="phone-frame flex flex-col bg-background">
      <TopBar title="Admin Dashboard" back={false} />

      <div className="px-4 pt-3 pb-6 space-y-4">

        {/* GMV */}
        <div
          className="rounded-2xl p-4 text-white shadow-[var(--shadow-glow)]"
          style={{
            background:
              "linear-gradient(135deg, oklch(0.3 0.05 270), oklch(0.45 0.12 280))",
          }}
        >
          <div className="text-[11px] uppercase opacity-80 font-bold flex items-center gap-1.5">
            <IndianRupee className="h-3.5 w-3.5" />
            Today's GMV
          </div>

          <div className="text-3xl font-extrabold mt-1">
            ₹4,82,340
          </div>

          <div className="text-xs flex items-center gap-1 opacity-90">
            <TrendingUp className="h-3 w-3" />
            +14.2% vs yesterday
          </div>
        </div>

        {/* Dashboard Stats */}
        <div className="grid grid-cols-2 gap-3">
          {[
            { i: Users, t: "Users", v: usersCount, c: "Registered" },
            { i: ChefHat, t: "Home Chefs", v: chefsCount, c: "Active" },
            { i: Store, t: "Restaurants", v: 0, c: "Active" },
            { i: Package, t: "Orders", v: ordersCount, c: "Total" },
            { i: IndianRupee, t: "Revenue", v: `₹${revenue}`, c: "Lifetime" },
          ].map((s) => {
            const Icon = s.i;

            return (
              <Link
                key={s.t}
                to="/admin"
                className="rounded-2xl bg-card border border-border p-3"
              >
                <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                  <Icon className="h-4.5 w-4.5" />
                </div>

                <div className="mt-2 text-[11px] font-semibold uppercase text-muted-foreground">
                  {s.t}
                </div>

                <div className="text-xl font-extrabold">{s.v}</div>

                <div className="text-[11px] text-success font-semibold">
                  {s.c}
                </div>
              </Link>
            );
          })}
        </div>

        {/* Revenue Chart */}
        <section>
          <h3 className="text-sm font-bold mb-2">
            Revenue last 7 days
          </h3>

          <div className="rounded-2xl bg-card border border-border p-4">
            <div className="flex h-28 items-end justify-between gap-2">
              {[55, 72, 60, 88, 65, 95, 78].map((v, i) => (
                <div
                  key={i}
                  className="flex-1 flex flex-col items-center gap-1"
                >
                  <div
                    className="w-full rounded-md"
                    style={{
                      height: `${v}%`,
                      background:
                        i === 5
                          ? "var(--primary)"
                          : "oklch(0.78 0.18 55)",
                    }}
                  />

                  <span className="text-[10px] text-muted-foreground">
                    {["M", "T", "W", "T", "F", "S", "S"][i]}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Pending Approvals */}
        <section>
          <h3 className="text-sm font-bold mb-2">
            Pending approvals
          </h3>

          <div className="space-y-2">
            {[
              {
                n: "Meera Singh",
                t: "Home Chef · KYC pending",
                c: "bg-warning text-warning-foreground",
              },
              {
                n: "Spice Garden",
                t: "Restaurant · New listing",
                c: "bg-primary text-primary-foreground",
              },
              {
                n: "Karan B.",
                t: "Delivery Partner · Vehicle docs",
                c: "bg-success text-success-foreground",
              },
            ].map((x) => (
              <div
                key={x.n}
                className="flex items-center gap-3 rounded-xl bg-card border border-border p-3"
              >
                <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center font-bold text-xs">
                  {x.n.split(" ").map((s) => s[0]).join("")}
                </div>

                <div className="flex-1">
                  <div className="text-sm font-semibold">{x.n}</div>
                  <div className="text-[11px] text-muted-foreground">
                    {x.t}
                  </div>
                </div>

                <button
                  className={`rounded-full px-3 py-1 text-[11px] font-bold ${x.c}`}
                >
                  REVIEW
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Live Orders */}
        <section>
          <h3 className="text-sm font-bold mb-2">
            Live Orders
          </h3>

          <div className="space-y-3">
            {orders.map((order) => (
              <div
                key={order.id}
                className="rounded-xl bg-card border border-border p-3"
              >
                <div className="font-semibold">
                  {order.items?.[0]?.name}
                </div>

                <div className="text-xs text-muted-foreground">
                  ₹{order.totalAmount}
                </div>

                <div className="text-xs font-bold mt-1">
                  Status: {order.status}
                </div>

                <select
                  className="border rounded p-1 text-xs mt-2"
                  defaultValue=""
                  onChange={(e) =>
                    assignDelivery(order.id, e.target.value)
                  }
                >
                  <option value="">
                    Assign Delivery Partner
                  </option>

                  {deliveryPartners.map((dp) => (
                    <option key={dp.id} value={dp.id}>
                      {dp.name}
                    </option>
                  ))}
                </select>

                <div className="flex gap-2 mt-3">
                  <button
                    onClick={() =>
                      updateStatus(order.id, "Preparing")
                    }
                    className="px-3 py-1 rounded bg-yellow-500 text-white text-xs"
                  >
                    Preparing
                  </button>

                  <button
                    onClick={() =>
                      updateStatus(order.id, "Out for Delivery")
                    }
                    className="px-3 py-1 rounded bg-blue-500 text-white text-xs"
                  >
                    Dispatch
                  </button>

                  <button
                    onClick={() =>
                      updateStatus(order.id, "Delivered")
                    }
                    className="px-3 py-1 rounded bg-green-600 text-white text-xs"
                  >
                    Delivered
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Admin Navigation */}
        <section className="grid grid-cols-2 gap-3">
          <Link
            to="/admin-users"
            className="h-12 rounded-xl bg-card border border-border text-sm font-semibold flex items-center justify-center"
          >
            Manage Users
          </Link>

          <Link
            to="/admin-orders"
            className="h-12 rounded-xl bg-card border border-border text-sm font-semibold flex items-center justify-center"
          >
            Manage Orders
          </Link>

          <Link
            to="/admin-chefs"
            className="h-12 rounded-xl bg-card border border-border text-sm font-semibold flex items-center justify-center"
          >
            Manage Chefs
          </Link>

          <Link
            to="/admin-restaurants"
            className="h-12 rounded-xl bg-card border border-border text-sm font-semibold flex items-center justify-center"
          >
            Manage Restaurants
          </Link>

          <Link
            to="/admin-reports"
            className="h-12 rounded-xl bg-card border border-border text-sm font-semibold flex items-center justify-center"
          >
            Revenue Reports
          </Link>

          <Link
            to="/admin-coupons"
            className="h-12 rounded-xl bg-card border border-border text-sm font-semibold flex items-center justify-center"
          >
            Coupons
          </Link>

          <Link
            to="/admin-settings"
            className="h-12 rounded-xl bg-card border border-border text-sm font-semibold flex items-center justify-center"
          >
            Settings
          </Link>
        </section>

      </div>
    </div>
  );
}
