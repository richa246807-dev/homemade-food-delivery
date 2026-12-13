import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { TopBar } from "@/components/TopBar";
import { Link } from "@tanstack/react-router";

export const Route = createFileRoute("/chef-order/$id")({
  component: OrderDetail,
});

function OrderDetail() {
  const { id } = Route.useParams();
  const [order, setOrder] = useState<any>(null);
  const statuses = [
    "Pending",
    "Accepted",
    "Preparing",
    "Ready",
    "Delivered",
  ];

  const updateStatus = async () => {
    const nextStatus =
      order.status === "Pending"
        ? "Accepted"
        : order.status === "Accepted"
        ? "Preparing"
        : order.status === "Preparing"
        ? "Ready"
        : "Delivered";
  
    await updateDoc(
      doc(db, "orders", id),
      {
        status: nextStatus,
      }
    );
  
    setOrder({
      ...order,
      status: nextStatus,
    });
  };

  useEffect(() => {
    const fetchOrder = async () => {
      const snap = await getDoc(
        doc(db, "orders", id)
      );

      if (snap.exists()) {
        setOrder({
          id: snap.id,
          ...snap.data(),
        });
      }
    };

    fetchOrder();
  }, [id]);

  if (!order) {
    return <div>Loading...</div>;
  }

  return (
    <div className="phone-frame">
      <TopBar title="Order Details" />

      <div className="p-4 space-y-3">
        <h2 className="text-xl font-bold">
  {order.orderNumber || order.id}
</h2>

<div className="mt-2">
  <span className="rounded-full bg-yellow-500 px-3 py-1 text-white text-xs">
    {order.status}
  </span>
</div>
{order.status !== "Delivered" && (
  <button
    onClick={updateStatus}
    className="mt-4 w-full rounded-xl bg-green-500 py-3 text-white font-semibold"
  >
    {order.status === "Pending"
      ? "Accept Order"
      : order.status === "Accepted"
      ? "Start Cooking"
      : order.status === "Preparing"
      ? "Mark Ready"
      : "Mark Delivered"}
  </button>
)}
<div className="mt-4 rounded-xl border p-4">
  <h3 className="font-bold mb-2">
    Customer Details
  </h3>

  <p>
    <b>Name:</b> {order.customerName}
  </p>

  <p>
    <b>Phone:</b> {order.customerPhone}
  </p>

  <p>
    <b>Address:</b> {order.customerAddress}
  </p>
</div>

<div className="mt-4 rounded-xl border p-4">
  <h3 className="font-bold mb-2">
    Order Items
  </h3>

  {order.items?.map((item: any) => (
    <div
      key={item.name}
      className="flex justify-between py-2"
    >
      <span>
        {item.name} × {item.qty}
      </span>

      <span>
        ₹{item.price * item.qty}
      </span>
    </div>
  ))}
</div>
<div className="mt-4 rounded-xl border p-4">
  <h3 className="font-bold mb-2">
    Payment Details
  </h3>

  <p>
    Payment: {order.paymentMethod}
  </p>

  <p>
    Discount: ₹{order.discount || 0}
  </p>

  <p className="font-bold">
    Total: ₹{order.totalAmount}
  </p>
</div>
<div className="mt-4 rounded-xl border p-4">
  <h3 className="font-bold mb-3">
    Order Progress
  </h3>

  <div>📦 Order Placed</div>

  <div>
    {["Accepted","Preparing","Ready","Delivered"].includes(order.status)
      ? "✅"
      : "⭕"} Accepted
  </div>

  <div>
    {["Preparing","Ready","Delivered"].includes(order.status)
      ? "✅"
      : "⭕"} Preparing
  </div>

  <div>
    {["Ready","Delivered"].includes(order.status)
      ? "✅"
      : "⭕"} Ready
  </div>

  <div>
    {order.status === "Delivered"
      ? "✅"
      : "⭕"} Delivered
  </div>
  {order.status === "Delivered" && (
  <div className="mt-4 rounded-xl bg-green-100 p-3 text-center font-semibold text-green-700">
    ✅ Order Completed
  </div>
)}

  </div>

</div>
</div>
      
    
  );
}