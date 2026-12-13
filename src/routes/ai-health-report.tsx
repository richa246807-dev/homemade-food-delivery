import { createFileRoute } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import { DishCard } from "@/components/DishCard";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import {
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";



export const Route = createFileRoute('/ai-health-report')({
  component: AIHealthReport,
})

function AIHealthReport() {
  const [verifiedFoods, setVerifiedFoods] =
  useState<any[]>([]);

  useEffect(() => {
    const fetchVerifiedFood = async () => {
      const q = query(
        collection(db, "dishes"),
        where("available", "==", true),
        where("aiVerified", "==", true)
      );
  
      const snap = await getDocs(q);
  
      const data = snap.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
  
      data.sort(
        (a: any, b: any) =>
          (b.healthScore || 0) -
          (a.healthScore || 0)
      );
  
      setVerifiedFoods(data);
    };
  
    fetchVerifiedFood();
  }, []);

  return (
    <div className="phone-frame flex flex-col bg-background">
      <TopBar title="🤖 AI Verified Food" />
  
      <div className="p-4">
  
        <div className="rounded-2xl bg-blue-50 border border-blue-200 p-4 mb-5">
          <h2 className="font-bold text-lg">
            AI Verified Healthy Meals
          </h2>
  
          <p className="text-sm text-muted-foreground">
            Meals verified by AI for hygiene, nutrition and quality.
          </p>
        </div>
  
        <div className="grid grid-cols-2 gap-3">
          {verifiedFoods.map((dish) => (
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