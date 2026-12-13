import { createFileRoute, Link } from "@tanstack/react-router";
import { PhoneShell } from "@/components/PhoneShell";
import { DishCard } from "@/components/DishCard";
import { MapPin, Bell, Search, Coins, ChevronRight, Sparkles, Calendar, GraduationCap, Flame, Leaf } from "lucide-react";
import { useRewards } from "@/lib/rewards";
import { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { auth } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { query, where } from "firebase/firestore";
import { useFavorites } from "@/lib/favorites";
import { Heart } from "lucide-react";
import {
  addDoc,
  deleteDoc,
} from "firebase/firestore";
import {
  limit,orderBy,
} from "firebase/firestore";



export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "GharKaKhana – Homemade Food, Delivered" },
      { name: "description", content: "Order healthy homemade food from neighborhood chefs, tiffin services, and home kitchens near you." },
    ],
  }),
  component: Home,
});

function Home() {
  const [unreadCount, setUnreadCount] =
  useState(0);
  const [favoriteChefs, setFavoriteChefs] =
  useState<string[]>([]);
  const [foodItems, setFoodItems] = useState<any[]>([]);
  const [categoryItems, setCategoryItems] = useState<any[]>([]);
  const [offer, setOffer] = useState<any>(null);
  const [chefItems, setChefItems] = useState<any[]>([]);
  const setFavorites =
  useFavorites((s) => s.setFavorites);
  const [defaultAddress, setDefaultAddress] =
  useState<any>(null);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] =
  useState("All");

  const saveFavoriteChef = async (
    chef: any
  ) => {
    const user = auth.currentUser;
  
    if (!user) {
      alert("Please login");
      return;
    }
  
    const q = query(
      collection(db, "favoriteChefs"),
      where("userId", "==", user.uid),
      where("chefId", "==", chef.id)
    );
  
    const snap = await getDocs(q);
  
    if (!snap.empty) {
      await deleteDoc(
        snap.docs[0].ref
      );
      setFavoriteChefs((prev) =>
        prev.filter((id) => id !== chef.id)
      );
      return;
    }
  
    await addDoc(
      collection(db, "favoriteChefs"),
      {
        userId: user.uid,
        chefId: chef.id,
        chefName: chef.name,
        avatar: chef.avatar,
        speciality: chef.speciality,


        createdAt: new Date(),
      }
    );
    

    setFavoriteChefs((prev) => [
      ...prev,
      chef.id,
    ]);
  };
  
useEffect(() => {
  const fetchDishes = async () => {
    const snapshot = await getDocs(
      collection(db, "dishes")
    );

    const data = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
    data.sort(
      (a: any, b: any) =>
        (b.rating || 0) -
        (a.rating || 0)
    );
    setFoodItems(data);
  };

  fetchDishes();
}, []);

useEffect(() => {
  const fetchChefs = async () => {
    const q = query(
      collection(db, "chefs"),
      where("status", "==", "approved"),
      where("isActive", "==", true),
      where("isOpen", "==", true)
    );
    
    const snapshot = await getDocs(q);
  
  

    const data = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
    data.sort(
      (a: any, b: any) =>
        (b.rating || 0) -
        (a.rating || 0)
    );
    setChefItems(data.slice(0,5));
  };

  fetchChefs();
}, []);

  const coins = useRewards((s) => s.coins);
  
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
          (doc: any) => doc.data().dishId
        );
  
        console.log("Loaded Favorites:", ids);
  
        setFavorites(ids);

        const chefQuery = query(
          collection(db, "favoriteChefs"),
          where("userId", "==", user.uid)
        );
        
        const chefSnap = await getDocs(chefQuery);
        
        const chefIds = chefSnap.docs.map(
          (doc: any) => doc.data().chefId
        );
        
        setFavoriteChefs(chefIds);

        const notificationsQuery = query(
          collection(db, "notifications"),
          where("userId", "==", user.uid),
          where("read", "==", false)
        );
        
        const notificationsSnap =
          await getDocs(notificationsQuery);
        
        setUnreadCount(
          notificationsSnap.size
        );
      }
    );
  
    return () => unsubscribe();
  }, [setFavorites]);
  useEffect(() => {
    const fetchDefaultAddress = async () => {
      const user = auth.currentUser;
  
      if (!user) return;
  
      const q = query(
        collection(db, "addresses"),
        where("userId", "==", user.uid),
        where("isDefault", "==", true),
        limit(1)
      );
  
      const snap = await getDocs(q);
  
      if (!snap.empty) {
        setDefaultAddress(
          snap.docs[0].data()
        );
      }
    };
  
    fetchDefaultAddress();
  }, []);
  
  useEffect(() => {
    const fetchOffer = async () => {
      const q = query(
        collection(db, "offers"),
        where("active", "==", true),
        orderBy("createdAt", "desc"),
        limit(1)
      );
  
      const snap = await getDocs(q);
  
      if (!snap.empty) {
        setOffer({
          id: snap.docs[0].id,
          ...snap.docs[0].data(),
          
        });
      }
    };
  
    fetchOffer();
  }, []);

  useEffect(() => {
    const fetchCategories = async () => {
      const q = query(
        collection(db, "categories"),
        where("active", "==", true)
      );
  
      const snap = await getDocs(q);
  
      const data = snap.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
  
      data.sort(
        (a: any, b: any) =>
          (a.order || 0) -
          (b.order || 0)
      );
  
      setCategoryItems(data.slice(0,8));
    };
  
    fetchCategories();
  }, []);

  const filteredFoodItems = foodItems.filter((dish) => {
    const searchText = search.toLowerCase();

    const matchSearch =
    dish.name?.toLowerCase().includes(searchText) ||
    dish.description?.toLowerCase().includes(searchText) ||
    dish.chefName?.toLowerCase().includes(searchText) ||
    dish.kitchenName?.toLowerCase().includes(searchText) ||
    dish.category?.toLowerCase().includes(searchText);
      
      
      
    const matchCategory =
      selectedCategory === "All" ||
      dish.category === selectedCategory;
      const matchAvailable =
      dish.available !== false;
    return matchSearch && matchCategory && matchAvailable;
  });
  console.log(foodItems);

  const sortedFoodItems = [...filteredFoodItems].sort(
    (a: any, b: any) => {
      if (
        (a.isPopular ? 1 : 0) !==
        (b.isPopular ? 1 : 0)
      ) {
        return (
          (b.isPopular ? 1 : 0) -
          (a.isPopular ? 1 : 0)
        );
      }
  
      return (
        (b.rating || 0) -
        (a.rating || 0)
      );
    }
  );
return (
    <PhoneShell>
      {/* Header */}
      <div className="bg-gradient-to-b from-[oklch(0.97_0.04_50)] to-background px-4 pt-4 pb-3">
        <div className="flex items-center justify-between">
          <div>
          <div>
  <p className="text-xs text-muted-foreground">
    Deliver To
  </p>

  <h3 className="font-semibold">
    {defaultAddress?.addressType || "Home"}
  </h3>

  <p className="text-xs text-muted-foreground">
    {defaultAddress
      ? `${defaultAddress.houseNo}, ${defaultAddress.city}`
      : "Add Delivery Address"}
  </p>
</div>
</div>
          <div className="flex items-center gap-2">
            <Link to="/rewards" className="flex items-center gap-1 rounded-full bg-warning/20 px-2.5 py-1.5 text-xs font-bold text-[oklch(0.45_0.15_60)]">
              <Coins className="h-3.5 w-3.5" /> {coins}
            </Link>
            <Link to="/notification" className="relative flex h-9 w-9 items-center justify-center rounded-full bg-card border border-border">
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
  <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
    {unreadCount}
  </span>
)}
            </Link>
          </div>
        </div>

        <div className="mt-3 flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-4 shadow-[var(--shadow-soft)]">
  <Search className="h-4 w-4 text-muted-foreground" />

  <input
    value={search}
    onChange={(e) => setSearch(e.target.value)}
    placeholder='Search for "ghar ka khana", chefs...'
    className="flex-1 bg-transparent text-sm outline-none"
  />
</div>
      </div>

      <div className="mx-4 mt-3 rounded-xl bg-yellow-100 p-3">
  <h3 className="font-bold">💰 Earn GharCoins</h3>
  <p className="text-sm">
    Get 10 GharCoins on every order and redeem rewards.
  </p>
</div>

      {/* Hero banner */}
      <div className="px-4 pt-3">
      <div
  className="overflow-hidden rounded-2xl p-4 text-white"
  style={{ background: "var(--gradient-primary)" }}
>
  <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider opacity-90">
    <Sparkles className="h-3.5 w-3.5" />
    {offer?.title || "New User Offer"}
  </div>

  <h2 className="mt-1 text-xl font-bold leading-tight">
    {offer?.subtitle || "50% OFF on your first homemade meal"}
  </h2>

  <p className="mt-2 text-xs opacity-90">
    Use Code{" "}
    <span className="font-bold">
      {offer?.coupon || "GHAR50"}
    </span>

    {offer?.discount && (
      <> · Flat {offer.discount}% OFF</>
    )}
  </p>
</div>
       
       
       
       
       
        
      </div>

      {/* Categories */}
      <section className="px-4 pt-5">
        <h3 className="text-sm font-bold mb-3">What's on your mind?</h3>
        <div className="grid grid-cols-4 gap-3">
        <button
  onClick={() =>
    setSelectedCategory("All")
  }
  className="flex flex-col items-center gap-1.5"
>
  <div
    className={`flex h-14 w-14 items-center justify-center rounded-2xl text-2xl ${
      selectedCategory === "All"
        ? "bg-primary text-white"
        : "bg-[oklch(0.97_0.04_50)]"
    }`}
  >
    🍽️
  </div>

  <span className="text-[11px]">
    All
  </span>
</button>
          {categoryItems.map((c:any) => (
            <button
            key={c.slug}
            onClick={() =>
              setSelectedCategory(
                c.name
              )
            }
            className="flex flex-col items-center gap-1.5"
          >
      <div
  className={`flex h-14 w-14 items-center justify-center rounded-2xl text-2xl ${
    selectedCategory === c.name
      ? "bg-primary text-white"
      : "bg-[oklch(0.97_0.04_50)]"
  }`}
>
                {c.emoji}
              </div>
              <span className="text-[11px] font-medium text-center">{c.name}</span>
            </button>
          ))}
        </div>
      </section>
     { /*🏡 Order From Your Neighbors
Healthy homemade meals near you*/}
<div className="px-4 pt-4">
  <Link
    to="/neighbor-food"
    className="block rounded-2xl bg-green-50 border border-green-200 p-4"
  >
    <h3 className="font-bold">🏡 Order From Your Neighbors</h3>
    <p className="text-sm text-muted-foreground">
      Healthy homemade meals near you
    </p>
  </Link>
</div>

      {/* Quick links */}
      <section className="px-4 pt-5">
        <div className="grid grid-cols-2 gap-3">
          <Link to="/tiffin" className="rounded-2xl p-3 text-white" style={{ background: "var(--gradient-fresh)" }}>
            <Calendar className="h-5 w-5" />
            <div className="mt-2 font-bold text-sm leading-tight">Daily Tiffin Plan</div>
            <div className="text-[11px] opacity-90">From ₹89/meal</div>
          </Link>
          <Link to="/student-meals" className="rounded-2xl p-3 text-white" style={{ background: "linear-gradient(135deg, oklch(0.55 0.18 265), oklch(0.7 0.16 285))" }}>
            <GraduationCap className="h-5 w-5" />
            <div className="mt-2 font-bold text-sm leading-tight">Student Meal Plan</div>
            <div className="text-[11px] opacity-90">20% off · Hostel friendly</div>
          </Link>
        </div>
      </section>
      <section className="px-4 pt-5">
  <h3 className="text-sm font-bold mb-3">New Features</h3>

  <div className="grid grid-cols-2 gap-3">

    <Link
      to="/neighbor-food"
      className="rounded-2xl p-3 bg-card border border-border shadow-[var(--shadow-card)]"
    >
      <div className="text-2xl">🏠</div>
      <div className="mt-2 font-bold text-sm">Neighbor Food</div>
      <div className="text-[11px] text-muted-foreground">
        Order from nearby homes
      </div>
    </Link>

    <Link
      to="/street-food"
      className="rounded-2xl p-3 bg-card border border-border shadow-[var(--shadow-card)]"
    >
      <div className="text-2xl">🌮</div>
      <div className="mt-2 font-bold text-sm">Street Food</div>
      <div className="text-[11px] text-muted-foreground">
        Local vendors near you
      </div>
    </Link>

    <Link
      to="/ai-health-report"
      className="rounded-2xl p-3 bg-card border border-border shadow-[var(--shadow-card)]"
    >
      <div className="text-2xl">🤖</div>
      <div className="mt-2 font-bold text-sm">AI Verified Food</div>
      <div className="text-[11px] text-muted-foreground">
        Health & hygiene scores
      </div>
    </Link>

    <Link
      to="/parent-plan"
      className="rounded-2xl p-3 bg-card border border-border shadow-[var(--shadow-card)]"
    >
      <div className="text-2xl">👨‍👩‍👧</div>
      <div className="mt-2 font-bold text-sm">Parent Plans</div>
      <div className="text-[11px] text-muted-foreground">
        Sponsor student meals
      </div>
    </Link>

  </div>
</section>
{/* Nearby Home Kitchens */}
      <section className="pt-6">
        <SectionHeader title="Nearby Home Kitchens" subtitle="Real homes, real cooks near you" link="/chefs" />
        <div className="scroll-x flex gap-3 overflow-x-auto px-4 pb-2">
          {chefItems.map((chef) => (
            <Link key={chef.id} to="/chef/$id" params={{ id: chef.id }} className="w-[260px] flex-shrink-0 overflow-hidden rounded-2xl bg-card shadow-[var(--shadow-card)]">
              <div className="relative h-32">
  <img
    
    src={
      chef.avatar ||
      `https://ui-avatars.com/api/?name=${encodeURIComponent(
        chef.name
      )}`
    }
    alt={chef.kitchenName}
    loading="lazy"
    className="h-full w-full object-cover"
  />

  <button
    onClick={(e) => {
      e.preventDefault();
      saveFavoriteChef(chef);
    }}
    className="absolute right-2 top-2 rounded-full bg-white p-2 shadow"
  >
   <Heart
  className={`h-4 w-4 ${
    favoriteChefs.includes(chef.id)
      ? "fill-red-500 text-red-500"
      : "text-gray-500"
  }`}
/>
  </button>

                {chef.badge && (
                  <span className="absolute left-2 top-2 rounded-full bg-success px-2 py-0.5 text-[10px] font-bold text-success-foreground flex items-center gap-1">
                    <Leaf className="h-2.5 w-2.5" /> {chef.badge}
                  </span>
                )}

                <span
  className={`absolute right-2 bottom-2 rounded-full px-2 py-1 text-[10px] font-bold ${
    chef.isOpen
      ? "bg-green-500 text-white"
      : "bg-red-500 text-white"
  }`}
>
  {chef.isOpen ? "🟢 Open" : "🔴 Closed"}
</span>
              </div>
              <div className="p-3">
                <div className="flex items-center justify-between">
                <div className="flex items-center gap-1">
  <h4 className="font-semibold text-sm">
    {chef.kitchenName}
  </h4>

  {chef.verified && (
    <span className="text-blue-500 text-xs">
      ✔️
    </span>
  )}
</div>
                  <span className="text-[11px] font-bold text-success">★ {chef.rating}</span>
                </div>
                <>
  <p className="text-[11px] text-muted-foreground">
    👨‍🍳 {chef.name}
  </p>

  <p className="text-[11px] text-muted-foreground">
    {chef.speciality}
  </p>
</>
<p className="mt-1 text-[11px] text-muted-foreground">
  ⭐ {chef.rating} • {chef.orders}+ Orders
</p>
<p className="text-[11px] text-muted-foreground">
  🚴 {chef.deliveryTime || 25} mins
</p>

<p className="text-[11px] text-muted-foreground">
  📍 {chef.city || "Lucknow"}
</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Festival */}
      <section className="px-4 pt-4">
        <Link to="/festival" className="flex items-center gap-3 rounded-2xl border border-warning/40 bg-warning/10 p-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-warning text-xl">🪔</div>
          <div className="flex-1">
            <div className="font-bold text-sm">Festival Special Menu</div>
            <div className="text-[11px] text-muted-foreground">Diwali sweets & thalis from home chefs</div>
          </div>
          <ChevronRight className="h-5 w-5 text-muted-foreground" />
        </Link>
      </section>

      {/* Popular Dishes */}
      <section className="pt-5 pb-4">
        <div className="px-4 flex items-center justify-between mb-3">
          <div>
            <h3 className="text-sm font-bold flex items-center gap-1.5"><Flame className="h-4 w-4 text-primary" /> Popular near you</h3>
            <p className="text-[11px] text-muted-foreground">Hot from the home kitchen</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 px-4">
         {sortedFoodItems.map((dish) => (
    <DishCard
      key={dish.id}
      dish={dish}
    />
  ))}
        </div>
      </section>

      <section className="px-4 pb-6">
        <Link to="/category/$slug" params={{ slug: "homemade" }} className="flex h-12 items-center justify-center rounded-xl border border-primary/30 bg-primary/5 text-sm font-semibold text-primary">
          See all homemade food
        </Link>
      </section>
    </PhoneShell>
  );
}

function SectionHeader({ title, subtitle, link }: { title: string; subtitle?: string; link?: string }) {
  return (
    <div className="flex items-end justify-between px-4 pb-3">
      <div>
        <h3 className="text-sm font-bold">{title}</h3>
        {subtitle && <p className="text-[11px] text-muted-foreground">{subtitle}</p>}
      </div>
      {link && <Link to={link} className="text-xs font-semibold text-primary">See all</Link>}
    </div>
  );
}
