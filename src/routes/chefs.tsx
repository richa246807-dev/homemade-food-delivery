import { createFileRoute, Link } from "@tanstack/react-router";
import { PhoneShell } from "@/components/PhoneShell";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { TopBar } from "@/components/TopBar";
import { Leaf, MapPin, Star } from "lucide-react";
import {
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";


export const Route = createFileRoute("/chefs")({ component: ChefsList });

function ChefsList() {
  const [chefs, setChefs] = useState<any[]>([]);
  const [chefCount, setChefCount] = useState(0);
  const [activeFilter, setActiveFilter] =
  useState("All");
  useEffect(() => {

    const fetchChefs = async () => {
      const snapshot = await getDocs(
        collection(db, "chefs")
      );
      
      const data = await Promise.all(
  snapshot.docs.map(async (chefDoc) => {
    const chef = {
      id: chefDoc.id,
      ...chefDoc.data(),
    };

    const ordersQuery = query(
      collection(db, "orders"),
      where("chefId", "==", chefDoc.id)
    );

    const ordersSnap =
      await getDocs(ordersQuery);

    return {
      ...chef,
      totalOrders: ordersSnap.size,
    };
  })
);

const filteredData = data.filter(
  (chef: any) =>
    chef.status === "approved" &&
    chef.isActive === true
);

filteredData.sort(
  (a: any, b: any) =>
    Number(b.isOpen) -
    Number(a.isOpen)
);

setChefs(filteredData);


setChefs(filteredData);
      setChefCount(data.length);
    };
  
    fetchChefs();
  }, []);

  const filteredChefs =
  activeFilter === "All"
    ? chefs
    : chefs.filter((chef: any) =>
        chef.speciality
          ?.toLowerCase()
          .includes(
            activeFilter.toLowerCase()
          )
      );

      
  return (
    <PhoneShell>
      <TopBar title="Home Chefs near you" back={false} />
      <div className="bg-success/10 px-4 py-2.5 text-[11px] text-success-foreground/80 flex items-center gap-2">
        <Leaf className="h-3.5 w-3.5 text-success" />
        <span className="text-foreground">Supporting {chefCount}+ home chefs across India</span>
      </div>

      <div className="px-4 pt-3 pb-2 flex gap-2 overflow-x-auto scroll-x">
  {[
    "All",
    "Veg only",
    "Healthy",
    "Tiffin",
    "Bengali",
    "South Indian",
    "Punjabi",
  ].map((f) => (
    <button
      key={f}
      onClick={() =>
        setActiveFilter(f)
      }
      className={`whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium ${
        activeFilter === f
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-card"
      }`}
    >
      {f}
    </button>
  ))}
</div>

      <div className="space-y-3 px-4 pt-3 pb-6">
      {filteredChefs.map((chef) => (
        <Link
        key={chef.id}
        to="/chef/$id"
        params={{ id: chef.id }}
        className="flex gap-3 rounded-2xl bg-card border border-border p-3"
      >
        <img
          src={
            chef.avatar ||
            "https://placehold.co/100x100?text=Chef"
          }
          alt={chef.name}
          className="h-20 w-20 rounded-xl object-cover"
        />
      
        <div className="flex-1">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="font-semibold text-sm">
                {chef.kitchenName || chef.name||"Home Kitchen"}
              </h3>
      
              <div className="text-[11px] text-blue-500">
                ✔ Verified
              </div>
            </div>
      
            <span className="flex items-center gap-1 rounded-md bg-green-100 px-2 py-1 text-xs font-bold text-green-700">
              ⭐ {chef.rating}
            </span>
          </div>
      
          <div className="mt-1">
            <span
              className={`text-xs font-medium ${
                chef.isOpen
                  ? "text-green-600"
                  : "text-red-600"
              }`}
            >
              {chef.isOpen
                ? "🟢 Open"
                : "🔴 Closed"}
            </span>
          </div>
      
          <p className="mt-1 text-xs text-muted-foreground">
            {chef.speciality||"Homemade Food"}
          </p>
      
          <div className="mt-1 text-xs text-muted-foreground">
            📦 {chef.totalOrders || 0}+ orders
          </div>
      
          {chef.badge && (
            <span className="mt-2 inline-flex rounded-full bg-yellow-100 px-2 py-1 text-[10px] font-semibold text-yellow-700">
              ⭐ {chef.badge}
            </span>
          )}
        </div>
      </Link>

        ))}
      </div>
    </PhoneShell>
  );
}
