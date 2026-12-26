import { useEffect, useState } from "react";
import {
  createFileRoute,
  Link,
  Outlet,
  useNavigate,
} from "@tanstack/react-router";
import { onAuthStateChanged } from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  updateDoc,
  where,
  serverTimestamp,
} from "firebase/firestore";

import { auth, db } from "@/lib/firebase";
import { TopBar } from "@/components/TopBar";
import chef from "@/assets/chef-priya.jpg";

import {
  TrendingUp,
  Package,
  Wallet,
  Plus,
  Calendar,
  Star,
} from "lucide-react";

export const Route = createFileRoute("/chef-dashboard")({
  component: ChefDash,
});

type AnyData = Record<string, any>;

function getOrderDate(order: AnyData): Date | null {
  const value =
    order.createdAt ??
    order.orderDate ??
    order.date ??
    null;

  if (!value) return null;

  const date =
    typeof value?.toDate === "function"
      ? value.toDate()
      : value instanceof Date
        ? value
        : new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
}

function isToday(order: AnyData): boolean {
  const date = getOrderDate(order);

  if (!date) return false;

  const today = new Date();

  return (
    date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear()
  );
}

function ChefDash() {
  const navigate = useNavigate();
  const [kitchenLatitude, setKitchenLatitude] = useState<number | null>(null);
const [kitchenLongitude, setKitchenLongitude] = useState<number | null>(null);
const [kitchenAccuracy, setKitchenAccuracy] = useState<number | null>(null);
const [savingKitchenLocation, setSavingKitchenLocation] = useState(false);

  const [avgRating, setAvgRating] = useState("0");
  const [reviewCount, setReviewCount] = useState(0);

  const [chefData, setChefData] = useState<AnyData | null>(null);
  const [chefUid, setChefUid] = useState("");

  const [orderCount, setOrderCount] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);

  const [earnings, setEarnings] = useState(0);
  const [isOpen, setIsOpen] = useState(true);

  const [liveOrders, setLiveOrders] = useState<AnyData[]>([]);
  const [menuItems, setMenuItems] = useState<AnyData[]>([]);

  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);
  const [statusLoading, setStatusLoading] = useState(false);

  const detectKitchenLocation = () => {
    if (!navigator.geolocation) {
      alert("Your browser does not support location detection.");
      return;
    }
  
    if (!chefUid) {
      alert("Chef profile not found.");
      return;
    }
  
    setSavingKitchenLocation(true);
  
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const latitude = position.coords.latitude;
          const longitude = position.coords.longitude;
          const accuracy = position.coords.accuracy;
  
          await updateDoc(doc(db, "chefs", chefUid), {
            latitude,
            longitude,
            locationAccuracy: accuracy,
            locationUpdatedAt: serverTimestamp(),
          });
  
          setKitchenLatitude(latitude);
          setKitchenLongitude(longitude);
          setKitchenAccuracy(accuracy);
  
          setChefData((prev) =>
            prev
              ? {
                  ...prev,
                  latitude,
                  longitude,
                  locationAccuracy: accuracy,
                }
              : prev
          );
  
          alert("Kitchen location saved successfully!");
        } catch (error) {
          console.error("Kitchen location error:", error);
          alert("Unable to save kitchen location.");
        } finally {
          setSavingKitchenLocation(false);
        }
      },
      (error) => {
        console.error("Location detection error:", error);
        alert("Location detect nahi hui. Please location permission allow karein.");
        setSavingKitchenLocation(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      }
    );
  };

  // location load //
  useEffect(() => {
    if (chefData) {
      setKitchenLatitude(
        typeof chefData.latitude === "number" ? chefData.latitude : null
      );
  
      setKitchenLongitude(
        typeof chefData.longitude === "number" ? chefData.longitude : null
      );
  
      setKitchenAccuracy(
        typeof chefData.locationAccuracy === "number"
          ? chefData.locationAccuracy
          : null
      );
    }
  }, [chefData]);
  // =====================================
  // 1. CHEF AUTHENTICATION AND APPROVAL
  // =====================================

  useEffect(() => {
    let active = true;

    const unsubscribe = onAuthStateChanged(
      auth,
      async (user) => {
        if (!active) return;

        if (!user) {
          setLoading(false);
          navigate({ to: "/login", replace: true });
          return;
        }

        try {
          const chefRef = doc(db, "chefs", user.uid);
          const chefSnap = await getDoc(chefRef);

          if (!active) return;

          if (!chefSnap.exists()) {
            alert("Chef profile not found.");
            navigate({ to: "/", replace: true });
            return;
          }

          const data = chefSnap.data();

          if (data.isActive === false) {
            alert("Chef Account Disabled");
            navigate({ to: "/", replace: true });
            return;
          }

          if (data.status !== "approved") {
            alert("Waiting for Admin Approval");
            navigate({ to: "/", replace: true });
            return;
          }

          setChefData(data);
          setChefUid(user.uid);
          setIsOpen(data.isOpen ?? true);

        } catch (error) {
          console.error("Chef authentication error:", error);
          alert("Unable to verify chef account.");
          navigate({ to: "/login", replace: true });
        } finally {
          if (active) setLoading(false);
        }
      }
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [navigate]);

  // =====================================
  // 2. FETCH CHEF ORDERS
  // =====================================

  useEffect(() => {
    if (!chefUid) return;

    let active = true;

    const fetchOrders = async () => {
      try {
        const q = query(
          collection(db, "orders"),
          where("chefId", "==", chefUid)
        );

        const snapshot = await getDocs(q);

        if (!active) return;

        const orders: AnyData[] = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));
      
      
      

        setLiveOrders(orders);
        setOrderCount(orders.length);

        setPendingCount(
          orders.filter(
            (order) => order.status === "Pending"
          ).length
        );

        // Today's delivered earnings
        const todayEarnings = orders.reduce(
          (total, order) => {
            if (
              order.status === "Delivered" &&
              isToday(order)
            ) {
              return total + Number(order.totalAmount || 0);
            }

            return total;
          },
          0
        );

        setEarnings(todayEarnings);

      } catch (error) {
        console.error("Orders fetch error:", error);
      }
    };

    fetchOrders();

    return () => {
      active = false;
    };
  }, [chefUid]);

  // =====================================
  // 3. FETCH CHEF REVIEWS
  // =====================================

  useEffect(() => {
    if (!chefUid) return;

    let active = true;

    const fetchReviews = async () => {
      try {
        const q = query(
          collection(db, "reviews"),
          where("chefId", "==", chefUid)
        );

        const snapshot = await getDocs(q);

        if (!active) return;

        const reviews = snapshot.docs.map(
          (item) => item.data()
        );

        const validReviews = reviews.filter(
          (review) =>
            typeof review.rating === "number" &&
            review.rating >= 1 &&
            review.rating <= 5
        );

        if (validReviews.length > 0) {
          const average =
            validReviews.reduce(
              (sum, review) => sum + review.rating,
              0
            ) / validReviews.length;

          setAvgRating(average.toFixed(1));
        } else {
          setAvgRating("0");
        }

        setReviewCount(validReviews.length);

      } catch (error) {
        console.error("Reviews fetch error:", error);
      }
    };

    fetchReviews();

    return () => {
      active = false;
    };
  }, [chefUid]);

  // =====================================
  // 4. FETCH CHEF MENU
  // =====================================

  useEffect(() => {
    if (!chefUid) return;

    let active = true;

    const fetchMenu = async () => {
      try {
        const q = query(
          collection(db, "dishes"),
          where("chefId", "==", chefUid)
        );

        const snapshot = await getDocs(q);

        if (!active) return;

        const dishes = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        setMenuItems(dishes);

      } catch (error) {
        console.error("Menu fetch error:", error);
      }
    };

    fetchMenu();

    return () => {
      active = false;
    };
  }, [chefUid]);

  // =====================================
  // 5. TOGGLE KITCHEN OPEN / CLOSED
  // =====================================

  const toggleKitchenStatus = async () => {
    if (!chefUid || statusLoading) return;

    const newStatus = !isOpen;

    setStatusLoading(true);

    try {
      await updateDoc(
        doc(db, "chefs", chefUid),
        {
          isOpen: newStatus,
        }
      );

      setIsOpen(newStatus);

      alert(
        newStatus
          ? "Kitchen is now Open!"
          : "Kitchen is now Closed!"
      );

    } catch (error) {
      console.error("Kitchen status error:", error);
      alert("Unable to update kitchen status.");
    } finally {
      setStatusLoading(false);
    }
  };

  // =====================================
  // 6. ACCEPT / REJECT ORDER
  // =====================================

  const updateOrderStatus = async (
    orderId: string,
    status: "Accepted" | "Rejected"
  ) => {
    if (updating) return;

    const order = liveOrders.find(
      (item) => item.id === orderId
    );

    if (!order || order.status !== "Pending") {
      alert("This order is no longer pending.");
      return;
    }

    setUpdating(orderId);

    try {
      const orderRef = doc(db, "orders", orderId);

      const orderSnap = await getDoc(orderRef);

      if (!orderSnap.exists()) {
        throw new Error("Order not found");
      }

      const currentOrder = orderSnap.data();

      if (currentOrder.chefId !== chefUid) {
        throw new Error("Unauthorized order access");
      }

      if (currentOrder.status !== "Pending") {
        throw new Error("Order has already been processed");
      }

      await updateDoc(orderRef, {
        status,
      });

      setLiveOrders((previous) =>
        previous.map((item) =>
          item.id === orderId
            ? { ...item, status }
            : item
        )
      );

      setPendingCount((previous) =>
        Math.max(0, previous - 1)
      );

      alert(
        status === "Accepted"
          ? "Order Accepted Successfully!"
          : "Order Rejected Successfully!"
      );

    } catch (error) {
      console.error("Order status error:", error);
      alert("Unable to update order. Please try again.");
    } finally {
      setUpdating(null);
    }
  };

  // =====================================
  // 7. DELETE DISH
  // =====================================

  const handleDelete = async (dishId: string) => {
    if (!chefUid) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this dish?"
    );

    if (!confirmed) return;

    try {
      const dishRef = doc(db, "dishes", dishId);
      const dishSnap = await getDoc(dishRef);

      if (!dishSnap.exists()) {
        alert("Dish not found.");
        return;
      }

      if (dishSnap.data().chefId !== chefUid) {
        alert("You cannot delete another chef's dish.");
        return;
      }

      await deleteDoc(dishRef);

      setMenuItems((previous) =>
        previous.filter((dish) => dish.id !== dishId)
      );

      alert("Dish deleted successfully!");

    } catch (error) {
      console.error("Dish delete error:", error);
      alert("Failed to delete dish.");
    }
  };

  // =====================================
  // 8. TOGGLE DISH AVAILABILITY
  // =====================================

  const toggleDishAvailability = async (
    dishId: string,
    currentStatus: boolean
  ) => {
    try {
      const dishRef = doc(db, "dishes", dishId);
      const dishSnap = await getDoc(dishRef);

      if (!dishSnap.exists()) {
        alert("Dish not found.");
        return;
      }

      if (dishSnap.data().chefId !== chefUid) {
        alert("Unauthorized action.");
        return;
      }

      const newStatus = !currentStatus;

      await updateDoc(dishRef, {
        isAvailable: newStatus,
      });

      setMenuItems((previous) =>
        previous.map((dish) =>
          dish.id === dishId
            ? { ...dish, isAvailable: newStatus }
            : dish
        )
      );

    } catch (error) {
      console.error("Dish availability error:", error);
      alert("Unable to update dish availability.");
    }
  };

  // =====================================
  // LOADING SCREEN
  // =====================================

  if (loading) {
    return (
      <div className="phone-frame flex min-h-screen items-center justify-center bg-background">
        <p className="text-sm font-semibold text-muted-foreground">
          Checking Chef Account...
        </p>
      </div>
    );
  }

  if (!chefUid || !chefData) return null;

  // =====================================
  // DASHBOARD UI
  // =====================================

  return (
    <div className="phone-frame flex flex-col bg-background">

      <TopBar
        title="Chef Dashboard"
        back={false}
      />

      {/* CHEF PROFILE */}

      <div className="px-4 pt-3 pb-2 flex items-center gap-3">

        <img
          src={chef}
          className="h-12 w-12 rounded-full object-cover"
          alt="Chef"
        />

        <div className="flex-1 min-w-0">

          <div className="text-xs text-muted-foreground">
            Welcome back
          </div>

          <div className="font-bold truncate">
            {chefData.kitchenName || "Chef Kitchen"} 🏡
          </div>

        </div>

        <button
          type="button"
          disabled={statusLoading}
          onClick={toggleKitchenStatus}
          className="flex items-center gap-2 text-xs font-semibold disabled:opacity-50"
        >

          <span className={isOpen ? "text-success" : "text-red-500"}>
            {isOpen ? "Open" : "Closed"}
          </span>

          <span
            className={`relative inline-flex h-5 w-9 items-center rounded-full ${
              isOpen ? "bg-success" : "bg-gray-400"
            }`}
          >

            <span
              className={`absolute h-4 w-4 rounded-full bg-white transition-all ${
                isOpen ? "right-0.5" : "left-0.5"
              }`}
            />

          </span>

        </button>

      </div>

      {/* KITCHEN LOCATION */}

      <section className="px-4 pt-3">

        <div className="rounded-2xl border border-border bg-card p-4">

          <div className="flex items-center gap-2">
            <span className="text-xl">📍</span>

            <h3 className="text-sm font-bold">
              Kitchen Location
            </h3>
          </div>

          <p className="mt-1 text-xs text-muted-foreground">
            Save your kitchen location so nearby customers can find you.
          </p>

          {kitchenLatitude !== null &&
          kitchenLongitude !== null ? (

            <div className="mt-3 rounded-xl bg-green-50 p-3 text-xs text-green-700">

              <p className="font-bold">
                ✓ Kitchen Location Saved
              </p>

              <p className="mt-2">
                Latitude: {kitchenLatitude}
              </p>

              <p>
                Longitude: {kitchenLongitude}
              </p>

              {kitchenAccuracy !== null && (
                <p className="mt-1">
                  Accuracy: Approximately {Math.round(kitchenAccuracy)} meters
                </p>
              )}

            </div>

          ) : (

            <p className="mt-3 text-xs text-orange-600">
              Kitchen location not added yet.
            </p>

          )}

          <button
            type="button"
            onClick={detectKitchenLocation}
            disabled={savingKitchenLocation}
            className="mt-4 w-full rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50"
          >
            {savingKitchenLocation
              ? "Detecting Location..."
              : kitchenLatitude !== null
                ? "Update Kitchen Location"
                : "Detect My Kitchen Location"}
          </button>

        </div>

      </section>

      
      {/* EARNINGS CARD */}

      <div className="px-4 pt-2">

        <div
          className="rounded-2xl p-4 text-white shadow-[var(--shadow-glow)]"
          style={{
            background: "var(--gradient-primary)",
          }}
        >

          <div className="flex items-center gap-2 text-[11px] font-bold uppercase opacity-90">

            <Wallet className="h-3.5 w-3.5" />

            Today's Earnings

          </div>

          <div className="mt-1 flex items-baseline gap-2">

            <span className="text-3xl font-extrabold">
              ₹{earnings.toLocaleString("en-IN")}
            </span>

            <span className="text-xs flex items-center gap-1 opacity-90">
              <TrendingUp className="h-3 w-3" />
              {orderCount} Orders
            </span>

          </div>

          <div className="mt-3 grid grid-cols-4 divide-x divide-white/30 text-center text-xs">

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

            <div>
              <b className="block text-base">
                {reviewCount}
              </b>
              Reviews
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

      {/* QUICK NAVIGATION */}

      <div className="px-4 pt-4 grid grid-cols-3 sm:grid-cols-5 gap-2">

        {[
          { i: Plus, t: "Add Item", to: "/add-item" },
          { i: Package, t: "Orders", to: "/chef-orders" },
          { i: Wallet, t: "Earnings", to: "/chef-earnings" },
          { i: Calendar, t: "Menu", to: "/chef-dashboard/add" },
          { i: Star, t: "Reviews", to: "/chef-reviews" },
        ].map((item) => {

          const Icon = item.i;

          return (
            <Link
              key={item.t}
              to={item.to}
              className="flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-card border border-border p-3"
            >

              <Icon className="h-5 w-5 text-primary" />

              <span className="text-[11px] font-semibold">
                {item.t}
              </span>

            </Link>
          );
        })}

      </div>

      {/* LIVE ORDERS */}

      <section className="px-4 pt-5">

        <div className="flex items-center justify-between mb-2">

          <h3 className="text-sm font-bold">
            Live Orders ({liveOrders.length})
          </h3>

          <Link
            to="/chef-orders"
            className="text-xs font-semibold text-primary"
          >
            View all
          </Link>

        </div>

        <div className="space-y-2">

          {liveOrders.length === 0 ? (

            <div className="rounded-2xl bg-card border border-border p-5 text-center">

              <Package className="h-8 w-8 mx-auto text-muted-foreground" />

              <p className="text-sm font-semibold mt-2">
                No Orders Yet
              </p>

              <p className="text-xs text-muted-foreground mt-1">
                New customer orders will appear here.
              </p>

            </div>

          ) : (

            liveOrders.map((order) => (

              <div
                key={order.id}
                className="rounded-2xl bg-card border border-border p-3"
              >

                <Link
                  to="/chef-order/$id"
                  params={{ id: order.id }}
                  className="block"
                >

                  <div className="flex items-start justify-between">

                    <div className="min-w-0">

                      <div className="text-sm font-bold">
                        {order.orderNumber || order.id}
                      </div>

                      <div className="text-[11px] text-muted-foreground mt-1">
                        {order.customerName || "Customer"}
                      </div>

                      <div className="text-[11px] text-muted-foreground mt-1">
                        {order.items
                          ?.map((item: AnyData) => item.name)
                          .join(", ")}
                      </div>

                      <div className="text-[10px] text-muted-foreground mt-1">
                        ₹{order.totalAmount || 0}
                      </div>

                    </div>

                    <span className="rounded-full px-2 py-1 text-[10px] font-bold bg-warning text-warning-foreground">
                      {order.status}
                    </span>

                  </div>

                </Link>

                {/* ORDER ACTIONS OUTSIDE LINK */}

                {order.status === "Pending" && (

                  <div className="mt-3 flex gap-2">

                    <button
                      type="button"
                      disabled={updating === order.id || updating !== null}
                      onClick={() =>
                        updateOrderStatus(order.id, "Rejected")
                      }
                      className="flex-1 h-9 rounded-lg border border-border text-xs font-semibold disabled:opacity-50"
                    >
                      {updating === order.id ? "Please wait..." : "Reject"}
                    </button>

                    <button
                      type="button"
                      disabled={updating === order.id || updating !== null}
                      onClick={() =>
                        updateOrderStatus(order.id, "Accepted")
                      }
                      className="flex-1 h-9 rounded-lg bg-primary text-primary-foreground text-xs font-semibold disabled:opacity-50"
                    >
                      {updating === order.id ? "Please wait..." : "Accept"}
                    </button>

                  </div>

                )}

              </div>

            ))

          )}

        </div>

      </section>

      {/* TODAY'S MENU */}

      <section className="px-4 pt-5 pb-6">

        <h3 className="text-sm font-bold mb-2">
          Today's Menu ({menuItems.length} items)
        </h3>

        <div className="space-y-2">

          {menuItems.length === 0 ? (

            <div className="rounded-xl bg-card border border-border p-5 text-center">

              <p className="text-sm font-semibold">
                No Menu Items
              </p>

              <Link
                to="/add-item"
                className="text-xs text-primary font-semibold mt-2 inline-block"
              >
                + Add Your First Dish
              </Link>

            </div>

          ) : (

            menuItems.map((dish) => (

              <div
                key={dish.id}
                className="flex items-center gap-3 rounded-xl bg-card border border-border p-2"
              >

                {/* DISH IMAGE */}

                <div className="h-12 w-12 rounded-lg overflow-hidden shrink-0">

                  {dish.imageUrl ? (

                    <img
                      src={dish.imageUrl}
                      alt={dish.name || "Dish"}
                      className="h-full w-full object-cover"
                    />

                  ) : (

                    <div className="h-full w-full flex items-center justify-center bg-gray-200">
                      🍽️
                    </div>

                  )}

                </div>

                {/* DISH DETAILS */}

                <div className="flex-1 min-w-0">

                  <div className="text-sm font-semibold truncate">
                    {dish.name}
                  </div>

                  <div className="text-[11px] text-muted-foreground">
                    ₹{dish.price}
                    {" · "}
                    <Star className="inline h-3 w-3 fill-success text-success" />
                    {dish.rating ?? 0}
                  </div>

                  <div
                    className={`text-[10px] font-semibold mt-1 ${
                      dish.isAvailable === false
                        ? "text-red-500"
                        : "text-success"
                    }`}
                  >
                    {dish.isAvailable === false
                      ? "Unavailable"
                      : "Available"}
                  </div>

                </div>

                {/* EDIT */}

                <Link
                  to="/edit-dish/$id"
                  params={{ id: dish.id }}
                  className="px-2 py-1 rounded bg-blue-500 text-white text-[10px] font-semibold"
                >
                  Edit
                </Link>

                {/* DELETE */}

                <button
                  type="button"
                  onClick={() => handleDelete(dish.id)}
                  className="px-2 py-1 rounded bg-red-500 text-white text-[10px] font-semibold"
                >
                  Delete
                </button>

                {/* AVAILABILITY */}

                <button
                  type="button"
                  role="switch"
                  aria-checked={dish.isAvailable !== false}
                  aria-label={`Toggle ${dish.name} availability`}
                  onClick={() =>
                    toggleDishAvailability(
                      dish.id,
                      dish.isAvailable !== false
                    )
                  }
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                    dish.isAvailable === false
                      ? "bg-gray-400"
                      : "bg-success"
                  }`}
                >

                  <span
                    className={`absolute h-4 w-4 rounded-full bg-white transition-all ${
                      dish.isAvailable === false
                        ? "left-0.5"
                        : "right-0.5"
                    }`}
                  />

                </button>

              </div>

            ))

          )}

        </div>

      </section>

      <Outlet />

    </div>
  );
}
