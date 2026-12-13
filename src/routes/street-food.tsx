import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import {
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";
import { TopBar } from "@/components/TopBar";
import { DishCard } from "@/components/DishCard";

export const Route = createFileRoute('/street-food')({
  component: StreetFood,
})

function StreetFood() {
  const [streetFoods, setStreetFoods] =
  useState<any[]>([]);

  useEffect(() => {
    const fetchStreetFood = async () => {
      const q = query(
        collection(db, "dishes"),
        where("available", "==", true),
        where("isStreetFood", "==", true)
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
  
      setStreetFoods(data);
    };
  
    fetchStreetFood();
  }, []);


  return (
    <div className="phone-frame flex flex-col bg-background">
      <TopBar title="🌮 Street Food" />
  
      <div className="p-4">
  
        <div className="rounded-2xl bg-orange-50 border border-orange-200 p-4 mb-5">
          <h2 className="font-bold text-lg">
            Street Food Near You
          </h2>
  
          <p className="text-sm text-muted-foreground">
            Popular street food vendors with hygiene verification.
          </p>
        </div>
  
        <div className="grid grid-cols-2 gap-3">
          {streetFoods.map((dish) => (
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