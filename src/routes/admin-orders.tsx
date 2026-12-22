
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  collection,
  getDocs,
} from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { getFunctions } from "firebase/functions";
import { db } from "@/lib/firebase";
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

export const Route = createFileRoute("/admin-orders")({
  component: AdminOrders,
});

const functions = getFunctions(undefined, "asia-south2");

type OrderStatus =
  | "Pending"
  | "Preparing"
  | "Out for Delivery"
  | "Delivered";

function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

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

  useEffect(() => {
    fetchOrders();
  }, []);

  const updateStatus = async (
    orderId: string,
    status: OrderStatus
  ) => {
    try {
      setUpdatingId(orderId);

      const updateOrderStatus = httpsCallable<
        { orderId: string; status: OrderStatus },
        { success: boolean }
      >(functions, "updateOrderStatus");

      await updateOrderStatus({ orderId, status });

      alert("Order status updated successfully!");
      await fetchOrders();
    } catch (error: any) {
      console.error("Status update error:", error);
      alert(
        error?.message || "Order status update nahi ho paya."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) {
    return (
      <div className="phone-frame p-4">
        Loading orders...
      </div>
    );
  }

  return (
    <div className="phone-frame p-4">
      <h1 className="text-xl font-bold mb-4">
        Manage Orders
      </h1>

      {orders.length === 0 && (
        <p className="text-center text-muted-foreground">
          No orders found.
        </p>
      )}

      {orders.map((order) => (
        <div
          key={order.id}
          className="border rounded-xl p-3 mb-3"
        >
          <div className="font-semibold">
            {order.items?.[0]?.name || "Food Order"}
          </div>

          <div>₹{order.totalAmount}</div>

          <div className="mt-1">
            Status: <strong>{order.status}</strong>
          </div>

          {order.coinsCredited === true && (
            <p className="text-sm text-green-600 mt-1">
              +{order.coinsEarned ?? 10} GharCoins credited
            </p>
          )}

          <div className="flex gap-2 mt-3 flex-wrap">
            {(
              [
                ["Pending", "Pending"],
                ["Preparing", "Preparing"],
                ["Out for Delivery", "Dispatch"],
                ["Delivered", "Delivered"],
              ] as [OrderStatus, string][]
            ).map(([status, label]) => (
              <button
                key={status}
                disabled={
                  updatingId === order.id ||
                  order.status === "Delivered"
                }
                onClick={() => updateStatus(order.id, status)}
                className="px-3 py-1 rounded bg-primary text-primary-foreground disabled:opacity-50"
              >
                {updatingId === order.id
                  ? "Updating..."
                  : label}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
