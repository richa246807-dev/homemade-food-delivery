import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import {auth, db } from "@/lib/firebase";
import {
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";
import { useEffect, useState } from "react";
import { Star, Clock, MapPin } from "lucide-react";
import { doc, updateDoc } from "firebase/firestore";


export const Route = createFileRoute("/parent-chefs")({
  component: ParentChefs,
});

function ParentChefs() {
  const navigate = useNavigate();

  const [chefs, setChefs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchChefs = async () => {
      const q = query(
        collection(db, "chefs"),
        where("status", "==", "approved"),
        where("isActive", "==", true)
      );

      const snap = await getDocs(q);

      setChefs(
        snap.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }))
      );

      setLoading(false);
    };

    fetchChefs();
  }, []);

  return (
    <div className="phone-frame flex flex-col bg-background">

      <TopBar title="👨‍🍳 Choose Home Chef" />

      <div className="flex-1 overflow-y-auto p-4 space-y-4">

        {loading && (
          <p>Loading chefs...</p>
        )}

        {!loading &&
          chefs.map((chef) => (

            <div
              key={chef.id}
              className="rounded-2xl border bg-card shadow p-4"
            >

              <div className="flex gap-4">

                <img
                  src={
                    chef.avatar ||
                    `https://ui-avatars.com/api/?name=${chef.name}`
                  }
                  className="h-24 w-24 rounded-xl object-cover"
                />

                <div className="flex-1">

                  <h2 className="font-bold text-lg">
                    {chef.kitchenName}
                  </h2>

                  <p className="text-sm text-muted-foreground">
                    👨‍🍳 {chef.name}
                  </p>

                  <p className="text-sm">
                    {chef.speciality}
                  </p>

                  <div className="mt-2 flex gap-3 text-sm">

                    <span className="flex items-center gap-1">
                      <Star
                        className="h-4 w-4 fill-yellow-400 text-yellow-400"
                      />
                      {chef.rating}
                    </span>

                    <span className="flex items-center gap-1">
                      <Clock className="h-4 w-4" />
                      {chef.deliveryTime || 25} min
                    </span>

                    <span className="flex items-center gap-1">
                      <MapPin className="h-4 w-4" />
                      {chef.city || "Lucknow"}
                    </span>

                  </div>
                  <button
  onClick={async () => {

    const user = auth.currentUser;

    if (!user) {
      alert("Please login first");
      return;
    }

    await updateDoc(
      doc(db, "parentDrafts", user.uid),
      {
        preferredChefId: chef.id,

        preferredChefName:
          chef.kitchenName || chef.name,
      }
    );

    navigate({
      to: "/parent-menu",
      search: {
        chefId: chef.id,
      },
    });

  }}
  className="mt-4 h-10 w-full rounded-xl bg-primary text-white font-semibold"
>
  Choose This Chef →
</button>
                 
                 
                 
                 
                 
                 
                 
                 
                 
                 
                 
                    

                </div>

              </div>

            </div>

          ))}

      </div>

    </div>
  );
}