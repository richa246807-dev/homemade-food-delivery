import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import { db } from "@/lib/firebase";
import {
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";
import { useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";


export const Route = createFileRoute("/parent-menu")({
  validateSearch: (search) => ({
    chefId: search.chefId as string,
  }),
  component: ParentMenu,
});



















function ParentMenu() {
  
  const { chefId } = Route.useSearch();


  const navigate = useNavigate();


  const [menus, setMenus] = useState<any[]>([]);
  const [weeklyMenu, setWeeklyMenu] = useState<any[]>([]);
  const [selectedMenus, setSelectedMenus] = useState<string[]>([]);


  useEffect(() => {
    const fetchMenu = async () => {
      const q = query(
        collection(db, "chefsMenus"),
        where("chefId", "==", chefId)
      );
      
      const snap = await getDocs(q);
      console.log("Chef ID:", chefId);
      console.log("Chef Menu Docs:", snap.size);
      
      snap.docs.forEach((doc) => {
        console.log(doc.id, doc.data());
      });

      const result = [];
      const dishSnap = await getDocs(collection(db, "dishes"));

console.log(
  dishSnap.docs.map((d) => ({
    id: d.id,
    ...d.data(),
  }))
);
      for (const menuDoc of snap.docs) {
      
        const menu = {
          id: menuDoc.id,
          ...menuDoc.data(),
        };
      
        const breakfastSnap = await getDoc(
            
          doc(db, "dishes", (menu as any).breakfast)
        );
      
        const lunchSnap = await getDoc(
          doc(db, "dishes", (menu as any).lunch)
        );
      
        const dinnerSnap = await getDoc(
          doc(db, "dishes", (menu as any).dinner)
        );
        console.log("Breakfast:", breakfastSnap.exists(), breakfastSnap.data());

        console.log("Lunch:", lunchSnap.exists(), lunchSnap.data());
        
        console.log("Dinner:", dinnerSnap.exists(), dinnerSnap.data());     
        result.push({
          ...menu,
      
          breakfastDish: breakfastSnap.data(),
      
          lunchDish: lunchSnap.data(),
      
          dinnerDish: dinnerSnap.data(),
        });
      
      }
      console.log("Weekly Menu Result:", result);
      setWeeklyMenu(result); 
    };

    fetchMenu();
  }, [chefId]);

  const toggleMenu = (menuId: string) => {
    if (selectedMenus.includes(menuId)) {
      setSelectedMenus(
        selectedMenus.filter((id) => id !== menuId)
      );
    } else {
      setSelectedMenus([
        ...selectedMenus,
        menuId,
      ]);
    }
  };


  return (
    <div className="phone-frame flex flex-col bg-background">

      <TopBar title="🍱 Weekly Menu" />

      <div className="flex-1 overflow-y-auto p-4 space-y-4">

        {weeklyMenu.map((menu) => (

          <div
            key={menu.id}
            className="rounded-2xl border bg-card p-4 shadow"
          >

            <h2 className="text-xl font-bold">
              {menu.day}
            </h2>

            <div className="mt-4 space-y-2">

              <p>
                🌅 Breakfast :
                <b> {menu.breakfastDish?.name}</b>
              </p>
              <img
  src={
    menu.breakfastDish?.img ||
    menu.breakfastDish?.imageUrl
  }
  className="mt-2 h-28 w-full rounded-xl object-cover"
/>
              <p>
                🍛 Lunch :
                <b> {menu.lunchDish?.name}</b>
              </p>
              <img
  src={
    menu.lunchDish?.img ||
    menu.lunchDish?.imageUrl
  }
  className="mt-2 h-28 w-full rounded-xl object-cover"
/>
              <p>
                🌙 Dinner :
                <b> {menu.dinnerDish?.name}</b>
              </p>
              <img
  src={
    menu.dinnerDish?.img ||
    menu.dinnerDish?.imageUrl
  }
  className="mt-2 h-28 w-full rounded-xl object-cover"
/>
            </div>


            <div className="mt-4">

<div className="flex items-center justify-between">

  <span className="text-sm text-muted-foreground">
    Price
  </span>

  <span className="text-xl font-bold text-primary">
    ₹{menu.price}
  </span>

</div>

<button
  onClick={() => toggleMenu(menu.id)}
  className={`mt-3 h-11 w-full rounded-xl font-semibold ${
    selectedMenus.includes(menu.id)
      ? "bg-green-600 text-white"
      : "bg-primary text-white"
  }`}
>
  {selectedMenus.includes(menu.id)
    ? "✅ Selected"
    : "Select This Day"}
</button>

</div>
          </div>

        ))}

      </div>
      
      <div className="border-t bg-background p-4">

  <button
    disabled={selectedMenus.length === 0}
    onClick={() =>
      navigate({
        to: "/review-subscription",
        search: {
          chefId,
          menus: selectedMenus.join(","),
        },
      })
    }
    className="h-12 w-full rounded-xl bg-primary text-white font-bold disabled:opacity-50"
  >
    Continue →
  </button>

</div>

</div>

  
  );
}
