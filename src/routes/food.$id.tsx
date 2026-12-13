import { createFileRoute, useParams, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db, auth } from "@/lib/firebase";
import { useCart } from "@/lib/cart";
import { ArrowLeft, Heart, Star, Clock, Leaf, Plus, Minus } from "lucide-react";
import {
  collection,
  getDocs,
  query,
  where,
  addDoc,
  deleteDoc,
} from "firebase/firestore";



export const Route = createFileRoute("/food/$id")({ component: Food });

function Food() {
  const [isFavorite, setIsFavorite] =
  useState(false);
  const [dish, setDish] = useState<any>(null);
  const { id } = useParams({ from: "/food/$id" });

  const [reviews, setReviews] = useState<any[]>([]);
  const [extras, setExtras] = useState({
    ghee: true,
    roti: false,
    dahi: false,
  });
  const extraPrice =
  (extras.ghee ? 15 : 0) +
  (extras.roti ? 20 : 0) +
  (extras.dahi ? 10 : 0);


  const finalPrice =
  (dish?.price || 0) +
  extraPrice;


  const nav = useNavigate();
  const { items, add, dec } = useCart();
  const item = items.find((i) => i.dish.id === dish?.id);

  useEffect(() => {
    const fetchDish = async () => {
      const docRef = doc(db, "dishes", id);
  
      const snapshot = await getDoc(docRef);
  
      if (snapshot.exists()) {
        setDish({
          id: snapshot.id,
          ...snapshot.data(),
        });
      }
  
      const reviewsQuery = query(
        collection(db, "reviews"),
        where("dishId", "==", id)
      );
  
      const reviewsSnap =
        await getDocs(reviewsQuery);
  
      setReviews(
        reviewsSnap.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }))
      ); 

      const user = auth.currentUser;
  
      if (user) {
        const favQuery = query(
          collection(db, "favorites"),
          where("userId", "==", user.uid),
          where("dishId", "==", id)
        );
  
        const favSnap = await getDocs(
          favQuery
        );
  
        setIsFavorite(
          !favSnap.empty
        );
      }
    };
  
    fetchDish();
  }, [id]);


  const toggleFavorite = async () => {
    console.log("CLICKED");
  
    const user = auth.currentUser;
  
    if (!user) {
      alert("Please login");
      return;
    }
  
    const q = query(
      collection(db, "favorites"),
      where("userId", "==", user.uid),
      where("dishId", "==", id)
    );
  
    const snap = await getDocs(q);
  
    console.log("Found:", snap.size);
  
    if (!snap.empty) {
      console.log("Removing");
  
      await deleteDoc(snap.docs[0].ref);
  
      setIsFavorite(false);
  
      return;
    }
  
    console.log("Adding");
  
    await addDoc(
      collection(db, "favorites"),
      {
        userId: user.uid,
        dishId: id,
        dishName: dish.name,
        price: dish.price,
        imageUrl:
        dish.imageUrl ||
        dish.img ||
        "",
        createdAt: new Date(),
      }
    );
  
    setIsFavorite(true);
  };

  
    if (!dish) {
      return <div>Loading...</div>;
    }
  
    return (

    <div className="phone-frame flex flex-col bg-background">
      <div className="relative h-72">
        <img src={
    dish.imageUrl ||
    dish.img ||
    "https://placehold.co/600x400?text=Food"
  }
  alt={dish.name} className="h-full w-full object-cover" />
        <div className="absolute inset-x-0 top-0 flex items-center justify-between p-3">
          <Link to="/" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/95"><ArrowLeft className="h-5 w-5" /></Link>
          <button
  onClick={toggleFavorite}
  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/95"
>
  <Heart
    className={`h-4 w-4 ${
      isFavorite
        ? "fill-red-500 text-red-500"
        : "text-gray-500"
    }`}
  />
</button>
        </div>
      </div>

      <div className="flex-1 -mt-5 rounded-t-3xl bg-background px-5 pt-5 pb-32">
        <div className="flex items-center gap-2">
          <span className={`flex h-5 w-5 items-center justify-center rounded border-2 ${dish.veg ? "border-success" : "border-destructive"}`}>
            <span className={`h-2 w-2 rounded-full ${dish.veg ? "bg-success" : "bg-destructive"}`} />
          </span>
          <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{dish.category}</span>
          {dish.healthy && (
            <span className="ml-auto flex items-center gap-1 rounded-full bg-success/15 px-2 py-0.5 text-[11px] font-bold text-success">
              <Leaf className="h-3 w-3" /> Healthy Homemade
            </span>
          )}
        </div>
        <h1 className="mt-2 text-2xl font-bold">{dish.name}</h1>

        <Link to="/chef/$id" params={{ id: dish.chefId }} className="mt-2 inline-flex items-center gap-2 text-sm text-primary font-semibold">
          by {dish.chefName} →
        </Link>

        <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1 font-bold text-success"><Star className="h-3.5 w-3.5 fill-success" /> {dish.rating} ({reviews.length} Reviews)</span>
          <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {dish.deliveryTime} min</span>
        </div>

        <p className="mt-4 text-sm text-muted-foreground leading-relaxed">{dish.description}</p>

<div className="mt-5 rounded-2xl border border-border bg-card p-4">
  <h3 className="text-sm font-bold mb-2">
    Customize
  </h3>

  <label className="flex items-center justify-between py-2">
    <span>Extra ghee (+₹15)</span>

    <input
      type="checkbox"
      checked={extras.ghee}
      onChange={(e) =>
        setExtras({
          ...extras,
          ghee: e.target.checked,
        })
      }
    />
  </label>

  <label className="flex items-center justify-between py-2">
    <span>Extra roti (+₹20)</span>

    <input
      type="checkbox"
      checked={extras.roti}
      onChange={(e) =>
        setExtras({
          ...extras,
          roti: e.target.checked,
        })
      }
    />
  </label>

  <label className="flex items-center justify-between py-2">
    <span>Extra dahi (+₹10)</span>

    <input
      type="checkbox"
      checked={extras.dahi}
      onChange={(e) =>
        setExtras({
          ...extras,
          dahi: e.target.checked,
        })
      }
    />
  </label>
</div>

      
      
{dish.aiVerified && (
  <section className="mt-5 rounded-2xl border border-blue-200 bg-blue-50 p-4">

    <h3 className="mb-3 text-base font-bold text-blue-700">
      🤖 AI Health Report
    </h3>

    <div className="grid grid-cols-2 gap-3 text-sm">

      <div>
        <p className="text-muted-foreground">Health Score</p>
        <p className="font-bold">
          {dish.healthScore || 92}/100
        </p>
      </div>

      <div>
        <p className="text-muted-foreground">Hygiene</p>
        <p className="font-bold">
          {dish.hygieneScore || 98}%
        </p>
      </div>

      <div>
        <p className="text-muted-foreground">Protein</p>
        <p className="font-bold">
          {dish.protein || "18g"}
        </p>
      </div>

      <div>
        <p className="text-muted-foreground">Calories</p>
        <p className="font-bold">
          {dish.calories || "420 kcal"}
        </p>
      </div>

      <div>
        <p className="text-muted-foreground">Oil Usage</p>
        <p className="font-bold">
          {dish.oilUsage || "Low"}
        </p>
      </div>

      <div>
        <p className="text-muted-foreground">Preservatives</p>
        <p className="font-bold text-green-600">
          {dish.preservatives || "None"}
        </p>
      </div>

    </div>

    <div className="mt-4 border-t pt-3 text-sm">
      <p>
        <b>👨‍🍳 Chef:</b> {dish.chefName}
      </p>

      <p className="mt-1">
        <b>🥗 Ingredients:</b>{" "}
        {dish.ingredients || "Not Available"}
      </p>

      <p className="mt-1">
        <b>⚠️ Allergens:</b>{" "}
        {dish.allergens || "None"}
      </p>

      <p
        className={`mt-2 font-semibold ${
          dish.available
            ? "text-green-700"
            : "text-red-700"
        }`}
      >
        {dish.available
          ? "✅ Available Now"
          : "❌ Currently Unavailable"}
      </p>
    </div>

  </section>
)}





















      

    
        <h3 className="mt-6 text-sm font-bold">
  Reviews ({reviews.length})
</h3>

{reviews.map((review) => (
  <div
    key={review.id}
    className="mt-3 rounded-xl bg-card p-3 border border-border"
  >
    <div className="flex items-center justify-between text-xs">
      <span className="font-semibold">
        {review.userName || "User"}
      </span>

      <span className="text-success font-bold">
        ★ {review.rating}
      </span>
    </div>

    <p className="mt-1 text-xs text-muted-foreground">
      {review.review}
    </p>
  </div>
))}
{reviews.length === 0 && (
  <div className="mt-3 text-sm text-muted-foreground">
    No reviews yet
  </div>
)}
      </div>

      <div className="sticky bottom-0 left-0 right-0 border-t border-border bg-background p-4 flex items-center gap-3">
        {item ? (
          <div className="flex items-center gap-3 rounded-xl bg-success px-3 py-2 text-success-foreground">
            <button onClick={() => dec(dish.id)}><Minus className="h-4 w-4" /></button>
            <span className="font-bold">{item.qty}</span>
            <button onClick={() => add(dish)}><Plus className="h-4 w-4" /></button>
          </div>
        ) : (
          <div className="text-lg font-bold">₹{finalPrice}</div>
        )}
      
      <button
  disabled={!dish.available}
  onClick={() => {
    add(dish);
    nav({ to: "/cart" });
  }}
  className={`flex-1 h-12 rounded-xl font-semibold ${
    dish.available
      ? "bg-primary text-primary-foreground"
      : "bg-gray-300 text-gray-500"
  }`}
>
  {dish.available
    ? item
      ? "Go to Cart →"
      : "Add to Cart"
    : "Unavailable"}
</button>
      
      
      
      </div>
    </div>
  );
}
