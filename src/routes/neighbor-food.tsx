import { TopBar } from "@/components/TopBar";
import { DishCard } from "@/components/DishCard";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { db, auth } from "@/lib/firebase";
import {
  collection,
  getDocs,
  query,
  where,
  limit,
} from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";

export const Route = createFileRoute("/neighbor-food")({
  component: NeighborFood,
});

function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
) {
  const R = 6371;

  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;

  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function NeighborFood() {
  const [dishes, setDishes] = useState<any[]>([]);
  const [nearbyRadius, setNearbyRadius] = useState("5");
  const [loading, setLoading] = useState(true);
  const [hasAddress, setHasAddress] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setLoading(true);

      try {
        if (!user) {
          setHasAddress(false);
          setDishes([]);
          return;
        }

        // 1. Customer ki default saved location
        const addressQuery = query(
          collection(db, "addresses"),
          where("userId", "==", user.uid),
          where("isDefault", "==", true),
          limit(1)
        );

        const addressSnap = await getDocs(addressQuery);

        if (addressSnap.empty) {
          setHasAddress(false);
          setDishes([]);
          return;
        }

        const address = addressSnap.docs[0].data();

        const customerLat = Number(address.latitude);
        const customerLng = Number(address.longitude);

        if (
          !Number.isFinite(customerLat) ||
          !Number.isFinite(customerLng)
        ) {
          setHasAddress(false);
          setDishes([]);
          return;
        }

        setHasAddress(true);

        // 2. Approved, active and open chefs
        const chefQuery = query(
          collection(db, "chefs"),
          where("status", "==", "approved"),
          where("isActive", "==", true),
          where("isOpen", "==", true)
        );

        // 3. Available dishes
        const dishQuery = query(
          collection(db, "dishes"),
          where("available", "==", true)
        );

        const [chefSnap, dishSnap] = await Promise.all([
          getDocs(chefQuery),
          getDocs(dishQuery),
        ]);

        const chefs: any[] = chefSnap.docs.map((chefDoc) => ({
          id: chefDoc.id,
          ...chefDoc.data(),
        }));
       
       
       

        const allDishes = dishSnap.docs.map((dishDoc) => ({
          id: dishDoc.id,
          ...dishDoc.data(),
        }));

        
        const nearbyDishes = allDishes
          .map((dish: any) => {
            // Street food ko Neighbor Food mein nahi dikhana
            if (dish.isStreetFood === true) return null;
        
            
            // Only available dishes
            if (dish.available !== true) return null;
            
            // If status exists, it must be approved
            if (
              dish.status &&
              dish.status !== "approved"
            ) {
              return null;
            }
          // Dish ka actual chef ID
            const chef = chefs.find(
              (c: any) =>
                c.id === dish.chefId ||
                c.uid === dish.chefId
            );
        
            if (!chef) return null;
        
            const chefLat = Number(chef.latitude);
            const chefLng = Number(chef.longitude);
        
            if (
              !Number.isFinite(chefLat) ||
              !Number.isFinite(chefLng)
            ) {
              return null;
            }
        
            const distance = calculateDistance(
              customerLat,
              customerLng,
              chefLat,
              chefLng
            );
        
            return {
              ...dish,
              distance,
              chefName: chef.name,
              kitchenName: chef.kitchenName,
            };
          })
          .filter(
            (dish: any) =>
              dish !== null &&
              dish.distance <= Number(nearbyRadius)
          )
          .sort(
            (a: any, b: any) =>
              a.distance - b.distance
          );
        
        setDishes(nearbyDishes);
        

        
      } catch (error) {
        console.error("Neighbor food error:", error);
        setDishes([]);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [nearbyRadius]);

  return (
    <div className="phone-frame flex flex-col bg-background">
      <TopBar title="🏡 Neighbor Food" />

      <div className="p-4">
        <div className="rounded-2xl bg-green-50 border border-green-200 p-4 mb-5">
          <h2 className="font-bold text-lg">
            Homemade Food Near You
          </h2>

          <p className="text-sm text-muted-foreground">
            Fresh food prepared by verified home chefs in your neighborhood.
          </p>
        </div>

        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-bold">Nearby Homemade Dishes</h3>
            <p className="text-xs text-muted-foreground">
              Food from kitchens around you
            </p>
          </div>

          <select
            value={nearbyRadius}
            onChange={(e) => setNearbyRadius(e.target.value)}
            className="border rounded-lg px-2 py-2 text-sm bg-background"
          >
            <option value="2">2 km</option>
            <option value="5">5 km</option>
            <option value="10">10 km</option>
            <option value="25">25 km</option>
          </select>
        </div>

        {loading ? (
          <p className="text-center py-10 text-muted-foreground">
            Finding nearby homemade food...
          </p>
        ) : !hasAddress ? (
          <div className="text-center py-10">
            <p className="font-semibold">
              Location not available
            </p>
            <p className="text-sm text-muted-foreground mt-2">
              Please add a default address with GPS location in your profile.
            </p>
          </div>
        ) : dishes.length === 0 ? (
          <div className="text-center py-10">
            <p className="font-semibold">
              No nearby dishes found
            </p>
            <p className="text-sm text-muted-foreground mt-2">
              No available home chef dishes found within {nearbyRadius} km.
              Try increasing your radius.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {dishes.map((dish) => (
              <div key={dish.id}>
                <DishCard dish={dish} />

                <p className="flex items-center gap-1 text-xs text-green-700 font-medium mt-2">
                  <span>📍</span>
                  {dish.distance < 1
                    ? `${Math.round(dish.distance * 1000)} m away`
                    : `${dish.distance.toFixed(1)} km away`}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
