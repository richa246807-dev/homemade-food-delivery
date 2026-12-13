
import { createFileRoute } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import { useEffect, useState } from "react";
import {
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";
import {db } from "@/lib/firebase";

import { useNavigate } from "@tanstack/react-router";


export const Route = createFileRoute('/parent-plan')({
  component: ParentPlan,
})

function ParentPlan() {
  const navigate = useNavigate();
  const [plans, setPlans] =
useState<any[]>([]);


useEffect(() => {
  const fetchPlans = async () => {

    const snap = await getDocs(
      collection(db, "parentPlans")
    );
    
    const data = snap.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
    
    console.log(data);
    
    setPlans(data);

  
  };

  fetchPlans();
}, []);


return (
  <div className="phone-frame flex flex-col bg-background">

    <TopBar title="👨‍👩‍👧 Parent Plans" />

    <div className="p-4 space-y-4">

      {plans.map((plan) => (

        <div
          key={plan.id}
          className="rounded-2xl border bg-card p-4 shadow-[var(--shadow-card)]"
        >

          <div className="text-3xl">
            {plan.icon}
          </div>

          <h2 className="mt-2 font-bold text-lg">
            {plan.title}
          </h2>

          <p className="text-sm text-muted-foreground">
            {plan.description}
          </p>

          <div className="mt-3 space-y-1 text-sm">

            <p>
              🍱 {plan.mealsPerDay} Meals / Day
            </p>

            <p>
              📅 {plan.duration}
            </p>

            <p>
              💰 ₹{plan.price}
            </p>

            {plan.discount > 0 && (
              <p className="text-green-600 font-semibold">
                🎁 {plan.discount}% OFF
              </p>
            )}

          </div>
          <button
  onClick={() =>
    navigate({
      to: "/parent-sponsor",
      search: {
        planId: plan.id,
      },
    })
  }
  className="mt-4 h-11 w-full rounded-xl bg-primary text-white font-semibold"
>
  Sponsor Now →
</button>

        </div>

      ))}

    </div>

  </div>
);


















}