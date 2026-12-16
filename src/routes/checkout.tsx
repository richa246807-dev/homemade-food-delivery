import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import {
  collection,
  addDoc,
  serverTimestamp,
  getDocs,
  query,
  where,
  limit,
  doc,
  getDoc,
  updateDoc,
  deleteDoc,
} from "firebase/firestore";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import { useCart } from "@/lib/cart";
import { MapPin, Wallet, CreditCard, Banknote, Smartphone, Check } from "lucide-react";
import { useState, useEffect } from "react";

export const Route = createFileRoute("/checkout")({
  validateSearch: (
    search: Record<string, unknown>
  ): { parentPlan?: string } => {
    const value = search.parentPlan;
    return value === undefined || value === null
      ? {}
      : { parentPlan: String(value) };
  },
  component: Checkout,
});

const methods = [
  { id: "upi", label: "UPI · GPay / PhonePe", icon: Smartphone, sub: "Pay using any UPI app" },
  { id: "card", label: "Credit / Debit Card", icon: CreditCard, sub: "Visa, Mastercard, Rupay" },
  { id: "wallet", label: "GharKaKhana Wallet", icon: Wallet, sub: "Balance ₹250" },
  { id: "cod", label: "Cash on Delivery", icon: Banknote, sub: "Pay with cash" },
];

function Checkout() {
  const navigate = useNavigate();
  const { parentPlan } = Route.useSearch();
  const isParent = parentPlan === "true";

  const [parentDraft, setParentDraft] = useState<any>(null);
  const [parentTotal, setParentTotal] = useState(0);
  const [instructions, setInstructions] = useState("");
  const [defaultAddress, setDefaultAddress] = useState<any>(null);
  const [coupon, setCoupon] = useState("");
  const [discount, setDiscount] = useState(0);
  const [pay, setPay] = useState("upi");
  const [placing, setPlacing] = useState(false);

  const { items, clear } = useCart();
  const subtotal = useCart((s) => s.total());

  const grand = isParent
    ? 0
    : subtotal + 29 + Math.round(subtotal * 0.05) - discount;
  const displayTotal = isParent ? parentTotal : grand;

  // Load default address and parent draft once the user is known
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) return;

      const q = query(
        collection(db, "addresses"),
        where("userId", "==", user.uid),
        where("isDefault", "==", true),
        limit(1)
      );
      const snap = await getDocs(q);
      if (!snap.empty) setDefaultAddress(snap.docs[0].data());

      const draftSnap = await getDoc(doc(db, "parentDrafts", user.uid));
      if (draftSnap.exists()) {
        const draft = draftSnap.data();
        setParentDraft(draft);
        setParentTotal(Number(draft.totalPrice || 0));
      }
    });
    return () => unsub();
  }, []);

  const applyCoupon = async () => {
    if (discount > 0) {
      alert("Coupon already applied");
      return;
    }
    const q = query(collection(db, "coupons"), where("code", "==", coupon));
    const snap = await getDocs(q);
    if (snap.empty) {
      alert("Invalid Coupon");
      return;
    }
    const data = snap.docs[0].data();
    if (!data.active) {
      alert("Coupon Disabled");
      return;
    }
    setDiscount(data.discount);
    alert(`Coupon Applied! ₹${data.discount} Off`);
  };

  const handlePlaceOrder = async () => {
    if (placing) return;

    if (!defaultAddress) {
      alert("Please select delivery address");
      return;
    }
    if (!isParent && items.length === 0) {
      alert("Cart is Empty");
      return;
    }

    setPlacing(true);
    try {
      const user = auth.currentUser;
      if (!user) {
        alert("Please login first");
        return;
      }

      const userDoc = await getDoc(doc(db, "users", user.uid));
      const userData = userDoc.data();

      // ---- Parent subscription flow ----
      if (isParent) {
        const draftSnap = await getDoc(doc(db, "parentDrafts", user.uid));
        if (!draftSnap.exists()) {
          alert("Parent plan details not found. Please create the plan again.");
          return;
        }
        const draft = draftSnap.data();

        await addDoc(collection(db, "parentSubscriptions"), {
          userId: user.uid,
          planId: draft.planId,
          studentName: draft.studentName,
          studentPhone: draft.studentPhone,
          college: draft.college,
          hostelAddress: draft.hostelAddress,
          duration: draft.duration,
          meals: draft.meals,
          foodPreference: draft.foodPreference,
          preferredChefId: draft.preferredChefId,
          preferredChefName: draft.preferredChefName,
          selectedMenus: draft.selectedMenus,
          instructions: draft.instructions,
          startDate: draft.startDate,
          amount: Number(draft.totalPrice || 0),
          status: "Active",
          createdAt: serverTimestamp(),
        });

        await deleteDoc(doc(db, "parentDrafts", user.uid));

        await addDoc(collection(db, "notifications"), {
          userId: user.uid,
          title: "Parent Subscription Activated",
          message: "Student meal plan has been activated successfully 🎉",
          read: false,
          createdAt: serverTimestamp(),
        });

        alert("Subscription Created Successfully");
        navigate({ to: "/parent-subscription" });
        return;
      }

      // ---- Normal order flow ----
      await addDoc(collection(db, "orders"), {
        userId: user.uid,
        chefId: items[0]?.dish?.chefId || null,
        chefName: (items[0]?.dish as any)?.chefName || "",
        customerName: defaultAddress?.fullName || "",
        orderNumber: `GKK${Date.now()}`,
        customerPhone: defaultAddress?.phone || "",
        customerAddress: userData?.address || "",
        items: items.map((i) => ({
          name: i.dish.name,
          price: i.dish.price,
          qty: i.qty,
        })),
        totalAmount: grand,
        paymentMethod: pay,
        status: "Pending",
        createdAt: serverTimestamp(),
        couponCode: coupon,
        discount: discount,
        deliveryAddress: `${defaultAddress.houseNo}, ${defaultAddress.apartment}, ${defaultAddress.landmark}, ${defaultAddress.city}, ${defaultAddress.state} - ${defaultAddress.pincode}`,
        instructions,
      });

      await addDoc(collection(db, "notifications"), {
        userId: user.uid,
        title: "Order Placed",
        message: "Your order has been placed successfully 🎉",
        icon: "🛒",
        read: false,
        createdAt: new Date(),
      });

      const earnedCoins = Math.round(grand / 10);
      await updateDoc(doc(db, "users", user.uid), {
        coins: (userData?.coins || 0) + earnedCoins,
      });

      clear();
      alert("Order placed successfully!");
      navigate({ to: "/tracking" });
    } catch (error: any) {
      console.error("Order ERROR:", error);
      alert(error.message);
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="phone-frame flex flex-col bg-background">
      <TopBar title="Checkout" />
      <div className="flex-1 overflow-y-auto px-4 pb-4 pt-3 space-y-4">
        <section className="rounded-2xl bg-card p-4 shadow-[var(--shadow-soft)]">
          <div className="flex items-center gap-2 text-xs font-bold uppercase text-muted-foreground mb-2">
            <MapPin className="h-3.5 w-3.5 text-primary" /> Delivery Address
          </div>
          <div className="font-semibold text-sm">
            {defaultAddress?.addressType} · {defaultAddress?.fullName}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {defaultAddress?.houseNo}, {defaultAddress?.apartment}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">{defaultAddress?.landmark}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {defaultAddress?.city}, {defaultAddress?.state} - {defaultAddress?.pincode}
          </p>
          <p className="mt-1 text-xs">📱 +91 {defaultAddress?.phone}</p>
          <Link to="/addresses" className="mt-3 inline-block text-primary text-sm font-semibold">
            Change Address →
          </Link>
        </section>

        {!isParent && (
          <section className="rounded-2xl bg-card p-4 shadow-[var(--shadow-soft)]">
            <h3 className="text-xs font-bold uppercase text-muted-foreground mb-2">
              Apply Coupon
            </h3>
            <div className="flex gap-2">
              <input
                value={coupon}
                onChange={(e) => setCoupon(e.target.value)}
                placeholder="Enter Coupon Code"
                className="flex-1 rounded-lg border border-border px-3 py-2"
              />
              <button onClick={applyCoupon} className="px-4 rounded-lg bg-primary text-white">
                Apply
              </button>
            </div>
            {discount > 0 && (
              <p className="text-green-600 text-sm mt-2">Discount Applied: ₹{discount}</p>
            )}
          </section>
        )}

        <section className="rounded-2xl bg-card p-4 shadow-[var(--shadow-soft)]">
          <h3 className="text-xs font-bold uppercase text-muted-foreground mb-3">
            Payment Method
          </h3>
          <div className="space-y-2">
            {methods.map((m) => {
              const Icon = m.icon;
              const active = pay === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => setPay(m.id)}
                  className={`w-full flex items-center gap-3 rounded-xl border-2 p-3 text-left transition ${
                    active ? "border-primary bg-primary/5" : "border-border"
                  }`}
                >
                  <Icon className="h-5 w-5 text-primary" />
                  <div className="flex-1">
                    <div className="text-sm font-semibold">{m.label}</div>
                    <div className="text-[11px] text-muted-foreground">{m.sub}</div>
                  </div>
                  {active && <Check className="h-5 w-5 text-primary" />}
                </button>
              );
            })}
          </div>
        </section>

        {!isParent && (
          <section className="rounded-2xl bg-card p-4 shadow-[var(--shadow-soft)]">
            <h3 className="text-xs font-bold uppercase text-muted-foreground mb-2">
              Instructions for chef
            </h3>
            <textarea
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="e.g. less spicy, no onion"
              className="w-full h-16 resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none"
            />
          </section>
        )}

        {!isParent && (
          <div className="rounded-2xl bg-success/10 border border-success/30 p-3 text-xs">
            🌿 You'll earn <b>{Math.round(grand / 10)} reward coins</b> on this order.
          </div>
        )}
      </div>

      <div className="border-t border-border bg-background p-4 flex items-center gap-3">
        <div>
          <div className="text-lg font-bold">₹{displayTotal}</div>
          <div className="text-[11px] text-muted-foreground">TOTAL</div>
        </div>
        <button
          onClick={handlePlaceOrder}
          disabled={placing}
          className="flex-1 h-12 flex items-center justify-center rounded-xl bg-primary font-semibold text-primary-foreground shadow-[var(--shadow-glow)] disabled:opacity-60"
        >
          {placing ? "Placing..." : isParent ? "Activate Plan" : "Place Order"}
        </button>
      </div>
    </div>
  );
}
