import { createFileRoute, useParams, Link } from "@tanstack/react-router";
import { PhoneShell } from "@/components/PhoneShell";
import { useEffect, useState } from "react";
import { collection, getDocs, query, where,doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { DishCard } from "@/components/DishCard";
import { ArrowLeft, Star, MapPin, Clock, Share2, Heart } from "lucide-react";
import {
  addDoc,
  deleteDoc,
} from "firebase/firestore";
import { auth } from "@/lib/firebase";
import { useFavorites } from "@/lib/favorites";
import { onAuthStateChanged } from "firebase/auth";


export const Route = createFileRoute("/chef/$id")({ component: Chef });

function Chef() {

  const { setFavorites } = useFavorites();
  const [isFavoriteChef, setIsFavoriteChef] =
  useState(false);
  const [activeTab, setActiveTab] =
  useState("Menu");

const [reviews, setReviews] =
  useState<any[]>([]);
  const [Chef, setChef] = useState<any>(null);
  const [chefDishes, setChefDishes] = useState<any[]>([]);
  const { id } = useParams({ from: "/chef/$id" });
  const [totalOrders, setTotalOrders] =
  useState(0);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      async (user) => {
        if (!user) return;
  
        const q = query(
          collection(db, "favorites"),
          where("userId", "==", user.uid)
        );
  
        const snap = await getDocs(q);
  
        const ids = snap.docs.map(
          (doc) => doc.data().dishId
        );
  
        setFavorites(ids);
      }
    );
  
    return () => unsubscribe();
  }, [setFavorites]);


    useEffect(() => {
    const fetchChefData = async () => {
  
      // Chef Details
      const chefDoc = await getDoc(
        doc(db, "chefs", id)
      );
  
      if (chefDoc.exists()) {
        setChef(chefDoc.data());
      }
  
      // Chef Dishes
      const q = query(
        collection(db, "dishes"),
        where("chefId", "==", id)
      );
  
      const snapshot = await getDocs(q);
  
      const data: any[] = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
  
      setChefDishes(data);
      const ordersQuery = query(
        collection(db, "orders"),
        where("chefId", "==", id)
      );

      const reviewsQuery = query(
        collection(db, "reviews"),
        where("chefId", "==", id)
      );
      
      const reviewsSnap =
        await getDocs(reviewsQuery);
      
      setReviews(
        reviewsSnap.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }))
      );
      
      const ordersSnap =
        await getDocs(ordersQuery);
      
      setTotalOrders(
        ordersSnap.size
      );
      const user = auth.currentUser;

if (user) {
  const favQuery = query(
    collection(db, "favoriteChefs"),
    where("userId", "==", user.uid),
    where("chefId", "==", id)
  );

  const favSnap = await getDocs(
    favQuery
  );

  setIsFavoriteChef(
    !favSnap.empty
  );
}
    };
  
    fetchChefData();



  }, [id]);
  

  if (!Chef) {
    return (
      <PhoneShell>
        <div className="p-4">
          Loading Chef...
        </div>
      </PhoneShell>
    );
  }

  const toggleChefFavorite = async () => {

    const user = auth.currentUser;

    if (!user) {
      alert("Please login");
      return;
    }
  
    const q = query(
      collection(db, "favoriteChefs"),
      where("userId", "==", user.uid),
      where("chefId", "==", id)
    );
  
    const snap = await getDocs(q);
  
    if (!snap.empty) {
      await deleteDoc(snap.docs[0].ref);
    
      setIsFavoriteChef(false);
    
      alert("Chef removed from favorites");
      return;
    }
    
    await addDoc(
      collection(db, "favoriteChefs"),
      {
        userId: user.uid,
        chefId: id,
        chefName: Chef?.kitchenName,
        avatar: Chef?.avatar,
        speciality: Chef?.speciality,
        createdAt: new Date(),
      }
    );
    
    setIsFavoriteChef(true);
    
    alert("Chef added to favorites ❤️");
  };
  return (
    <PhoneShell>
      <div className="relative h-56">
      <img
  src={
    Chef?.avatar ||
    "https://placehold.co/600x400?text=Home+Chef"
  }
  alt={Chef?.name}
  className="h-full w-full object-cover"
/>

        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/40" />
        <div className="absolute inset-x-0 top-0 flex items-center justify-between p-3">
          <Link to="/chefs" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90"><ArrowLeft className="h-5 w-5" /></Link>
          <div className="flex gap-2">
          <button
  onClick={async () => {
    const url = window.location.href;

    if (navigator.share) {
      await navigator.share({
        title: Chef?.kitchenName || Chef?.name,
        text: `Check out ${Chef?.kitchenName || Chef?.name} on GharKaKhana 🍲`,
        url,
      });
    } else {
      await navigator.clipboard.writeText(url);
      alert("Link copied!");
    }
  }}
  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90"
>
  <Share2 className="h-4 w-4" />
</button>
 

  <button
    onClick={toggleChefFavorite}
    className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90"
  >
    <Heart className={`h-4 w-4 ${
      isFavoriteChef
        ? "fill-red-500 text-red-500"
        : "text-gray-500"
    }`}
     />
  </button>
</div>
        </div>
        <div className="absolute bottom-0 inset-x-0 p-4 text-white">
          <span className="inline-flex items-center gap-1 rounded-full bg-success px-2 py-0.5 text-[10px] font-bold">⭐ {Chef?.badge}</span>
          <div className="mt-2">
</div>
          <h1 className="mt-2 text-2xl font-bold">{Chef?.kitchenName || Chef?.name}</h1>
          <p className="text-sm opacity-90">{Chef?.speciality}</p>
          <div className="mt-2">
  <span
    className={`rounded-full px-2 py-1 text-xs font-semibold ${
      Chef?.isOpen
        ? "bg-green-100 text-green-700"
        : "bg-red-100 text-red-700"
    }`}
  >
    {Chef?.isOpen
      ? "🟢 Kitchen Open"
      : "🔴 Kitchen Closed"}
  </span>
</div>
        </div>
      </div>

      <div className="grid grid-cols-3 divide-x divide-border border-b border-border bg-card text-center text-xs">
        <div className="py-3"><div className="flex items-center justify-center gap-1 font-bold text-success"><Star className="h-3.5 w-3.5 fill-success" />{Chef?.rating}</div><div className="text-muted-foreground">{totalOrders} Orders</div></div>
        <div className="py-3"><div className="flex items-center justify-center gap-1 font-bold"><Clock className="h-3.5 w-3.5" />25 min</div><div className="text-muted-foreground">delivery</div></div>
        <div className="py-3">
  <div className="flex items-center justify-center gap-1 font-bold">
    <MapPin className="h-3.5 w-3.5" />
    Home Kitchen
  </div>
  <div className="text-muted-foreground">
    Freshly Prepared
  </div>
</div>
      </div>

      <div className="px-4 pt-4">
  <p className="text-xs text-muted-foreground leading-relaxed">
    {Chef?.Description ||
      "No description available"}
  </p>
</div>

      <div className="sticky top-0 z-20 mt-4 flex gap-1 border-b border-border bg-background px-4">
      {["Menu", "Reviews", "About"].map((t) => (
  <button
    key={t}
    onClick={() =>
      setActiveTab(t)
    }
    className={`pb-3 pt-3 px-3 text-sm font-semibold ${
      activeTab === t
        ? "border-b-2 border-primary text-primary"
        : "text-muted-foreground"
    }`}
  >
    {t}
  </button>
))}
      </div>

      {activeTab === "Menu" && (
  <div className="px-4 pt-3">
        <h3 className="text-xs font-bold uppercase text-muted-foreground mb-2">Today's Menu</h3>
        <div className="grid grid-cols-2 gap-3 pb-6">
        {chefDishes.map((dish) => (
  <DishCard
    key={dish.id}
    dish={dish}
  />
))}
        </div>
      </div>
      )}
      {activeTab === "Reviews" && (
  <div className="px-4 py-4 space-y-3">

    {reviews.map((review) => (
      <div
        key={review.id}
        className="rounded-xl border border-border p-3"
      >
        <div className="font-semibold">
          ⭐ {review.rating}/5
        </div>

        <div className="text-sm mt-1">
          {review.review}
        </div>

        {review.tags?.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {review.tags.map(
              (tag: string) => (
                <span
                  key={tag}
                  className="rounded-full bg-primary/10 px-2 py-1 text-[10px]"
                >
                  {tag}
                </span>
              )
            )}
          </div>
        )}

        {review.photoUrl && (
          <img
            src={review.photoUrl}
            className="mt-2 h-24 w-24 rounded-lg object-cover"
          />
        )}
      </div>
    ))}

    {reviews.length === 0 && (
      <div className="text-center text-sm text-muted-foreground">
        No reviews yet
      </div>
    )}

  </div>
)}
{activeTab === "About" && (
  <div className="px-4 py-4">
    <p className="text-sm text-muted-foreground">
      {Chef?.Description ||
        "No description available"}
    </p>
  </div>
)}
    </PhoneShell>
  );
}
