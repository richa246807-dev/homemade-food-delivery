import { Link } from "@tanstack/react-router";
import { Star, Clock, MapPin, Leaf } from "lucide-react";
import type { Dish } from "@/lib/data";
import { Heart } from "lucide-react";
import { useFavorites } from "@/lib/favorites";
import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  query,
  where,
} from "firebase/firestore";

import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";

export function DishCard({ dish }: { dish: Dish }) {
  const favorites = useFavorites(
    (s) => s.favorites
  );
  console.log(
    "Favorites State:",
    favorites
  );
  const toggleFavorite = useFavorites(
    (s) => s.toggleFavorite
  );
  
  const isFavorite = (id: string) =>
    favorites.includes(id);
  console.log(
    "DISH:",
    dish.name,
    dish.id,
    isFavorite(dish.id)
  );
  const saveFavorite = async (dishId: string) => {
    try {
      const user = auth.currentUser;
  
      console.log("USER:", user);
      console.log("DISH:", dish);
  
      if (!user) {
        alert("Please login");
        return;
      }
  
      const q = query(
        collection(db, "favorites"),
        where("userId", "==", user.uid),
        where("dishId", "==", dishId)
      );
  
      const snap = await getDocs(q);
  
      if (!snap.empty) {
        await deleteDoc(snap.docs[0].ref);
        console.log("FAVORITE REMOVED");
        return;
      }
  
      await addDoc(collection(db, "favorites"), {
        userId: user.uid,
        dishName: dish.name,
        dishId: dish.id,
        chefName: (dish as any).chefName, 
        price: dish.price,
        imageUrl: dish.img || "",
        createdAt: new Date(),
      });
  
      console.log("FAVORITE SAVED SUCCESS");
    } catch (error) {
      console.error("FAVORITE ERROR:", error);
    }
  };

  return (
    <Link
      to="/food/$id"
      params={{ id: dish.id }}
      className="block overflow-hidden rounded-2xl bg-card shadow-[var(--shadow-card)] active:scale-[0.98] transition-transform"
    >
      <div className="relative aspect-[16/10] overflow-hidden">
      {dish.img ? (
  <img
    src={dish.img}
    alt={dish.name}
    loading="lazy"
    className="h-full w-full object-cover"
  />
) : (
  <div className="h-full w-full flex items-center justify-center bg-gray-100 text-gray-500">
    No Image
  </div>
)}
        <button
        onClick={async (e) => {
          e.preventDefault();
        
          toggleFavorite(dish.id);
        
          await saveFavorite(dish.id);
        }}
  className="absolute right-3 top-3 rounded-full bg-white p-2 shadow-md z-20"
>
  <Heart
    className={`h-4 w-4 ${
      isFavorite(dish.id)
        ? "fill-red-500 text-red-500"
        : "text-gray-500"
    }`}
  />
</button>


<div className="absolute left-2 top-2 flex flex-wrap gap-1 max-w-[70%]">
  {(dish as any).isStreetFood && (
    <span className="rounded-full bg-orange-500 px-2 py-0.5 text-[10px] font-bold text-white">
      🌮 Street Food
    </span>
  )}

  {(dish as any).isNeighborFood && (
    <span className="rounded-full bg-green-600 px-2 py-0.5 text-[10px] font-bold text-white">
      🏡 Neighbor
    </span>
  )}

  <span
    className={`flex h-5 w-5 items-center justify-center rounded border-2 bg-white ${
      dish.veg
        ? "border-success"
        : "border-destructive"
    }`}
  >
    <span
      className={`h-2 w-2 rounded-full ${
        dish.veg
          ? "bg-success"
          : "bg-destructive"
      }`}
    />
  </span>

  {dish.healthy && (
    <span className="flex items-center gap-1 rounded-full bg-success px-2 py-0.5 text-[10px] font-semibold text-success-foreground">
      <Leaf className="h-2.5 w-2.5" />
      Healthy
    </span>
  )}
</div>
{(dish as any).aiVerified && (
  <span className="absolute bottom-2 left-2 rounded-full bg-blue-600 px-2 py-1 text-[10px] font-bold text-white">
    🛡 AI Verified
  </span>
)}
</div>
      <div className="p-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-sm leading-tight">{dish.name}</h3>
          <div className="text-right">
  {(dish as any).discount > 0 && (
    <div className="text-[10px] text-muted-foreground line-through">
      ₹{(dish as any).originalPrice}
    </div>
  )}

  <div className="font-bold text-sm">
    ₹{dish.price}
  </div>

  {(dish as any).discount > 0 && (
    <div className="text-[10px] text-green-600 font-semibold">
      {(dish as any).discount}% OFF
    </div>
  )}
</div>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">👨‍🍳 {(dish as any).chefName || dish.chef}</p>
        <p className="text-[11px] text-muted-foreground">
  🏠 {(dish as any).kitchenName}
</p>
        <div className="mt-2 flex items-center gap-3 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1 font-medium text-success">
            <Star className="h-3 w-3 fill-success" /> {dish.rating}
          </span>
          <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{(dish as any).deliveryTime || dish.time || "25 mins"}</span>
          <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{(dish as any).city || dish.distance || "Nearby"}</span>
        </div>
      </div>
    </Link>
    
  );
  
}
