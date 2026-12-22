import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import { Bike, Wallet, Star, MapPin, Clock, Navigation } from "lucide-react";
import { useEffect, useState } from "react";
import { auth, db } from "@/lib/firebase";

import { onAuthStateChanged,signOut } from "firebase/auth";

import {
  collection,
  query,
  where,
  onSnapshot,
  updateDoc,
  doc,
  getDoc,
  serverTimestamp,
} from "firebase/firestore";

export const Route = createFileRoute("/delivery")({ component: Delivery });

function Delivery() {
  const [deliveryPartner, setDeliveryPartner] = useState<any>(null);
  const [completedOrders, setCompletedOrders] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [isOnline, setIsOnline] = useState(true);
  const navigate = useNavigate();

  const [authChecking, setAuthChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  
useEffect(() => {
  let active = true;

  let unsubscribeOrders: (() => void) | undefined;
  let unsubscribeCompleted: (() => void) | undefined;

  const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
    unsubscribeOrders?.();
    unsubscribeCompleted?.();

    unsubscribeOrders = undefined;
    unsubscribeCompleted = undefined;

    setAuthorized(false);
    setDeliveryPartner(null);
    setOrders([]);
    setCompletedOrders([]);

    if (!user) {
      setAuthChecking(false);
      navigate({ to: "/delivery-login", replace: true });
      return;
    }

    try {
      // Step 1: Verify user role
      const userSnap = await getDoc(doc(db, "users", user.uid));

      if (!active) return;

      if (!userSnap.exists() || userSnap.data().role !== "delivery") {
        await signOut(auth);

        if (active) {
          setAuthChecking(false);
          navigate({ to: "/delivery-login", replace: true });
        }
        return;
      }

      
      // Step 2: Verify delivery profile
      const partnerSnap = await getDoc(
        doc(db, "deliveryPartner", user.uid)
      );
      
      if (!active) return;
      
      if (!partnerSnap.exists()) {
        await signOut(auth);
      
        if (active) {
          setAuthChecking(false);
          alert("Delivery partner profile not found.");
          navigate({ to: "/delivery-login", replace: true });
        }
        return;
      }
      
      const partnerData = partnerSnap.data();
      
      setDeliveryPartner(partnerData);
      setIsOnline(partnerData.isOnline ?? false);
      

      // Step 3: Fetch assigned active orders
      const activeQuery = query(
        collection(db, "orders"),
        where("deliveryPartnerId", "==", user.uid),
        where("status", "==", "Out for Delivery")
      );

      // Step 4: Fetch completed orders
      const completedQuery = query(
        collection(db, "orders"),
        where("deliveryPartnerId", "==", user.uid),
        where("status", "==", "Delivered")
      );

      unsubscribeOrders = onSnapshot(activeQuery, (snap) => {
        if (!active) return;

        setOrders(
          snap.docs.map((item) => ({
            id: item.id,
            ...item.data(),
          }))
        );
      });

      unsubscribeCompleted = onSnapshot(completedQuery, (snap) => {
        if (!active) return;

        setCompletedOrders(
          snap.docs.map((item) => ({
            id: item.id,
            ...item.data(),
          }))
        );
      });

      setAuthorized(true);

    } catch (error) {
      console.error("Delivery Dashboard Error:", error);

      if (active) {
        setAuthorized(false);
        setAuthChecking(false);
        alert("Unable to verify delivery account.");
        navigate({ to: "/delivery-login", replace: true });
      }

      return;
    }

    if (active) {
      setAuthChecking(false);
    }
  });

  return () => {
    active = false;
    unsubscribeAuth();
    unsubscribeOrders?.();
    unsubscribeCompleted?.();
  };
}, [navigate]);


  let total = 0;

completedOrders.forEach((order) => {
  total += 30; // ₹30 per delivery
});

let totalDistance = 0;

completedOrders.forEach((order) => {
  totalDistance += order.distance || 0;
});


const handleLogout = async () => {
  try {
    await signOut(auth);
    navigate({ to: "/delivery-login", replace: true });
  } catch (error) {
    console.error("Delivery logout error:", error);
    alert("Unable to logout.");
  }
};


const toggleOnlineStatus = async () => {
  const user = auth.currentUser;

  if (!user) {
    alert("Please login first");
    return;
  }

  const newStatus = !isOnline;

  try {
    await updateDoc(
      doc(db, "deliveryPartner", user.uid),
      {
        isOnline: newStatus,
      }
    );

    setIsOnline(newStatus);

    alert(newStatus ? "You are Online" : "You are Offline");

  } catch (error) {
    console.error("Online status update failed:", error);
    alert("Unable to update status");
  }
};


  const markDelivered = async (orderId: string) => {
    await updateDoc(
      doc(db, "orders", orderId),
      {
        status: "Delivered",
      }
    );
  
    setOrders((prev) =>
      prev.filter((o) => o.id !== orderId)
    );
  
    alert("Order Delivered");
  };

  if (authChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Checking delivery authorization...
      </div>
    );
  }
  
  if (!authorized) {
    return null;
  }

  return (
    <div className="phone-frame flex flex-col bg-background">
    <div className="flex justify-end px-4 pt-3">
  <button
    onClick={handleLogout}
    className="rounded-lg bg-red-500 px-4 py-2 text-sm font-semibold text-white"
  >
    Logout
  </button>
</div>
      <div className="px-4 pt-3 pb-2 flex items-center gap-3">
      <div className="h-12 w-12 rounded-full bg-primary/15 text-primary flex items-center justify-center font-bold">
  {deliveryPartner?.name
    ?.split(" ")
    .map((n: string) => n[0])
    .join("")
    .toUpperCase() || "DP"}
</div>
        <div className="flex-1">
        <div className="font-bold">
  {deliveryPartner?.name || "Delivery Partner"}
</div>
          <div className="text-[11px] text-muted-foreground flex items-center gap-1"><Star className="h-3 w-3 fill-warning text-warning" /> {completedOrders.length} deliveries</div>
        </div>

        <label
  onClick={toggleOnlineStatus}
  className="flex items-center gap-2 text-xs font-semibold cursor-pointer"
>
  <span className={isOnline ? "text-success" : "text-red-500"}>
    {isOnline ? "Online" : "Offline"}
  </span>

  <span
    className={`relative inline-flex h-5 w-9 items-center rounded-full ${
      isOnline ? "bg-success" : "bg-gray-400"
    }`}
  >
    <span
      className={`absolute h-4 w-4 rounded-full bg-white transition-all ${
        isOnline ? "right-0.5" : "left-0.5"
      }`}
    />
  </span>
</label>
      </div>

      <div className="px-4 pt-2">
        <div className="rounded-2xl p-4 text-white shadow-[var(--shadow-glow)]" style={{ background: "var(--gradient-fresh)" }}>
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase opacity-90"><Wallet className="h-3.5 w-3.5" /> Today's earnings</div>
          <div className="mt-1 text-3xl font-extrabold">₹{total}</div>
          <div className="mt-2 grid grid-cols-3 divide-x divide-white/30 text-center text-xs">
  <div>
    <b className="block text-base">
      {completedOrders.length}
    </b>
    Deliveries
  </div>

  <div>
    <b className="block text-base">
      {totalDistance.toFixed(1)} km
    </b>
    Distance
  </div>

  <div>
    <b className="block text-base">
      {isOnline ? "Online" : "Offline"}
    </b>
    Status
  </div>
</div>
</div>
  
</div>
      <div className="px-4 pt-4">
        <h3 className="text-sm font-bold mb-2 flex items-center gap-2"><Bike className="h-4 w-4 text-primary" /> New order assigned</h3>
        
        {orders.map((order: any) => (
  <div
    key={order.id}
    className="rounded-2xl bg-card border-2 border-primary p-4"
  >
    <div>
      Amount: ₹{order.totalAmount}
    </div>

    <div>
      Status: {order.status}
    </div>

    {order.items?.map((item: any, index: number) => (
      <div key={index}>
        {item.name} × {item.qty}
      </div>
    ))}

    <Link
      to="/delivery-navigation"
      
      className="mt-2 block w-full rounded-xl bg-blue-600 text-white p-2 text-center"
    >
      Navigate
    </Link>

    <button
      onClick={() => markDelivered(order.id)}
      className="mt-3 w-full rounded-xl bg-green-600 text-white p-2"
    >
      Delivered
    </button>
  </div>
))}
        </div>


     <div className="px-4 pt-4 pb-6">
        <h3 className="text-sm font-bold mb-2">Today's completed</h3>
        <div className="space-y-2">
        {completedOrders.map((order: any) => (
  <div
    key={order.id}
    className="flex items-center justify-between rounded-xl bg-card border border-border p-3"
  >
    <div className="text-sm">
      <div className="font-semibold">
        #{order.id.slice(0, 6)}
      </div>

      <div className="text-[11px] text-muted-foreground">
        ₹{order.totalAmount}
      </div>
    </div>

    <div className="text-sm font-bold text-success">
      +₹30
    </div>
  </div>
))}

<Link
  to="/delivery-history"
  className="mt-3 flex items-center justify-center rounded-xl bg-primary text-primary-foreground p-3 text-sm font-semibold"
>
  View Full History
</Link>

      </div>
    </div>
  </div>
);
}
