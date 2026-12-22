import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import {
  Users,
  ChefHat,
  Package,
  IndianRupee,
  Bike,
  Check,
  X,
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

import { onAuthStateChanged,signOut } from "firebase/auth";
import { auth, db } from "@/lib/firebase";

interface Order {
  id: string;
  status?: string;
  totalAmount?: number;
  deliveryPartnerId?: string;
  userId?: string;
  items?: {
    name?: string;
    [key: string]: any;
  }[];
  [key: string]: any;
}

interface DeliveryPartner {
  id: string;
  name?: string;
  displayName?: string;
  [key: string]: any;
}

interface Application {
  id: string;
  fullName?: string;
  email?: string;
  phone?: string;
  address?: string;
  kitchenName?: string;
  foodCategory?: string;
  vehicleType?: string;
  vehicleNumber?: string;
  licenseNumber?: string;
  experience?: string;
  fssaiNumber?: string;
  status?: string;
  rejectionReason?: string;
}


export const Route = createFileRoute("/admin")({
  component: Admin,
});

function Admin() {
  const navigate = useNavigate();

  // States
  const [authChecking, setAuthChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);

  const [deliveryPartners, setDeliveryPartners] = useState<
    DeliveryPartner[]
  >([]);

  const [orders, setOrders] = useState<Order[]>([]);
  const [usersCount, setUsersCount] = useState(0);
  const [chefsCount, setChefsCount] = useState(0);
  const [ordersCount, setOrdersCount] = useState(0);
  const [revenue, setRevenue] = useState(0);
  const [chefApplications, setChefApplications] =
  useState<Application[]>([]);

const [deliveryApplications, setDeliveryApplications] =
  useState<Application[]>([]);

  // 1. Check Admin Authorization
  
  useEffect(() => {
    let active = true;
  
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        if (active) {
          setAuthorized(false);
          setAuthChecking(false);
          navigate({ to: "/admin-login", replace: true });
        }
        return;
      }
  
      try {
        const snap = await getDoc(doc(db, "users", user.uid));
  
        if (!active) return;
  
        if (!snap.exists() || snap.data().role !== "admin") {
          setAuthorized(false);
          alert("Access Denied. Admin only.");
  
          await signOut(auth);
  
          if (active) {
            navigate({ to: "/admin-login", replace: true });
          }
          return;
        }
  
        setAuthorized(true);
      } catch (error) {
        console.error("Admin authentication error:", error);
  
        if (active) {
          setAuthorized(false);
          navigate({ to: "/admin-login", replace: true });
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

  
const handleLogout = async () => {
  try {
    await signOut(auth);
    navigate({ to: "/admin-login", replace: true });
  } catch (error) {
    console.error("Admin logout error:", error);
    alert("Unable to logout. Please try again.");
  }
};


  // 2. Fetch Orders
  const fetchOrders = async () => {
    try {
      const snapshot = await getDocs(collection(db, "orders"));

      const ordersData: Order[] = snapshot.docs.map((orderDoc) => ({
        id: orderDoc.id,
        ...orderDoc.data(),
      }));

      setOrders(ordersData);
    } catch (error) {
      console.error("Fetch orders error:", error);
    }
  };

  // 3. Fetch Delivery Partners
  const fetchDeliveryPartners = async () => {
    try {
      // Actual Firestore collection name is deliveryPartner
      const snap = await getDocs(collection(db, "deliveryPartner"));

      const partnersData: DeliveryPartner[] = snap.docs.map(
        (partnerDoc) => ({
          id: partnerDoc.id,
          ...partnerDoc.data(),
        })
      );

      setDeliveryPartners(partnersData);
    } catch (error) {
      console.error("Fetch delivery partners error:", error);
    }
  };

  // Fetch Chef Applications
const fetchChefApplications = async () => {
  try {
    const snap = await getDocs(
      collection(db, "chefApplications")
    );

    setChefApplications(
      snap.docs.map((applicationDoc) => ({
        id: applicationDoc.id,
        ...applicationDoc.data(),
      })) as Application[]
    );
  } catch (error) {
    console.error("Fetch chef applications error:", error);
  }
};

// Fetch Delivery Applications
const fetchDeliveryApplications = async () => {
  try {
    const snap = await getDocs(
      collection(db, "deliveryApplications")
    );

    setDeliveryApplications(
      snap.docs.map((applicationDoc) => ({
        id: applicationDoc.id,
        ...applicationDoc.data(),
      })) as Application[]
    );
  } catch (error) {
    console.error("Fetch delivery applications error:", error);
  }
};

// Approve or Reject Application
const updateApplication = async (
  collectionName: string,
  applicationId: string,
  status: "approved" | "rejected"
) => {
  try {
    let rejectionReason = "";

    if (status === "rejected") {
      const reason = window.prompt("Enter rejection reason:");

      if (reason === null) return;

      rejectionReason = reason.trim();

      if (!rejectionReason) {
        alert("Please enter a rejection reason.");
        return;
      }
    }

    await updateDoc(
      doc(db, collectionName, applicationId),
      {
        status,
        rejectionReason:
          status === "rejected" ? rejectionReason : "",
        reviewedAt: serverTimestamp(),
      }
    );

    await Promise.all([
      fetchChefApplications(),
      fetchDeliveryApplications(),
    ]);

    alert(
      status === "approved"
        ? "Application approved."
        : "Application rejected."
    );
  } catch (error) {
    console.error("Application update error:", error);
    alert("Unable to update application.");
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
        const orderData = orderDoc.data() as Order;
        totalRevenue += Number(orderData.totalAmount) || 0;
      });

      setRevenue(totalRevenue);
    } catch (error) {
      console.error("Fetch stats error:", error);
    }
  };

  // 5. Load Data ONLY after authorization
  useEffect(() => {
    if (!authorized) return;

    fetchOrders();
    fetchDeliveryPartners();
    fetchStats();
    fetchChefApplications();
    fetchDeliveryApplications();
  }, [authorized]);

  // 6. Assign Delivery Partner
  const assignDelivery = async (
    orderId: string,
    deliveryId: string
  ) => {
    if (!deliveryId) return;

    try {
      await updateDoc(doc(db, "orders", orderId), {
        deliveryPartnerId: deliveryId,
        status: "Out for Delivery",
      });

      await fetchOrders();

      alert("Delivery partner assigned successfully.");
    } catch (error) {
      console.error("Assign delivery error:", error);
      alert("Could not assign delivery partner.");
    }
  };

  // 7. Update Order Status
  const updateStatus = async (
    orderId: string,
    status: string
  ) => {
    try {
      const order = orders.find((o) => o.id === orderId);

      if (!order) {
        alert("Order not found.");
        return;
      }

      await updateDoc(doc(db, "orders", orderId), {
        status,
      });

      // Create customer notification only when userId exists
      if (order.userId) {
        await addDoc(collection(db, "notifications"), {
          userId: order.userId,
          title: "Order Update",
          message: `Your order is now ${status}`,
          createdAt: serverTimestamp(),
          read: false,
        });
      }

      await fetchOrders();

      alert("Order status updated successfully.");
    } catch (error) {
      console.error("Update status error:", error);
      alert("Could not update order status.");
    }
  };

  // 8. Authorization Loading Screen
  if (authChecking) {
    return <div className="p-6">Checking authorization...</div>;
  }

  // 9. Do not show dashboard if unauthorized
  if (!authorized) {
    return null;
  }

  // 10. Admin Dashboard UI
  return (
    <div className="phone-frame flex flex-col bg-background">
     <TopBar title="Admin Dashboard" back={false} />

<div className="flex justify-end px-4 pt-3">
  <button
    onClick={handleLogout}
    className="rounded-lg bg-red-500 px-4 py-2 text-sm font-semibold text-white hover:bg-red-600"
  >
    Logout
  </button>
</div>

      <div className="px-4 pt-3 pb-6 space-y-4">

        {/* Revenue */}
        <div
          className="rounded-2xl p-4 text-white shadow-[var(--shadow-glow)]"
          style={{
            background:
              "linear-gradient(135deg, oklch(0.3 0.05 270), oklch(0.45 0.12 280))",
          }}
        >
          <div className="text-[11px] uppercase opacity-80 font-bold flex items-center gap-1.5">
            <IndianRupee className="h-3.5 w-3.5" />
            Lifetime Revenue
          </div>

          <div className="text-3xl font-extrabold mt-1">
            ₹{revenue.toLocaleString("en-IN")}
          </div>

          <div className="text-xs opacity-90 mt-1">
            Calculated from orders totalAmount
          </div>
        </div>

        {/* Dashboard Stats */}
        <div className="grid grid-cols-2 gap-3">
          {[
            {
              i: Users,
              t: "Users",
              v: usersCount,
              c: "Registered",
            },
            {
              i: ChefHat,
              t: "Home Chefs",
              v: chefsCount,
              c: "Total",
            },
            {
              i: Package,
              t: "Orders",
              v: ordersCount,
              c: "Total",
            },
            {
              i: IndianRupee,
              t: "Revenue",
              v: `₹${revenue.toLocaleString("en-IN")}`,
              c: "Lifetime",
            },
          ].map((s) => {
            const Icon = s.i;

            return (
              <div
                key={s.t}
                className="rounded-2xl bg-card border border-border p-3"
              >
                <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                  <Icon className="h-4.5 w-4.5" />
                </div>

                <div className="mt-2 text-[11px] font-semibold uppercase text-muted-foreground">
                  {s.t}
                </div>

                <div className="text-xl font-extrabold">
                  {s.v}
                </div>

                <div className="text-[11px] text-muted-foreground font-semibold">
                  {s.c}
                </div>
              </div>
            );
          })}
        </div>

        {/* Live Orders */}
        <section>
          <h3 className="text-sm font-bold mb-2">
            Live Orders
          </h3>

          <div className="space-y-3">
            {orders.length === 0 ? (
              <div className="rounded-xl bg-card border border-border p-4 text-sm text-muted-foreground">
                No orders found.
              </div>
            ) : (
              orders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-xl bg-card border border-border p-3"
                >
                  <div className="font-semibold">
                    {order.items?.[0]?.name || "Food Order"}
                  </div>

                  <div className="text-xs text-muted-foreground mt-1">
                    Order ID: {order.id}
                  </div>

                  <div className="text-xs text-muted-foreground mt-1">
                    Amount: ₹{Number(order.totalAmount) || 0}
                  </div>

                  <div className="text-xs font-bold mt-2">
                    Status: {order.status || "Pending"}
                  </div>

                  {/* Assign Delivery Partner */}
                  <select
                    className="w-full border border-border rounded-lg p-2 text-xs mt-3 bg-background"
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
                        {dp.displayName || dp.name || dp.id}
                      </option>
                    ))}
                  </select>

                  {/* Update Order Status */}
                  <div className="flex flex-wrap gap-2 mt-3">
                    <button
                      onClick={() =>
                        updateStatus(order.id, "Preparing")
                      }
                      className="px-3 py-1.5 rounded-lg bg-yellow-500 text-white text-xs"
                    >
                      Preparing
                    </button>

                    <button
                      onClick={() =>
                        updateStatus(order.id, "Out for Delivery")
                      }
                      className="px-3 py-1.5 rounded-lg bg-blue-500 text-white text-xs"
                    >
                      Dispatch
                    </button>

                    <button
                      onClick={() =>
                        updateStatus(order.id, "Delivered")
                      }
                      className="px-3 py-1.5 rounded-lg bg-green-600 text-white text-xs"
                    >
                      Delivered
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Application Management */}
<section className="space-y-4">
  <h3 className="text-sm font-bold">
    Application Management
  </h3>

  {/* Chef Applications */}
  <div className="rounded-xl border border-border bg-card p-3">
    <div className="mb-3 flex items-center justify-between">
      <h4 className="flex items-center gap-2 font-bold">
        <ChefHat className="h-4 w-4" />
        Chef Applications
      </h4>

      <span className="text-xs text-muted-foreground">
        {chefApplications.filter(
          (a) => a.status === "pending"
        ).length} Pending
      </span>
    </div>

    {chefApplications.length === 0 ? (
      <p className="text-sm text-muted-foreground">
        No chef applications found.
      </p>
    ) : (
      chefApplications.map((application) => (
        <div
          key={application.id}
          className="mb-3 rounded-lg border border-border p-3"
        >
          <p className="font-semibold">
            {application.fullName}
          </p>

          <p className="text-xs text-muted-foreground">
            {application.email} · {application.phone}
          </p>

          <p className="mt-1 text-xs">
            Kitchen: {application.kitchenName}
          </p>

          <p className="text-xs">
            Category: {application.foodCategory}
          </p>

          <p className="text-xs">
            Address: {application.address}
          </p>

          <p className="mt-2 text-xs font-bold">
            Status: {application.status || "Pending"}
          </p>

          {application.status === "pending" && (
            <div className="mt-3 flex gap-2">
              <button
                onClick={() =>
                  updateApplication(
                    "chefApplications",
                    application.id,
                    "approved"
                  )
                }
                className="flex items-center gap-1 rounded-lg bg-green-600 px-3 py-2 text-xs text-white"
              >
                <Check className="h-3 w-3" />
                Approve
              </button>

              <button
                onClick={() =>
                  updateApplication(
                    "chefApplications",
                    application.id,
                    "rejected"
                  )
                }
                className="flex items-center gap-1 rounded-lg bg-red-600 px-3 py-2 text-xs text-white"
              >
                <X className="h-3 w-3" />
                Reject
              </button>
            </div>
          )}

          {application.status === "rejected" && (
            <p className="mt-2 text-xs text-red-500">
              Reason: {application.rejectionReason}
            </p>
          )}
        </div>
      ))
    )}
  </div>

  {/* Delivery Applications */}
  <div className="rounded-xl border border-border bg-card p-3">
    <div className="mb-3 flex items-center justify-between">
      <h4 className="flex items-center gap-2 font-bold">
        <Bike className="h-4 w-4" />
        Delivery Applications
      </h4>

      <span className="text-xs text-muted-foreground">
        {deliveryApplications.filter(
          (a) => a.status === "pending"
        ).length} Pending
      </span>
    </div>

    {deliveryApplications.length === 0 ? (
      <p className="text-sm text-muted-foreground">
        No delivery applications found.
      </p>
    ) : (
      deliveryApplications.map((application) => (
        <div
          key={application.id}
          className="mb-3 rounded-lg border border-border p-3"
        >
          <p className="font-semibold">
            {application.fullName}
          </p>

          <p className="text-xs text-muted-foreground">
            {application.email} · {application.phone}
          </p>

          <p className="mt-1 text-xs">
            Vehicle: {application.vehicleType}
          </p>

          <p className="text-xs">
            Vehicle Number: {application.vehicleNumber}
          </p>

          <p className="text-xs">
            Licence: {application.licenseNumber}
          </p>

          <p className="text-xs">
            Address: {application.address}
          </p>

          <p className="mt-2 text-xs font-bold">
            Status: {application.status || "Pending"}
          </p>

          {application.status === "pending" && (
            <div className="mt-3 flex gap-2">
              <button
                onClick={() =>
                  updateApplication(
                    "deliveryApplications",
                    application.id,
                    "approved"
                  )
                }
                className="flex items-center gap-1 rounded-lg bg-green-600 px-3 py-2 text-xs text-white"
              >
                <Check className="h-3 w-3" />
                Approve
              </button>

              <button
                onClick={() =>
                  updateApplication(
                    "deliveryApplications",
                    application.id,
                    "rejected"
                  )
                }
                className="flex items-center gap-1 rounded-lg bg-red-600 px-3 py-2 text-xs text-white"
              >
                <X className="h-3 w-3" />
                Reject
              </button>
            </div>
          )}

          {application.status === "rejected" && (
            <p className="mt-2 text-xs text-red-500">
              Reason: {application.rejectionReason}
            </p>
          )}
        </div>
      ))
    )}
  </div>
</section>


        {/* Admin Navigation */}
        <section>
          <h3 className="text-sm font-bold mb-3">
            Admin Management
          </h3>

          <div className="grid grid-cols-2 gap-3">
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
          </div>
        </section>

      </div>
    </div>
  );
}
