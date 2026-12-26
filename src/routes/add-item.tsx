import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { db, auth } from "@/lib/firebase";
import {
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { TopBar } from "@/components/TopBar";
import { DishCard } from "@/components/DishCard";
import { MapPin } from "lucide-react";

export const Route = createFileRoute("/add-item")({
  component: StreetFood,
});

// Distance calculation in kilometres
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

function StreetFood() {
  const [streetFoods, setStreetFoods] = useState<any[]>([]);
  const [radius, setRadius] = useState(25);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [customerLocation, setCustomerLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);

  useEffect(() => {
    let unsubscribe = () => {};

    const loadStreetFood = async (userId: string) => {
      try {
        setLoading(true);
        setError("");

        // 1. Fetch customer's default address
        const addressQuery = query(
          collection(db, "addresses"),
          where("userId", "==", userId),
          where("isDefault", "==", true)
        );

        const addressSnap = await getDocs(addressQuery);

        if (addressSnap.empty) {
          setCustomerLocation(null);
          setStreetFoods([]);
          setError("Please add a default address to find nearby street food.");
          return;
        }

        const addressData = addressSnap.docs[0].data();

        if (
          typeof addressData.latitude !== "number" ||
          typeof addressData.longitude !== "number"
        ) {
          setCustomerLocation(null);
          setStreetFoods([]);
          setError("Your default address does not have GPS location. Please update it.");
          return;
        }

        const customerLat = addressData.latitude;
        const customerLon = addressData.longitude;

        setCustomerLocation({
          latitude: customerLat,
          longitude: customerLon,
        });

        // 2. Fetch available street food dishes
        const dishQuery = query(
          collection(db, "dishes"),
          where("available", "==", true),
          where("isStreetFood", "==", true)
        );

        const dishSnap = await getDocs(dishQuery);

        // 3. Fetch approved and active chefs
        const chefQuery = query(
          collection(db, "chefs"),
          where("status", "==", "approved"),
          where("isActive", "==", true)
        );

        const chefSnap = await getDocs(chefQuery);

        const chefs: any[] = chefSnap.docs.map((chefDoc) => ({
          id: chefDoc.id,
          ...chefDoc.data(),
        }));

        // 4. Match dishes with their chef and calculate distance
        const nearbyFoods = dishSnap.docs
          .map((dishDoc) => {
            const dish: any = {
              id: dishDoc.id,
              ...dishDoc.data(),
            };

            const chef = chefs.find(
              (item) =>
                item.id === dish.chefId ||
                item.uid === dish.chefId
            );

            if (!chef) return null;
            if (chef.isOpen === false) return null;

            if (
              typeof chef.latitude !== "number" ||
              typeof chef.longitude !== "number"
            ) {
              return null;
            }

            const distance = calculateDistance(
              customerLat,
              customerLon,
              chef.latitude,
              chef.longitude
            );

            return {
              ...dish,
              chefName: chef.name || dish.chefName || "Local Chef",
              kitchenName: chef.kitchenName || "",
              distance,
              distanceLabel:
                distance < 1
                  ? `${Math.round(distance * 1000)} m away`
                  : `${distance.toFixed(1)} km away`,
            };
          })
          .filter((item): item is NonNullable<typeof item> => item !== null)
          .sort((a, b) => a.distance - b.distance);

        setStreetFoods(nearbyFoods);
      } catch (err) {
        console.error("Street Food Error:", err);
        setError("Unable to load nearby street food. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        loadStreetFood(user.uid);
      } else {
        setCustomerLocation(null);
        setStreetFoods([]);
        setError("Please login to find nearby street food.");
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const filteredFoods = streetFoods.filter(
    (dish) => dish.distance <= radius
  );

  return (
    <div className="phone-frame flex flex-col bg-background">
      <TopBar title="🌮 Street Food" />

      <div className="flex-1 overflow-y-auto p-4">
        <div className="rounded-2xl bg-orange-50 border border-orange-200 p-4 mb-5">
          <h2 className="font-bold text-lg text-orange-900">
            Street Food Near You
          </h2>
          <p className="text-sm text-orange-800 mt-1">
            Discover nearby street food vendors and their dishes.
          </p>

          {customerLocation && (
            <p className="text-xs text-orange-800 mt-2 flex items-center gap-1">
              <MapPin size={14} />
              Your saved location is being used.
            </p>
          )}
        </div>

        {/* Radius Filter */}
        <div className="mb-5">
          <p className="text-sm font-semibold mb-2">
            Search Radius
          </p>

          <div className="flex gap-2">
            {[2, 5, 10, 25].map((km) => (
              <button
                key={km}
                onClick={() => setRadius(km)}
                className={`flex-1 rounded-xl py-2 text-sm font-semibold border ${
                  radius === km
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-card border-border"
                }`}
              >
                {km} km
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <p className="text-center py-8 text-muted-foreground">
            Finding nearby street food...
          </p>
        ) : error ? (
          <p className="text-center py-8 text-sm text-red-500">
            {error}
          </p>
        ) : filteredFoods.length === 0 ? (
          <div className="text-center py-10">
            <MapPin className="mx-auto mb-3 text-muted-foreground" size={32} />
            <p className="font-semibold">
              No Street Food Found
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              No street food vendors found within {radius} km.
              Try increasing your search radius.
            </p>
          </div>
        ) : (
          <>
            <p className="text-sm text-muted-foreground mb-3">
              {filteredFoods.length} street food items found
            </p>

            <div className="grid grid-cols-2 gap-3">
              {filteredFoods.map((dish) => (
                <div key={dish.id} className="relative">
                  <DishCard dish={dish} />

                  <div className="mt-1 text-xs font-semibold text-orange-600 flex items-center gap-1">
                    <MapPin size={12} />
                    {dish.distanceLabel}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
