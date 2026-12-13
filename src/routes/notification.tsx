import { createFileRoute } from "@tanstack/react-router";
import { PhoneShell } from "@/components/PhoneShell";
import { TopBar } from "@/components/TopBar";
import { useEffect, useState } from "react";
import {
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import {
  updateDoc,
  doc,
} from "firebase/firestore";


export const Route = createFileRoute("/notification")({
  component: Notifications,
});

function Notifications() {

  const [notifications, setNotifications] =
  useState<any[]>([]);
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      async (user) => {
        if (!user) {
          console.log("No user logged in");
          return;
        }
  
        console.log("Logged User:", user.uid);
  
        const q = query(
          collection(db, "notifications"),
          where("userId", "==", user.uid)
        );
  
        const snap = await getDocs(q);
        const data = snap.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        
        console.log("Notifications:", data);
        
        // Mark all as read
        for (const n of data as any[]) {
          if (!n.read) {
            await updateDoc(
              doc(db, "notifications", n.id),
              {
                read: true,
              }
            );
          }
        }
        data.sort(
          (a: any, b: any) =>
            b.createdAt?.seconds -
            a.createdAt?.seconds
        );


        setNotifications(data);
      }
    );
  
    return () => unsubscribe();
  }, []);


  return (
    <PhoneShell>
      <TopBar title="Notifications" />
      {notifications.length === 0 && (
  <div className="text-center text-muted-foreground">
    No notifications found
  </div>
)}

      <div className="p-4 space-y-3">
        {notifications.map((n) => (
          <div
          key={n.id}
          className={`rounded-2xl border p-4 shadow-sm ${
            !n.read
              ? "bg-blue-50 border-blue-200"
              : "bg-card border-border"
          }`}
        >
          <div className="flex gap-3">
  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-2xl">
    {n.icon || "🔔"}
  </div>

  <div className="flex-1">
    <div className="flex items-center justify-between">
      <h3 className="font-semibold">
        {n.title}
      </h3>

      {!n.read && (
        <span className="h-2 w-2 rounded-full bg-blue-500" />
      )}
    </div>

    <p className="mt-1 text-sm text-muted-foreground">
      {n.message}
    </p>

    <p className="mt-2 text-xs text-muted-foreground">
      {n.createdAt?.toDate
        ? n.createdAt
            .toDate()
            .toLocaleString()
        : ""}
    </p>
  </div>
</div>
          </div>
        ))}
      </div>
    </PhoneShell>
  );
}