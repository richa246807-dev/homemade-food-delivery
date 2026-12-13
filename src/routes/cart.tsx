import { createFileRoute, Link } from "@tanstack/react-router";
import { useCart } from "@/lib/cart";
import { dishes } from "@/lib/data";
import { TopBar } from "@/components/TopBar";
import { Minus, Plus, Coins, Tag } from "lucide-react";
import { useEffect, useState } from "react";
export const Route = createFileRoute("/cart")({ component: Cart });
import {
  doc,
  updateDoc,
} from "firebase/firestore";

import { auth, db } from "@/lib/firebase";
import {
  collection,
  getDocs,
  query,
  where,
  limit,
} from "firebase/firestore";


function Cart() {
  const [defaultAddress, setDefaultAddress] =
  useState<any>(null);
  const [sponsoredMeal, setSponsoredMeal] =
  useState(false);
  const [studentOffer, setStudentOffer] =
  useState(false);
  const [couponCode, setCouponCode] =
  useState("");

const [couponDiscount, setCouponDiscount] =
  useState(0);
  const { items, add, dec, total } = useCart();
  const [couponApplied, setCouponApplied] =
  useState(
    localStorage.getItem(
      "couponApplied"
    ) === "true"
  );
  const [coinsApplied, setCoinsApplied] =
  useState(
    localStorage.getItem(
      "coinsApplied"
    ) === "true"
  );
const coinDiscount =
  coinsApplied ? 40 : 0;
  const sub = total();
  const delivery = sub > 0 ? 29 : 0;
  const gst = Math.round(sub * 0.05);
 
 
  const earnedCoins =
  Math.floor(sub / 10);
  const studentDiscount =
  studentOffer
    ? Math.round(sub * 0.2)
    : 0;
    const grand =
    sub + delivery + gst - coinDiscount - couponDiscount - studentDiscount;
  useEffect(() => {
    if (
      localStorage.getItem(
        "couponApplied"
      ) === "true"
    ) {
      setCouponDiscount(50);
    }
  }, []);
  const applyCoupon = () => {
    if (couponApplied) return;
  
    if (
      couponCode.toUpperCase() ===
      "GHAR50"
    ) {
      setCouponDiscount(50);
  
      setCouponApplied(true);

localStorage.setItem(
  "couponApplied",
  "true"
);
  
      alert("Coupon Applied 🎉");
    } else {
      alert("Invalid Coupon");
    }
  };
  useEffect(() => {
    const fetchDefaultAddress = async () => {
      const user = auth.currentUser;
  
      if (!user) return;
  
      const q = query(
        collection(db, "addresses"),
        where("userId", "==", user.uid),
        where("isDefault", "==", true),
        limit(1)
      );
  
      const snap = await getDocs(q);
  
      if (!snap.empty) {
        setDefaultAddress(
          snap.docs[0].data()
        );
      }
    };
  
    fetchDefaultAddress();
  }, []);
  if (items.length === 0) {
    return (
      <div className="phone-frame flex flex-col bg-background">
        <TopBar title="Your Cart" />
        <div className="flex-1 flex flex-col items-center justify-center px-8 text-center">
          <div className="text-6xl mb-4">🛒</div>
          <h2 className="text-lg font-bold">Your cart is empty</h2>
          <p className="mt-1 text-sm text-muted-foreground">Add some homemade goodness</p>
          <Link to="/" className="mt-6 h-11 px-6 inline-flex items-center rounded-xl bg-primary text-primary-foreground font-semibold">Browse food</Link>
          <div className="mt-8 w-full">
            <h3 className="text-xs font-bold uppercase text-muted-foreground mb-3 text-left">Popular today</h3>
            {dishes.slice(0, 2).map((d) => (
              <Link key={d.id} to="/food/$id" params={{ id: d.id }} className="flex items-center gap-3 rounded-xl bg-card p-2 mb-2 border border-border">
                <img src={d.img} alt="" className="h-14 w-14 rounded-lg object-cover" />
                <div className="flex-1 text-left text-sm">{d.name}</div>
                <span className="text-primary font-bold text-sm">+ Add</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="phone-frame flex flex-col bg-background">
      <TopBar title={`Cart (${items.length})`} />
      <div className="flex-1 overflow-y-auto pb-4">
        <div className="px-4 pt-3 space-y-3">
          {items.map(({ dish, qty }) => (
            <div key={dish.id} className="flex gap-3 rounded-2xl bg-card p-3 shadow-[var(--shadow-soft)]">
              <img src={dish.img} alt="" className="h-16 w-16 rounded-lg object-cover" />
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-semibold leading-tight">{dish.name}</h3>
                <p className="text-[11px] text-muted-foreground">{dish.chef}</p>
                <p className="text-green-600 text-xs font-semibold">
  🛡️ AI Verified
</p>
                <div className="mt-1 font-bold text-sm">₹{dish.price * qty}</div>
              </div>
              <div className="flex items-center gap-2 self-center rounded-lg border-2 border-success/30 bg-success/5 px-2 py-1">
                <button onClick={() => dec(dish.id)} className="text-success"><Minus className="h-3.5 w-3.5" /></button>
                <span className="font-bold text-success text-sm w-3 text-center">{qty}</span>
                <button onClick={() => add(dish)} className="text-success"><Plus className="h-3.5 w-3.5" /></button>
              </div>
            </div>
          ))}
        </div>

        <div className="mx-4 mt-4 rounded-2xl border border-warning/40 bg-warning/10 p-3 flex items-center gap-3">
          <Coins className="h-5 w-5 text-[oklch(0.55_0.15_60)]" />
          <div className="flex-1 text-xs">Use <b>40 coins</b> to save ₹40 on this order</div>
          <button
          onClick={() => {
            const value =
              !coinsApplied;
          
            setCoinsApplied(value);
          
            localStorage.setItem(
              "coinsApplied",
              value.toString()
            );
          }}
  className="text-xs font-bold text-primary"
>
  {coinsApplied
    ? "REMOVE"
    : "APPLY"}
</button>
        </div>

        <div className="mx-4 mt-3 rounded-2xl border border-border p-3">
  <input
    value={couponCode}
    onChange={(e) =>
      setCouponCode(
        e.target.value
      )
    }
    placeholder="Enter coupon code"
    className="w-full border rounded p-2 text-sm"
  />
<button
  onClick={applyCoupon}
  disabled={couponApplied}
  className={`mt-2 w-full rounded p-2 text-white ${
    couponApplied
      ? "bg-green-600"
      : "bg-primary"
  }`}
>
  {couponApplied
    ? "✅ Applied"
    : "Apply Coupon"}
</button>
</div>
       
       
       
<div className="mx-4 mt-4 rounded-2xl bg-purple-50 p-4">
  <h3 className="font-bold">
    👨‍👩‍👧 Parent Sponsored Meal
  </h3>

  <p className="text-sm">
    Parents can directly sponsor healthy meals for students.
  </p>

  <button
    onClick={() =>
      setSponsoredMeal(
        !sponsoredMeal
      )
    }
    className="mt-2 rounded bg-purple-600 px-3 py-1 text-white"
  >
    {sponsoredMeal
      ? "✅ Sponsored"
      : "Sponsor Meal"}
  </button>
</div>


<div className="mx-4 mt-4 rounded-2xl bg-blue-50 p-4">
  <h3 className="font-bold">
    🎓 Student Offer
  </h3>

  <p className="text-sm">
    Get 20% off on monthly meal subscriptions.
  </p>

  <button
    onClick={() =>
      setStudentOffer(
        !studentOffer
      )
    }
    className="mt-2 rounded bg-blue-600 px-3 py-1 text-white"
  >
    {studentOffer
      ? "✅ Applied"
      : "Apply"}
  </button>
</div>
        <div className="mx-4 mt-4 rounded-2xl bg-card p-4 shadow-[var(--shadow-soft)]">
          <h3 className="text-sm font-bold mb-3">Bill Details</h3>
          <div className="mx-4 mt-3 rounded-xl bg-green-100 p-3">
  
          {[["Item Total", `₹${sub}`], ["Delivery Fee", `₹${delivery}`], ["Taxes & Charges", `₹${gst}`]].map(([k, v]) => (

            <div key={k} className="flex justify-between py-1 text-sm text-muted-foreground"><span>{k}</span><span>{v}</span></div>
          ))}
          {studentOffer && (
  <div className="flex justify-between py-1 text-sm text-green-600">
    <span>
      Student Discount
    </span>

    <span>
      -₹{studentDiscount}
    </span>
  </div>
)}
          {coinsApplied && (
            <div className="flex justify-between py-1 text-sm text-green-600">
              <span>GharCoins Discount</span>
              <span>-₹40</span>
            </div>
          )}
          {couponDiscount > 0 && (
            <div className="flex justify-between py-1 text-sm text-green-600">
              <span>Coupon Discount</span>
              <span>-₹{couponDiscount}</span>
            </div>
          )}

          <div className="mt-2 flex justify-between border-t border-border pt-2 text-base font-bold"><span>To Pay</span><span>₹{grand}</span></div>
        </div>
      </div>
        <div className="mx-4 mt-3 rounded-xl bg-green-100 p-3">
        <p className="text-sm font-semibold">
  🎉 You'll earn {earnedCoins} GharCoins on this order
</p>
</div>
        <div className="mx-4 mt-4 rounded-2xl bg-card p-4 shadow-[var(--shadow-soft)]">
        <h3 className="text-sm font-bold">
  Delivery in 25 mins
</h3>

<p className="mt-1 text-xs text-muted-foreground">
  {defaultAddress
    ? `${defaultAddress.houseNo},
       ${defaultAddress.apartment},
       ${defaultAddress.city},
       ${defaultAddress.state}
       - ${defaultAddress.pincode}`
    : "No address selected"}
</p>

          
  <Link
  to="/addresses"
  className="mt-2 text-xs text-primary font-semibold"
>
  CHANGE
</Link>



        </div>
      </div>

      <div className="border-t border-border bg-background p-4 flex items-center gap-3">
        <div>
          <div className="text-lg font-bold">₹{grand}</div>
          <div className="text-[11px] text-muted-foreground">TOTAL</div>
        </div>
        <Link to="/checkout" className="flex-1 h-12 flex items-center justify-center rounded-xl bg-primary font-semibold text-primary-foreground shadow-[var(--shadow-glow)]">
          Proceed to Checkout →
        </Link>
      </div>
    </div>
  );
}
