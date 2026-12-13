import { Outlet } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { createFileRoute, Link } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import chef from "@/assets/chef-priya.jpg";
import { TrendingUp, Package, Wallet, Plus, Calendar, Star } from "lucide-react";
import { deleteDoc, doc } from "firebase/firestore";
import { auth } from "@/lib/firebase";
import { query, where } from "firebase/firestore";
import { getDoc } from "firebase/firestore";
import { useNavigate } from "@tanstack/react-router";
import { onAuthStateChanged } from "firebase/auth";
import { updateDoc } from "firebase/firestore";

export const Route = createFileRoute("/chef-dashboard")({ component: ChefDash });

function ChefDash() {
  const navigate = useNavigate();
  const [avgRating, setAvgRating] = useState("0");
  const [reviewCount, setReviewCount] = useState(0);
  const [chefData, setChefData] = useState<any>(null);
  const [orderCount, setOrderCount] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);
  const [chefUid, setChefUid] =
  useState("");
  const [earnings, setEarnings] = useState(0);
  const [growth, setGrowth] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [liveOrders, setLiveOrders] =
  useState<any[]>([]);
  const [selectedOrder, setSelectedOrder] =
  useState<any>(null);

  const updateOrderStatus = async (
    orderId: string,
    status: string
  ) => {
    try {
      await updateDoc(
        doc(db, "orders", orderId),
        {
          status,
        }
      );
  
      setLiveOrders((prev) =>
        prev.map((order) =>
          order.id === orderId
            ? { ...order, status }
            : order
        )
      );
  
      alert(`Order ${status}`);
    } catch (error) {
      console.error(error);
    }
  };


  const handleDelete = async (dishId: string) => {
    try {
      await deleteDoc(doc(db, "dishes", dishId));
  
      alert("Dish deleted successfully");
  
      setMenuItems((prev) =>
        prev.filter((dish) => dish.id !== dishId)
      );
    } catch (error) {
      console.error(error);
      alert("Failed to delete dish");
    }
  };


  const toggleKitchenStatus = async () => {
    const user = auth.currentUser;
  
    if (!user) return;
  
    const newStatus = !isOpen;
    console.log("Saving:", newStatus);
    await updateDoc(
      doc(db, "chefs", user.uid),
      {
        isOpen: newStatus,
      }
    );
  
    setIsOpen(newStatus);
  };

  const [menuItems, setMenuItems] = useState<any[]>([]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      async (user) => {
        if (!user) return;
  
        const snap = await getDoc(
          doc(db, "chefs", user.uid)
        );
  
        const data = snap.data();
  
        console.log("Chef Data:", data);
  
        if (data?.isActive === false) {
          alert("Chef Account Disabled");
          navigate({ to: "/" });
          return;
        }
  
        if (data?.status !== "approved") {
          alert("Waiting for Admin Approval");
          navigate({ to: "/" });
          return;
        }
  
        setChefData(data);
        setChefUid(user.uid);
  
        // IMPORTANT
        setIsOpen(data?.isOpen ?? true);
  
        console.log(
          "Loaded isOpen:",
          data?.isOpen
        );
      }
    );
  
    return () => unsubscribe();
  }, []);



  useEffect(() => {
    if (!chefUid) return;

    const fetchReviews = async () => {
      const user = auth.currentUser;
      console.log("Review User:", user)

      const q = query(
        collection(db, "reviews"),
        where("chefId", "==", chefUid)
      );

const snapshot = await getDocs(q);
      const reviews = snapshot.docs.map((doc) =>
        doc.data()
      );
  
      if (reviews.length > 0) {
        const avg =
          reviews.reduce(
            (sum: number, r: any) =>
              sum + r.rating,
            0
          ) / reviews.length;
  
        setAvgRating(avg.toFixed(1));
        setReviewCount(reviews.length);
      }
    };
  
    fetchReviews();
  }, [chefUid]);

  useEffect(() => {
    if (!chefUid) return;
    const fetchOrders = async () => {

      const user = auth.currentUser;

      if (!user) return;

      
      const q = query(
        collection(db, "orders"),
        where("chefId", "==", user.uid)
      );
  
      const snap = await getDocs(q);
      console.log("Chef UID:", chefUid);
      console.log("Current User:", auth.currentUser?.uid);
      setOrderCount(snap.size);
      snap.docs.forEach((doc) => {
        console.log(doc.data());
      });
      const pending = snap.docs.filter(
        (doc: any) =>
          doc.data().status === "Pending"
      );
  
      setPendingCount(pending.length);
    };
  
    fetchOrders();
  }, [chefUid]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      async (user) => {
        if (!user) return;
  
        const q = query(
          collection(db, "dishes"),
          where("chefId", "==", user.uid)
        );
  
        const snapshot = await getDocs(q);
  
        const data = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
  
        setMenuItems(data);
      }
    );
  
    return () => unsubscribe();
  }, []);
  useEffect(() => {
    if (!chefUid) return;
  
    const fetchEarnings = async () => {
      const q = query(
        collection(db, "orders"),
        where("chefId", "==", chefUid)
      );
  
      const snapshot = await getDocs(q);
  
      let total = 0;
  
      snapshot.docs.forEach((doc) => {
        const order = doc.data();
  
        if (order.status === "Delivered") {
          total += order.totalAmount || 0;
        }
      });
  
      setEarnings(total);
    };
  
    fetchEarnings();
  }, [chefUid]);
  
  useEffect(() => {
    if (!chefUid) return;
  
    const fetchLiveOrders = async () => {
      const q = query(
        collection(db, "orders"),
        where("chefId", "==", chefUid)
      );
  
      const snap = await getDocs(q);
  
      const data = snap.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
  
      console.log("Live Orders:", data);
  
      setLiveOrders(data);
    };
  
    fetchLiveOrders();
  }, [chefUid]);
  
  return (
    <div className="phone-frame flex flex-col bg-background">
      <TopBar title="Chef Dashboard" back={false} />
      <div className="px-4 pt-3 pb-2 flex items-center gap-3">
        <img src={chef} className="h-12 w-12 rounded-full object-cover" alt="" />
        <div className="flex-1">
          <div className="text-xs text-muted-foreground">Welcome back</div>
          <div className="font-bold">
  {chefData?.kitchenName || "Chef Kitchen"} 🏡
</div>
        </div>
        <button
  onClick={toggleKitchenStatus}
  className="flex items-center gap-2 text-xs font-semibold"
>
  <span
    className={
      isOpen
        ? "text-success"
        : "text-red-500"
    }
  >
    {isOpen ? "Open" : "Closed"}
  </span>

  <span
    className={`relative inline-flex h-5 w-9 items-center rounded-full ${
      isOpen
        ? "bg-success"
        : "bg-gray-400"
    }`}
  >
    <span
      className={`absolute h-4 w-4 rounded-full bg-white transition-all ${
        isOpen
          ? "right-0.5"
          : "left-0.5"
      }`}
    />
  </span>
</button>
      </div>

      <div className="px-4 pt-2">
        <div className="rounded-2xl p-4 text-white shadow-[var(--shadow-glow)]" style={{ background: "var(--gradient-primary)" }}>
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase opacity-90"><Wallet className="h-3.5 w-3.5" /> Today's Earnings</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold">₹{earnings}</span>
            <span className="text-xs flex items-center gap-1 opacity-90"><TrendingUp className="h-3 w-3" />{orderCount} Orders</span>
          </div>
          <div className="mt-3 grid grid-cols-3 divide-x divide-white/30 text-center text-xs">
          <div>
  <b className="block text-base">
    {orderCount}
  </b>
  Orders
</div>
            <div>
  <b className="block text-base">
    {avgRating}★
  </b>
  Rating
</div>
<div className="text-xs">
  {reviewCount} Reviews
</div>
<div>
  <b className="block text-base">
    {pendingCount}
  </b>
  Pending
</div>
           
          </div>
        </div>
      </div>

      <div className="px-4 pt-4 grid grid-cols-4 gap-2">
        {[
          { i: Plus, t: "Add Item", to: "/add-item" },
          { i: Package, t: "Orders", to: "/chef-orders" },
          { i: Wallet, t: "Earnings", to: "/chef-earnings" },
          { i: Calendar, t: "Menu", to: "/chef-dashboard/add" },
          { i: Star, t: "Reviews", to: "/chef-reviews" },
        ].map((q) => {
          const Icon = q.i;
          return (
            <Link key={q.t} to={q.to} className="flex flex-col items-center gap-1.5 rounded-2xl bg-card border border-border p-3">
              <Icon className="h-5 w-5 text-primary" />
              <span className="text-[11px] font-semibold">{q.t}</span>
            </Link>
          );
        })}
      </div>

      <section className="px-4 pt-5">
        <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-bold">
  Live Orders ({liveOrders.length})
</h3>
          <Link to="/chef-dashboard" className="text-xs font-semibold text-primary">View all</Link>
        </div>
 <div className="space-y-2">
   {liveOrders.map((o) => (


<Link
  key={o.id}
  to="/chef-order/$id"
  params={{ id: o.id }}
  className="block rounded-2xl bg-card border border-border p-3"
>

<div className="flex items-start justify-between">
  <div>
    <div className="text-sm font-bold">
      {o.orderNumber || o.id}
    </div>

    <div className="text-[11px] text-muted-foreground mt-1">
      {o.customerName || "Customer"}
    </div>

    <div className="text-[11px] text-muted-foreground mt-1">
      {o.items
        ?.map((item: any) => item.name)
        .join(", ")}
    </div>

    <div className="text-[10px] text-muted-foreground mt-1">
      ₹{o.totalAmount}
    </div>
  </div>

  <span className="rounded-full px-2 py-1 text-[10px] font-bold bg-warning text-warning-foreground">
    {o.status}
  </span>
</div>
   {o.status === "Pending" && (
  <div className="mt-2 flex gap-2">
    <button
      onClick={() =>
        updateOrderStatus(
          o.id,
          "Rejected"
        )
      }
      className="flex-1 h-9 rounded-lg border border-border text-xs font-semibold"
    >
      Reject
    </button>

    <button
      onClick={() =>
        updateOrderStatus(
          o.id,
          "Accepted"
        )
      }
      className="flex-1 h-9 rounded-lg bg-primary text-primary-foreground text-xs font-semibold"
    >
      Accept
    </button>
  </div>
  
)}

</Link>

))}
</div>
            
            
      </section>


      <section className="px-4 pt-5 pb-6">
      <h3 className="text-sm font-bold mb-2">
  Today's Menu ({menuItems.length} items)
</h3>
        <div className="space-y-2">
        {menuItems.map((d) => (
          
            <div key={d.id} className="flex items-center gap-3 rounded-xl bg-card border border-border p-2">
              <div className="h-12 w-12 rounded-lg overflow-hidden">

              {d.imageUrl ? (
  <img
    src={d.imageUrl}
    alt={d.name}
    className="h-full w-full object-cover"
  />
) : (
  <div className="h-full w-full flex items-center justify-center bg-gray-200">
    🍽️
  </div>
)}

</div>
              <div className="flex-1">
                <div className="text-sm font-semibold">{d.name}</div>
                <div className="text-xs text-red-500">
  {d.id}
</div>
                <div className="text-[11px] text-muted-foreground flex items-center gap-2">₹{d.price} · <Star className="h-3 w-3 fill-success text-success" />{d.rating}</div>
              </div>
            
              <Link
  to="/edit-dish/$id"
  params={{ id: d.id }}
  className="px-3 py-1 rounded bg-blue-500 text-white text-xs"
>
  Edit
</Link>


  <button
  onClick={() => handleDelete(d.id)}
  className="px-3 py-1 rounded bg-red-500 text-white text-xs"
>
  Delete
</button>


              <label className="relative inline-flex h-5 w-9 items-center rounded-full bg-success cursor-pointer">
                <span className="absolute right-0.5 h-4 w-4 rounded-full bg-white" />
              </label>
            </div>
          ))}


        </div>
      </section>
      <Outlet />
    </div>
  );
}
