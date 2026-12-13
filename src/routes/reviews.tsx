import { createFileRoute } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import { Star, Camera } from "lucide-react";
import { useState } from "react";
import { auth, db } from "@/lib/firebase";
import {
  addDoc,
  collection,
  serverTimestamp,
} from "firebase/firestore";
import { useNavigate } from "@tanstack/react-router";
import { useRewards } from "@/lib/rewards";


export const Route = createFileRoute("/reviews")({ component: Reviews });

function Reviews() {
  const [claimed, setClaimed] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const addCoins = useRewards((s) => s.addCoins);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const user = auth.currentUser;
  const search: any = Route.useSearch();
  const orderData = search.order;
  console.log("ORDER DATA:", orderData);
  const [stars, setStars] = useState(5);
  const [review, setReview] = useState("");
  const navigate = useNavigate();

  
  const submitReview = async () => {
    try {
      let photoUrl = "";

if (photo) {
  const formData = new FormData();

  formData.append("file", photo);
  formData.append("upload_preset", "Dish-Images");

  const response = await fetch(
    "https://api.cloudinary.com/v1_1/dqnkdh2ku/image/upload",
    {
      method: "POST",
      body: formData,
    }
  );

  const data = await response.json();

  photoUrl = data.secure_url;
}
      await addDoc(collection(db, "reviews"), {
        userId: auth.currentUser?.uid,
        orderId: orderData?.orderId || "",
        dishName: orderData?.dishName || "",
        chefId: orderData?.chefId || "",
        chefName: orderData?.chefName || "",
        rating: stars,
        review,
        tags: selectedTags,
        photoUrl,
        createdAt: serverTimestamp(),
      });
      addCoins(5);

      alert("Review Submitted Successfully 🎉\n+5 Coins Earned");
      
      navigate({ to: "/orders" });
    } catch (error: any) {
      console.error("Review Error",error);
      alert(error.message);
    }
  };


  return (
    <div className="phone-frame flex flex-col bg-background">
      <TopBar title="Rate your order" />
      <div className="px-4 pt-4 pb-4">
        <div className="flex items-center gap-3 rounded-2xl bg-card border border-border p-3">
        <div className="flex-1 text-sm">
        <div className="font-semibold">
  {orderData?.dishName || "Your Order"}
</div>

<div className="text-[11px] text-muted-foreground">
 Order ID: {orderData?.orderId?.slice(0, 6) || "Review your order"}
</div>
</div>
          </div>
        </div>

        <div className="mt-6 text-center">
          <h2 className="text-base font-bold">How was your meal?</h2>
          <div className="mt-3 flex justify-center gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} onClick={() => setStars(n)}>
                <Star className={`h-10 w-10 transition ${n <= stars ? "fill-warning text-warning" : "text-border"}`} />
              </button>
            ))}
          </div>
          <p className="mt-2 text-sm font-semibold text-primary">{["Bad", "Poor", "Okay", "Good", "Amazing!"][stars - 1]}</p>
        </div>

        <div className="mt-5">
          <h3 className="text-xs font-bold uppercase text-muted-foreground mb-2">What was great?</h3>
          <div className="flex flex-wrap gap-2">
            {["Tasty 🤤", "Hot & Fresh 🔥", "Homemade feel 🏡", "Good portion", "Quick delivery 🚀", "Healthy 🌿"].map((t, i) => (
            <button
            key={t}
            onClick={() => {
              if (selectedTags.includes(t)) {
                setSelectedTags(
                  selectedTags.filter((tag) => tag !== t)
                );
              } else {
                setSelectedTags([...selectedTags, t]);
              }
            }}
            className={`rounded-full border px-3 py-1.5 text-xs font-medium ${
              selectedTags.includes(t)
                ? "border-primary bg-primary/10 text-primary"
                : "border-border bg-card"
            }`}
          >
            {t}
          </button>
            ))}
          </div>
        </div>
        <div className="mt-4 rounded-xl bg-green-50 border border-green-200 p-3">
  <h3 className="font-semibold">🛡️ AI Verified Meal</h3>
  <p className="text-xs">Health Score: 92/100</p>
  <p className="text-xs">Oil Usage: Low</p>
  <p className="text-xs">Protein: High</p>
</div>

<textarea
  value={review}
  onChange={(e) => setReview(e.target.value)}
  placeholder="Write a review for the chef…"
  className="mt-4 w-full h-24 rounded-xl border border-border bg-card p-3 text-sm outline-none focus:border-primary resize-none"
/>

      
<input
  type="file"
  accept="image/*"
  onChange={(e) =>
    setPhoto(e.target.files?.[0] || null)
  }
  className="hidden"
  id="review-photo"
/>
<label
  htmlFor="review-photo"
  className="mt-2 flex items-center gap-2 text-xs font-semibold text-primary cursor-pointer"
>
  <Camera className="h-4 w-4" />
  {photo ? photo.name : "Add a photo"}
</label>
<button
  disabled={claimed}
  onClick={() => {
    addCoins(5);
    setClaimed(true);
    alert("🎉 +5 GharCoins Added");
  }}
  className="mt-4 w-full rounded-xl bg-warning/10 border border-warning/30 p-3 text-center font-semibold"
>
  {claimed ? "✅ Coins Claimed" : "💰 Claim 5 GharCoins"}
</button>

<button 

  onClick={submitReview}
  className="mt-6 h-12 w-full rounded-xl bg-primary font-semibold text-primary-foreground shadow-[var(--shadow-glow)]">
  Submit Review
</button>
        
      </div>
    
  );
}
