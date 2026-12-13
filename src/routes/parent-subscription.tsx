import { createFileRoute } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import { auth, db } from "@/lib/firebase";
import {
  collection,
  getDocs,
  query,
  where,
  orderBy,
  limit,
} from "firebase/firestore";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/parent-subscription")({
  component: ParentSubscription,
});

function ParentSubscription() {
  const [subscription, setSubscription] =
    useState<any>(null);

  useEffect(() => {
    const fetchSubscription = async () => {
      const user = auth.currentUser;

      console.log("Current User:", user?.uid);

      if (!user) {
        console.log("No user logged in");
        return;
      }

      const snap = await getDocs(
        collection(db, "parentSubscriptions")
      );
      
      console.log("ALL SUBSCRIPTIONS");
      
      snap.forEach((doc) => {
        console.log(doc.id, doc.data());
      });
      
      
      
      
      

      
      console.log("Documents Found:", snap.size);

      snap.forEach((doc) => {
        console.log("Subscription:", doc.id, doc.data());
      });

    

    
    
    
      if (!snap.empty) {
        setSubscription({
          id: snap.docs[0].id,
          ...snap.docs[0].data(),
        });
      }
    };

    fetchSubscription();
  }, []);

  if (!subscription) {
    return (
      <div className="phone-frame">
        <TopBar title="Parent Subscription" />

        <div className="p-6 text-center">

          <h2 className="text-xl font-bold">
            No Active Subscription
          </h2>

          <p className="mt-2 text-sm text-muted-foreground">
            Sponsor a student meal plan to see details here.
          </p>

        </div>
      </div>
    );
  }

  return (
    <div className="phone-frame flex flex-col bg-background">

      <TopBar title="👨‍👩‍👧 Parent Subscription" />

      <div className="flex-1 overflow-y-auto p-4 space-y-4">

        <div className="rounded-2xl bg-green-50 border border-green-200 p-4">

          <h2 className="text-xl font-bold text-green-700">
            ✅ Subscription Active
          </h2>

          <p className="mt-2 text-sm">
            Student meal plan is active.
          </p>

        </div>

        <div className="rounded-2xl border p-4">

          <h3 className="font-bold text-lg">
            👨‍🎓 Student Details
          </h3>

          <p className="mt-2">
            <b>Name:</b> {subscription.studentName}
          </p>

          <p>
            <b>Phone:</b> {subscription.studentPhone}
          </p>

          <p>
            <b>College:</b> {subscription.college}
          </p>

          <p>
            <b>Hostel:</b> {subscription.hostelAddress}
          </p>

        </div>

        <div className="rounded-2xl border p-4">

          <h3 className="font-bold text-lg">
            🍱 Meal Plan
          </h3>

          <p>
            <b>Duration:</b> {subscription.duration}
          </p>

          <p>
            <b>Meals:</b> {subscription.meals}
          </p>

          <p>
            <b>Food:</b> {subscription.foodPreference}
          </p>

          <p>
            <b>Chef:</b> {subscription.preferredChef}
          </p>

        </div>

        <div className="rounded-2xl border p-4">

          <h3 className="font-bold text-lg">
            📅 Schedule
          </h3>

          <p>
            <b>Start Date:</b> {subscription.startDate}
          </p>

          <p>
            <b>Status:</b>

            <span className="ml-2 rounded-full bg-green-600 px-2 py-1 text-xs text-white">
              {subscription.status}
            </span>

          </p>

        </div>

        <div className="rounded-2xl border p-4">

          <h3 className="font-bold text-lg">
            💳 Payment
          </h3>

          <p>
            <b>Amount:</b> ₹{subscription.amount}
          </p>

          <p>
            <b>Method:</b> {subscription.paymentMethod}
          </p>

        </div>

        <div className="rounded-2xl bg-primary/10 p-4">

          <h3 className="font-bold">
            🚚 Today's Delivery
          </h3>

          <p className="mt-2 text-sm">
            Chef will prepare today's meal according to your subscription.
          </p>

        </div>

      </div>

    </div>
  );
}