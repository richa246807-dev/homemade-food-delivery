import { createFileRoute } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { auth } from "@/lib/firebase";
import { query, where } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import {
  addDoc,
  serverTimestamp,
} from "firebase/firestore";

export const Route = createFileRoute("/chef-earnings")({
  component: Earnings,
});
function Earnings() {
  const [days, setDays] = useState([
    { d: "Mon", v: 0 },
    { d: "Tue", v: 0 },
    { d: "Wed", v: 0 },
    { d: "Thu", v: 0 },
    { d: "Fri", v: 0 },
    { d: "Sat", v: 0 },
    { d: "Sun", v: 0 },
  ]);

const [totalOrders, setTotalOrders] = useState(0);
const user = auth.currentUser;
const [deliveredEarnings, setDeliveredEarnings] = useState(0);
const [monthlyEarnings, setMonthlyEarnings] = useState(0);
const [allTimeEarnings, setAllTimeEarnings] = useState(0);
const [recentPayouts, setRecentPayouts] = useState<any[]>([]);
const requestWithdrawal = async () => {
  const user = auth.currentUser;

  if (!user) return;

  try {
    await addDoc(
      collection(db, "withdrawRequests"),
      {
        chefId: user.uid,
        amount: allTimeEarnings,
        status: "Pending",
        createdAt: serverTimestamp(),
      }
    );

    alert(
      "Withdrawal request submitted successfully"
    );
  } catch (error) {
    console.error(error);
    alert("Failed to submit request");
  }
};
const avgOrderValue =
  totalOrders > 0
    ? Math.round(
        deliveredEarnings / totalOrders
      )
    : 0;

useEffect(() => {
  const unsubscribe = onAuthStateChanged(
    auth,
    async (user) => {
      if (!user) return;

      console.log("USER:", user.uid);

      const q = query(
        collection(db, "orders"),
        where("chefId", "==", user.uid)
      );

      const snapshot = await getDocs(q);

      console.log(
        "ORDERS FOUND:",
        snapshot.size
      );

      let earnings = 0;
      let deliveredCount = 0;
      let delivered = 0;
      let monthly = 0;
      let allTime = 0;

      const payouts: any[] = [];

      const currentMonth =
        new Date().getMonth();
      const currentYear =
        new Date().getFullYear();

      const weekData = {
        Sun: 0,
        Mon: 0,
        Tue: 0,
        Wed: 0,
        Thu: 0,
        Fri: 0,
        Sat: 0,
      };

      snapshot.docs.forEach((doc) => {
        const order = doc.data();

        if (order.status === "Delivered") {
          const amount =
            order.totalAmount || 0;

          earnings += amount;
          delivered += amount;
          allTime += amount;
          deliveredCount++;

          const orderDate =
            order.createdAt?.toDate?.();

          if (orderDate) {
            const day =
              orderDate.toLocaleDateString(
                "en-US",
                {
                  weekday: "short",
                }
              );

            weekData[
              day as keyof typeof weekData
            ] += amount;

            if (
              orderDate.getMonth() ===
                currentMonth &&
              orderDate.getFullYear() ===
                currentYear
            ) {
              monthly += amount;
            }
          }

          payouts.push({
            amount,
            date: orderDate,
            status: "Credited",
          });
        }
      });

      setTotalOrders(deliveredCount);
      setDeliveredEarnings(delivered);
      setMonthlyEarnings(monthly);
      setAllTimeEarnings(allTime);

      setDays(
        Object.entries(weekData).map(
          ([d, v]) => ({ d, v })
        )
      );

      payouts.sort(
        (a, b) =>
          (b.date?.getTime() || 0) -
          (a.date?.getTime() || 0)
      );

      setRecentPayouts(
        payouts.slice(0, 5)
      );
    }
  );

  return () => unsubscribe();
}, []);

  return (
    <div className="phone-frame flex flex-col bg-background">
      <TopBar title="Earnings" />
      <div className="m-4 rounded-2xl p-5 text-white shadow-[var(--shadow-glow)]" style={{ background: "var(--gradient-primary)" }}>
      <div className="text-[11px] font-bold uppercase opacity-90">
  Earnings Overview
</div>
<div className="mt-2 text-3xl font-extrabold">
  ₹{allTimeEarnings}
</div>

<div className="text-xs opacity-90">
  {totalOrders} Delivered Orders
</div>
        <div className="mt-4 grid grid-cols-4 divide-x divide-white/30 text-center text-xs">
        <div>
  <b className="block text-base">
    ₹{deliveredEarnings}
  </b>
  Delivered Earnings
</div>

<div>
  <b className="block text-base">
    ₹{monthlyEarnings}
  </b>
  This Month
</div>

<div>
  <b className="block text-base">
    ₹{allTimeEarnings}
  </b>
  All Time
</div>

<div>
  <b className="block text-base">
    ₹{avgOrderValue}
  </b>
  Avg Order
</div>
        </div>
      </div>

      <div className="px-4">
        <h3 className="text-sm font-bold mb-3">Last 7 days</h3>

        <div className="rounded-2xl bg-card border border-border p-4">
  <div className="flex h-40 items-end justify-between gap-3">

    {days.map((d) => (
      <div
        key={d.d}
        className="flex flex-col items-center justify-end flex-1 h-full"
      >
        {d.v > 0 && (
          <span className="text-[10px] font-semibold mb-1">
            ₹{d.v}
          </span>
        )}

        <div
          className="w-full rounded-t-md bg-primary"
          style={{
            height: `${Math.max(
              (d.v /
                Math.max(
                  ...days.map((x) => x.v),
                  1
                )) * 120,
              d.v > 0 ? 20 : 4
            )}px`,
          }}
        />

        <span className="mt-2 text-[10px] text-muted-foreground">
          {d.d}
        </span>
      </div>
    ))}

  </div>
</div>


        <div className="mt-5 rounded-2xl bg-card border border-border p-4">
  <h3 className="font-bold mb-2">
    Insights
  </h3>

  <p className="text-sm">
    📦 Delivered Orders: {totalOrders}
  </p>

  <p className="text-sm">
    💰 Average Order Value:
    ₹
    {totalOrders
      ? Math.round(
          allTimeEarnings /
            totalOrders
        )
      : 0}
  </p>

  <p className="text-sm">
    📈 Monthly Earnings:
    ₹{monthlyEarnings}
  </p>
</div>
        <h3 className="text-sm font-bold mt-5 mb-2">Recent payouts</h3>
        <div className="space-y-2 pb-6">
        {recentPayouts.map((p, index) => (
  <div
    key={index}
    className="flex items-center justify-between rounded-xl bg-card border border-border p-3 text-sm"
  >
    <div>
      <div className="font-semibold">
        ₹{p.amount}
      </div>

      <div className="text-[11px] text-muted-foreground">
        
        
      Order Delivered
      </div>
      <div className="text-right">
  <div className="font-bold text-success">
    Credited
  </div>

  <div className="text-[10px] text-muted-foreground">
    {p.date?.toLocaleDateString()}
  </div>
</div>
    </div>

    <span className="text-[11px] font-bold text-success">
      {p.status}
    </span>
  </div>

  
))}
{recentPayouts.length === 0 && (
  <div className="rounded-xl border border-border p-4 text-center text-sm text-muted-foreground">
    No payouts yet
  </div>
)}
<button
  onClick={requestWithdrawal}
  className="mb-6 w-full rounded-xl bg-primary py-3 text-white font-semibold"
>
  Withdraw Earnings
</button>
        </div>
      </div>
    </div>
  );
}
