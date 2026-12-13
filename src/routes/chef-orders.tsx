import { createFileRoute } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import { useEffect, useState } from "react";
import {
  collection,
  getDocs,
  doc,
  updateDoc,
  query,
  where,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { useNavigate } from "@tanstack/react-router";


console.log("CHEF ORDERS FILE LOADED");
export const Route = createFileRoute("/chef-orders")({ component: ChefOrders });

const tone: Record<string, string> = {
  Pending: "bg-yellow-500 text-white",
  Accepted: "bg-green-500 text-white",
  Preparing: "bg-blue-500 text-white",
   Ready: "bg-purple-500 text-white",
  Delivered: "bg-gray-500 text-white",
};



function ChefOrders() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<any[]>([]);
  const [activeFilter, setActiveFilter] = useState("All");


  const pendingOrders = orders.filter(
    (o) => o.status === "Pending"
  );

  const preparingOrders = orders.filter(
    (o) => o.status === "Preparing"
  );

  const readyOrders = orders.filter(
    (o) => o.status === "Ready"
  );

  const deliveredOrders = orders.filter(
    (o) => o.status === "Delivered"
  );


  const fetchOrders = async (uid: string) => {
    try {
      const q = query(
        collection(db, "orders"),
        where("chefId", "==", uid)
      );
  
      const snapshot = await getDocs(q);
  
      console.log("Orders Found:", snapshot.size);
  
      const data = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
  
      console.log("Orders Data:", data);
      data.sort(
        (a: any, b: any) =>
          (b.createdAt?.seconds || 0) -
          (a.createdAt?.seconds || 0)
      );
      setOrders(data);
    } catch (error) {
      console.error("Fetch Orders Error:", error);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        console.log("Logged in UID:", user.uid);
        fetchOrders(user.uid);
      } else {
        console.log("No user logged in");
      }
    });
  
    return () => unsubscribe();
  }, []);


  const updateStatus = async (
    orderId: string,
    status: string
  ) => {
    try{
    await updateDoc(
      doc(db, "orders", orderId),
      { status }
    );
  
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId
          ? { ...order, status }
          : order
      )
    );
  } catch (error) {
    console.error(error);
  }
};

const filteredOrders =
  activeFilter === "All"
    ? orders
    : orders.filter(
        (o) => o.status === activeFilter
      );

  return (
    <div className="phone-frame flex flex-col bg-background">
      <TopBar title="Manage Orders" />
      <div className="px-4 pt-3 pb-2 flex gap-2 overflow-x-auto scroll-x">
      {[
  {
    label: `All (${orders.length})`,
    value: "All",
  },
  {
    label: `Pending (${pendingOrders.length})`,
    value: "Pending",
  },
  {
    label: `Preparing (${preparingOrders.length})`,
    value: "Preparing",
  },
  {
    label: `Ready (${readyOrders.length})`,
    value: "Ready",
  },
  {
    label: `Delivered (${deliveredOrders.length})`,
    value: "Delivered",
  },
].map((tab) => (
  <button
    key={tab.value}
    onClick={() =>
      setActiveFilter(tab.value)
    }
    className={`whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold ${
      activeFilter === tab.value
        ? "border-primary bg-primary text-primary-foreground"
        : "border-border bg-card"
    }`}
  >
    {tab.label}
  </button>
))}
    </div>      
      <div className="px-4 pt-3 space-y-2 pb-6">
      {filteredOrders.length === 0 && (
  <div className="rounded-xl border border-border p-6 text-center text-sm text-muted-foreground">
    No Orders Found
  </div>
)}
      {filteredOrders.map((order) => (
  <div
    key={order.id}
    onClick={() =>
      navigate({
        to: "/chef-order/$id",
        params: { id: order.id },
      })
    }
    className="rounded-2xl bg-card border border-border p-3 cursor-pointer"
  >

<div className="flex items-start justify-between">
  <div>
    <div className="text-sm font-bold">
      #{order.orderNumber?.slice(-8) || order.id.slice(0, 8)}
    </div>

    <div className="text-xs font-medium">
      👤 {order.customerName || "Customer"}
    </div>

    <div className="text-[10px] text-muted-foreground">
      📞 {order.customerPhone}
    </div>

    <div className="text-[11px] text-muted-foreground mt-1">
      {order.items?.map((item: any) => (
        <div key={item.name}>
          {item.name} × {item.qty}
        </div>
      ))}
    </div>

    <div className="text-sm font-semibold mt-1">
      ₹{order.totalAmount}
    </div>
  </div>

  <span
    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
      tone[order.status] || "bg-gray-200"
    }`}
  >
    {order.status}
  </span>
</div>
            
          
{order.status !== "Delivered" && (
  <button
  onClick={(e) => {
    e.stopPropagation();

    updateStatus(
      order.id,
      order.status === "Pending"
        ? "Accepted"
        : order.status === "Accepted"
        ? "Preparing"
        : order.status === "Preparing"
        ? "Ready"
        : "Delivered"
    );
  }}
 className="mt-2 px-3 py-1 rounded bg-green-500 text-white text-xs"
  >
    {order.status === "Pending"
      ? "Accept Order"
      : order.status === "Accepted"
      ? "Start Cooking"
      : order.status === "Preparing"
      ? "Mark Ready"
      : order.status === "Ready"
      ? "Mark Delivered"
      : "Completed"}
  </button>
)}
</div>
      ))}
      </div>
</div>
)}
