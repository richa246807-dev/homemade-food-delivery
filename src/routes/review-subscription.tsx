import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import { useEffect, useState } from "react";
import {
  collection,
  doc,
  getDoc,
} from "firebase/firestore";
import {auth, db } from "@/lib/firebase";
import { updateDoc } from "firebase/firestore";

export const Route =
  createFileRoute("/review-subscription")({
    validateSearch: (search) => ({
      chefId: search.chefId as string,
      menus: search.menus as string,
    }),
    component: ReviewSubscription,
  });

function ReviewSubscription() {
  const navigate = useNavigate();
  const { chefId, menus } = Route.useSearch();

  const [chef, setChef] =
    useState<any>(null);

    const [selectedMenus, setSelectedMenus] =
    useState<any[]>([]);
 

  const [total, setTotal] =
    useState(0);

  useEffect(() => {
    
    const fetchData = async () => {
      const user = auth.currentUser;

      if (!user) {
        alert("Please login first");
        return;
      }
      
      const draftSnap = await getDoc(
        doc(db, "parentDrafts", user.uid)
      );

     
     
     
      
      const draft = draftSnap.data();
      
      const chefSnap = await getDoc(
        doc(db, "chefs", chefId)
      );

      if (chefSnap.exists()) {
        setChef(chefSnap.data());
      }

      const ids = menus.split(",");

      let menuData: any[] = [];
      let totalPrice = 0;

      for (const id of ids) {

        const menuSnap = await getDoc(
          doc(db, "chefsMenus", id)
        );

        if (menuSnap.exists()) {

            const menu: any = {
                id: menuSnap.id,
                ...menuSnap.data(),
              };
        
        
        

          menuData.push(menu);

          totalPrice +=
            menu.price || 0;
        }
      }

      setSelectedMenus(menuData);

      setTotal(totalPrice);
    };

    fetchData();

  }, []);

  return (
    <div className="phone-frame flex flex-col bg-background">

      <TopBar title="Review Subscription" />

      <div className="flex-1 overflow-y-auto p-4">

        {chef && (

          <div className="rounded-2xl border bg-card p-4">

            <h2 className="text-xl font-bold">
              {chef.kitchenName}
            </h2>

            <p className="text-sm text-muted-foreground">
              👨‍🍳 {chef.name}
            </p>

            <p className="text-sm">
              ⭐ {chef.rating}
            </p>

          </div>

        )}

        <h3 className="mt-5 text-lg font-bold">
          Selected Days
        </h3>

        {selectedMenus.map((menu) => (

          <div
            key={menu.id}
            className="mt-3 rounded-xl border p-3"
          >

            <h4 className="font-bold">
              {menu.day}
            </h4>

            <p>
              🌅 Breakfast
            </p>

            <p>
              🍛 Lunch
            </p>

            <p>
              🌙 Dinner
            </p>

            <div className="mt-2 font-bold">

              ₹{menu.price}

            </div>

          </div>

        ))}

      </div>

      <div className="border-t p-4">

        <div className="mb-3 flex justify-between">

          <span className="font-bold">

            Total

          </span>

          <span className="font-bold">

            ₹{total}

          </span>

        </div>

        <button
        onClick={async () =>{
          const user = auth.currentUser;

          if (!user) return;
      
          await updateDoc(
            doc(db, "parentDrafts", user.uid),
            {
              selectedMenus,
              totalPrice: total,
            }
          );
            navigate({
              to: "/checkout",
              search: {
                parentPlan: "true",
            
      
              },
            });
          }
        }

          className="h-12 w-full rounded-xl bg-primary text-white font-bold"
        >
          Continue to Payment →
        </button>
        
      </div>
        
    </div>
  );
}
