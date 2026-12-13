import { TopBar } from "@/components/TopBar";
import { Heart, MapPin, Star, ShieldCheck, Clock } from "lucide-react";
import { DishCard } from "@/components/DishCard";
import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import {
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";
import { Link } from "@tanstack/react-router";

export const Route = createFileRoute('/neighbor-food')({
  component: NeighborFood,
})

function NeighborFood() {
  const [dishes, setDishes] = useState<any[]>([]);

  useEffect(() => {
    const fetchNeighborFood = async () => {
      const q = query(
        collection(db, "dishes"),
        where("available", "==", true)
      );
  
      const snap = await getDocs(q);
  
      const data = snap.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
  
      data.sort(
        (a: any, b: any) =>
          (b.rating || 0) -
          (a.rating || 0)
      );
  
      setDishes(data);
    };
  
    fetchNeighborFood();
  }, []);
 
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
  
        <div className="grid grid-cols-2 gap-3">
          {dishes.map((dish) => (
            <DishCard
              key={dish.id}
              dish={dish}
            />
          ))}
        </div>
  
      </div>
    </div>
  );

}