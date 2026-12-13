import { createFileRoute, Link } from "@tanstack/react-router";
import { PhoneShell } from "@/components/PhoneShell";
import { TopBar } from "@/components/TopBar";
import { dishes, chefs } from "@/lib/data";
import { Heart } from "lucide-react";
import { useFavorites } from "@/lib/favorites";
import { useEffect, useState } from "react";
import {
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
export const Route = createFileRoute("/favorites")({
  component: Favorites,
});

function Favorites() {
  
  const [favoriteIds, setFavoriteIds] =
  useState<any[]>([]);
  const [favoriteChefs, setFavoriteChefs] =
  useState<any[]>([]);
  console.log("Favorites State:", favoriteIds);
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      async (user) => {
        if (!user)
          {
            console.log("no user");
            return;
          }
          console.log("User:", user.uid);
  
        const q = query(
          collection(db, "favorites"),
          where("userId", "==", user.uid)
        );
  
        const snap = await getDocs(q);
  
        const data = snap.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
  
        console.log("Favorites:", data);
  
        setFavoriteIds(data);

        const chefQuery = query(
          collection(db, "favoriteChefs"),
          where("userId", "==", user.uid)
        );
        
        const chefSnap = await getDocs(chefQuery);
        
        const chefData = chefSnap.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        
        setFavoriteChefs(chefData);
      }
    );
  
    
    return () => unsubscribe();
  }, []);

  return (
    <PhoneShell>
      <TopBar title="My Favorites" />

      <div className="p-4">
        <h2 className="mb-3 text-lg font-bold">❤️ Favorite Dishes</h2>

        <div className="space-y-3">
          {favoriteIds.length === 0 ? (
            <div className="rounded-2xl border border-border p-6 text-center">
              <h3 className="font-semibold">No favorites yet ❤️</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Tap the heart icon on any dish to add it here.
              </p>
            </div>
          ) : (
            favoriteIds.map((dish: any) => (
              <div
                key={dish.id}
                className="flex items-center gap-3 rounded-2xl bg-card p-3 border border-border"
              >
                {dish.imageUrl ? (
  <img
    src={dish.imageUrl}
    alt={dish.dishName}
    className="h-16 w-16 rounded-xl object-cover"
  />
) : (
  <div className="h-16 w-16 rounded-xl bg-gray-200 flex items-center justify-center">
    🍽️
  </div>
)}

                <div className="flex-1">
                  <h3 className="font-semibold">
                    {dish.dishName}
                  </h3>

                  <p className="text-xs text-muted-foreground">
                    {dish.chefName}
                  </p>

                  <p className="text-sm font-bold text-primary">
                    ₹{dish.price}
                  </p>
                </div>

                <Heart className="h-5 w-5 fill-red-500 text-red-500" />
              </div>
            ))
          )}
        </div>

        <h2 className="mt-6 mb-3 text-lg font-bold">
          👩‍🍳 Favorite Home Chefs
        </h2>

        <div className="space-y-3">
        {favoriteChefs.length === 0 ? (
  <div className="rounded-2xl border border-border p-4 text-center">
    No favorite chefs yet 👩‍🍳
  </div>
) : (
  favoriteChefs.map((chef: any) => (
            <div
              key={chef.id}
              className="flex items-center gap-3 rounded-2xl bg-card p-3 border border-border"
            >
              <img
                src={chef.avatar}
                alt={chef.name}
                className="h-14 w-14 rounded-full object-cover"
              />

              <div className="flex-1">
                <h3 className="font-semibold">{chef.name}</h3>
                <p className="text-xs text-muted-foreground">
                  {chef.speciality}
                </p>
              </div>

              <Heart className="h-5 w-5 fill-red-500 text-red-500" />
            </div>
          ))
          )}
        </div>

        <Link
          to="/"
          className="mt-6 block rounded-xl bg-primary text-center py-3 font-semibold text-primary-foreground"
        >
          Explore More Food
        </Link>
      </div>
    
    </PhoneShell>
  );

}