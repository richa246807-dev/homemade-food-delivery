import { auth, db } from "@/lib/firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import {  useNavigate } from "@tanstack/react-router";
import { createFileRoute, Link } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import { useCart } from "@/lib/cart";
import { MapPin, Wallet, CreditCard, Banknote, Smartphone, Check } from "lucide-react";
import { useState } from "react";
import { getDocs, query, where, limit } from "firebase/firestore";
import { useEffect } from "react";
import { doc, getDoc } from "firebase/firestore";
import { updateDoc } from "firebase/firestore";
import { deleteDoc } from "firebase/firestore";


export const Route = createFileRoute("/checkout")({
  validateSearch: (search) => ({
    parentPlan: search.parentPlan as string | undefined,
  
    
  }),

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
  const [parentDraft, setParentDraft] = useState<any>(null);
  const [parentTotal, setParentTotal] = useState(0);
  const parentPlanData = Route.useSearch();
  const [instructions,setInstructions] =
  useState("");
  const [defaultAddress, setDefaultAddress] = useState<any>(null);
  const [coupon, setCoupon] = useState("");
const [discount, setDiscount] = useState(0);
  const [pay, setPay] = useState("upi");
  const [placing, setPlacing] =
  useState(false);


 
const { items, clear } = useCart();





const subtotal = useCart((s) => s.total());
const { parentPlan } = Route.useSearch();

const grand =
parentPlan === "true"
? 0
: subtotal + 29 + Math.round(subtotal * 0.05) - discount;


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

      console.log("Address Docs:", snap.size);
      if (!snap.empty) {
        console.log(
          "DEFAULT ADDRESS FETCHED:",
          snap.docs[0].data()
        );

        setDefaultAddress(
          snap.docs[0].data()
        );
      }
    };
  
    fetchDefaultAddress();
    
  }, []);

  const applyCoupon = async () => {
    if (discount > 0) {
      alert("Coupon already applied");
      return;
    }
    console.log("Coupon:", coupon);
    const q = query(
      collection(db, "coupons"),
      where("code", "==", coupon)
    );
    
    const snap = await getDocs(q);
    console.log("Documents:", snap.size);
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
  
    alert(
      `Coupon Applied! ₹${data.discount} Off`
    );
  };


const handlePlaceOrder = async () => {

  console.log("FIRST DISH:", items[0]?.dish);
  console.log("Cart Items Full:", items);
  if (!defaultAddress) {
    alert("Please select delivery address");
    setPlacing(false);
    return;
  }
if (placing) return;

setPlacing(true);
if (!parentPlan && items.length === 0) {
  alert("Cart is Empty");
  setPlacing(false);
  return;
}




  console.log(items[0]);


console.log(items[0]?.dish);
  console.log("user:",auth.currentUser);
  console.log("Cart Items:", items);
console.log("Chef ID:", items[0]?.dish?.chefId);
console.log("Grand Total:", grand);
console.log("Coupon:", coupon);
console.log("Discount:", discount);
  try {
    const user = auth.currentUser;

    if (!user) {
      alert("Please login first");
      return;
    }
    console.log("CART ITEMS:", items);
    console.log("FIRST DISH:", items[0]?.dish);
    const userDoc = await getDoc(
      doc(db, "users", user.uid)
    );
    const userData = userDoc.data();

    
    const draftSnap = await getDoc(
      doc(db, "parentDrafts", user.uid)
    );
    
    if (draftSnap.exists()) {
      setParentDraft(draftSnap.data());
      setParentTotal(
        Number(draftSnap.data().totalPrice || 0)
      );
    }
   
   
   
   
   
   
   
   
    
    const draft = draftSnap.data();
    if (parentPlan === "true") {
      setParentTotal(Number(draft.totalPrice || 0));
    }
    const finalAmount =
  parentPlan === "true"
    ? Number(draft.totalPrice || 0)
    : grand;
    if (parentPlan) {

      await addDoc(
        collection(db, "parentSubscriptions"),
        {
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
          
          amount: finalAmount,
    
        
          status: "Active",
    
          createdAt: serverTimestamp(),
        }
      );
    
      await deleteDoc(
        doc(db, "parentDrafts", user.uid)
      );
      await addDoc(
        collection(db, "notifications"),
        {
          userId: user.uid,
          title: "Parent Subscription Activated",
          message:
            "Student meal plan has been activated successfully 🎉",
          read: false,
          createdAt: serverTimestamp(),
        }
      );
    
      alert("Subscription Created Successfully");
    
      navigate({
        to: "/parent-subscription",
      });
    
      return;
    }
    await addDoc(collection(db, "orders"), {
      userId: user.uid,
      chefId: items[0]?.dish?.chefId || null,
      chefName: (items[0]?.dish as any)?.chefName || "",
      customerName: defaultAddress?.fullName || "",
      orderNumber: `GKK${Date.now()}`,
      customerPhone:defaultAddress?.phone || "",
      customerAddress: userData?.address,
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
  instructions    
    });
    await addDoc(
      collection(db, "notifications"),
      {
        userId: user.uid,
        title: "Order Placed",
        message:
          "Your order has been placed successfully 🎉",
        icon: "🛒",
        read: false,
        createdAt: new Date(),
      }
    );
    const earnedCoins =
  Math.round(grand / 10);

await updateDoc(
  doc(db, "users", user.uid),
  {
    coins:
      (userData?.coins || 0) +
      earnedCoins,
  }
);
    clear();

    alert("Order placed successfully!");
    navigate({ to: "/tracking" });
  } catch (error:any) {
    console.error("Order ERROR:",error);
    alert(error.message);
  } finally {

    setPlacing(false);
  
  }
};
console.log(
  "CURRENT DEFAULT ADDRESS:",
  defaultAddress
);

const draftSnap = await getDoc(
  doc(db, "parentDrafts", user.uid)
);

if (draftSnap.exists()) {
  const draft = draftSnap.data();

  setParentDraft(draft);
  setParentTotal(Number(draft.totalPrice || 0));
}
  return (
    <div className="phone-frame flex flex-col bg-background">
      <TopBar title="Checkout" />
      <div className="flex-1 overflow-y-auto px-4 pb-4 pt-3 space-y-4">
      
        <section className="rounded-2xl bg-card p-4 shadow-[var(--shadow-soft)]">
          <div className="flex items-center gap-2 text-xs font-bold uppercase text-muted-foreground mb-2"><MapPin className="h-3.5 w-3.5 text-primary" /> Delivery Address</div>
          <div className="font-semibold text-sm">
  {defaultAddress?.addressType} · {defaultAddress?.fullName}
</div>

<p className="mt-1 text-xs text-muted-foreground">
  {defaultAddress?.houseNo}, {defaultAddress?.apartment}
</p>

<p className="mt-1 text-xs text-muted-foreground">
  {defaultAddress?.landmark}
</p>

<p className="mt-1 text-xs text-muted-foreground">
  {defaultAddress?.city}, {defaultAddress?.state} - {defaultAddress?.pincode}
</p>

<p className="mt-1 text-xs">
  📱 +91 {defaultAddress?.phone}
</p>
        </section>
        <Link
  to="/addresses"
  className="mt-3 inline-block text-primary text-sm font-semibold"
>
  Change Address →
</Link>

        <section className="rounded-2xl bg-card p-4 shadow-[var(--shadow-soft)]">
  <h3 className="text-xs font-bold uppercase text-muted-foreground mb-2">
    Apply Coupon
  </h3>

  <div className="flex gap-2">
    <input
      value={coupon}
      onChange={(e) =>
        setCoupon(e.target.value)
      }
      placeholder="Enter Coupon Code"
      className="flex-1 rounded-lg border border-border px-3 py-2"
    />

    <button
      onClick={applyCoupon}
      className="px-4 rounded-lg bg-primary text-white"
    >
      Apply
    </button>
  </div>
  {discount > 0 && (
  <div className="mt-2 rounded-lg bg-green-100 p-2 text-green-700 text-sm">
    ✅ {coupon.toUpperCase()} Applied
  </div>
)}

{discount > 0 && (
  <button
    onClick={() => {
      setDiscount(0);
      setCoupon("");
    }}
    className="mt-2 text-red-500 text-sm"
  >
    Remove Coupon
  </button>
)}
</section>

{parentPlanData.parentPlan === "true" && (
  <section className="rounded-2xl bg-blue-50 border border-blue-200 p-4">
    <h3 className="font-bold text-lg">
      👨‍👩‍👧 Parent Meal Subscription
    </h3>

    <p>👨 Student: {parentDraft.studentName}</p>

<p>📅 Duration: {parentDraft.duration}</p>

<p>🍱 Meals: {parentDraft.meals}</p>

<p>🥗 Food: {parentDraft.foodPreference}</p>

<p>👨‍🍳 Chef: {parentDraft.preferredChefName}</p>


    

    

    

    
  </section>
)}


        <section className="rounded-2xl bg-card p-4 shadow-[var(--shadow-soft)]">
          <h3 className="text-xs font-bold uppercase text-muted-foreground mb-3">Payment Method</h3>
          <div className="space-y-2">
            {methods.map((m) => {
              const Icon = m.icon;
              const active = pay === m.id;
              return (
                <button key={m.id} onClick={() => setPay(m.id)} className={`w-full flex items-center gap-3 rounded-xl border-2 p-3 text-left transition ${active ? "border-primary bg-primary/5" : "border-border"}`}>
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
        <div className="rounded-2xl bg-card p-4">
  <div className="flex justify-between">
    <span>Subtotal</span>
    <span>₹{subtotal}</span>
  </div>

  <div className="flex justify-between">
    <span>Delivery Fee</span>
    <span>₹29</span>
  </div>

  <div className="flex justify-between">
    <span>Taxes</span>
    <span>₹{Math.round(subtotal * 0.05)}</span>
  </div>

  {discount > 0 && (
    <div className="flex justify-between text-green-600">
      <span>Coupon ({coupon})</span>
      <span>-₹{discount}</span>
    </div>
  )}

  <div className="mt-2 border-t pt-2 flex justify-between font-bold">
    <span>Total</span>
    <span>₹{parentPlan === "true" ? parentTotal : grand}</span>
  </div>
</div>


<section className="rounded-2xl bg-card p-4 shadow-[var(--shadow-soft)]">
  <h3 className="text-sm font-bold mb-3">
    👨‍🍳 Instructions for Chef
  </h3>

 
 
  <textarea
  value={instructions}
  onChange={(e) =>
    setInstructions(e.target.value)
  }
  placeholder="Less spicy, no onion, extra roti..."
  className="w-full h-20 resize-none rounded-xl border border-border bg-background px-3 py-3 text-sm outline-none"
/>
 
<div className="mt-3 flex flex-wrap gap-2">

{[
  "🌶 Less Spicy",
  "🧅 No Onion",
  "🧄 No Garlic",
  "🍞 Extra Roti",
  "🥛 Extra Dahi",
  "🧈 Extra Ghee",
].map((item) => (
  <button
    key={item}
    onClick={() =>
      setInstructions((prev) =>
        prev.includes(item)
          ? prev
          : `${prev} ${item}`.trim()
      )
    }
    className="rounded-full bg-muted px-3 py-1 text-xs hover:bg-primary hover:text-white"
  >
    {item}
  </button>
))}

</div>
</section>

<div className="rounded-2xl bg-green-50 border border-green-200 p-4">
  <h3 className="font-semibold text-green-700">
    🎁 Rewards
  </h3>

  <p className="mt-1 text-sm">
    You'll earn
    <span className="font-bold text-green-700">
      {" "}
      {Math.round(
  (parentPlan === "true" ? parentTotal : grand) / 10
)} GharCoins
    </span>
    {" "}after successful delivery.
  </p>
</div>
      </div>
      <div className="mx-4 mb-4 rounded-2xl bg-card p-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-lg font-bold">  ₹{parentPlan === "true" ? parentTotal : grand}</div>
            <div className="text-xs text-muted-foreground">{items.length} item(s)</div>
          </div>
          <div className="text-[11px] text-muted-foreground">TOTAL</div>
        </div>
        <div className="mt-2 text-[11px] text-green-600 font-medium">Includes taxes & discounts</div>
      </div>
        <button
  disabled={placing || !defaultAddress}
  onClick={handlePlaceOrder}
  className="mx-4 mb-4 h-12 rounded-xl bg-primary text-white font-semibold shadow-lg disabled:opacity-50"
>
  {!defaultAddress
    ? "📍 Add Address First"
    : placing
    ? "⏳ Placing Order..."
    : `🛒 Place Order • ₹${parentPlan === "true" ? parentTotal : grand}`}
</button>
  
    </div>
  
  );
}
