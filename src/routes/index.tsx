
import { createFileRoute, Link } from "@tanstack/react-router";
import { PhoneShell } from "@/components/PhoneShell";
import { DishCard } from "@/components/DishCard";
import {
  Bell,
  Search,
  Coins,
  ChevronRight,
  Sparkles,
  Calendar,
  GraduationCap,
  Flame,
  Leaf,
  Copy,
  Heart,
} from "lucide-react";
import {
  collection,
  getDocs,
  doc,
  onSnapshot,
  query,
  where,
  addDoc,
  deleteDoc,
  limit,
  orderBy,
} from "firebase/firestore";
import { useEffect, useState } from "react";
import { db, auth } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { useFavorites } from "@/lib/favorites";

function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
) {
  const toRadians = (value: number) => (value * Math.PI) / 180;

  const earthRadius = 6371;

  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return earthRadius * c;
}


export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "GharKaKhana – Homemade Food, Delivered" },
      {
        name: "description",
        content:
          "Order healthy homemade food from neighborhood chefs, tiffin services, and home kitchens near you.",
      },
    ],
  }),
  component: Home,
});

function Home() {

  const [coins, setCoins] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [favoriteChefs, setFavoriteChefs] = useState<string[]>([]);
  const [foodItems, setFoodItems] = useState<any[]>([]);
  const [categoryItems, setCategoryItems] = useState<any[]>([]);
  const [offer, setOffer] = useState<any>(null);
  const [chefItems, setChefItems] = useState<any[]>([]);
  const [defaultAddress, setDefaultAddress] = useState<any>(null);

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  // Filter states
  const [nearbyRadius, setNearbyRadius] = useState("5");
  const [selectedPrice, setSelectedPrice] = useState("All");
  const [foodType, setFoodType] = useState("All");
  const [offersOnly, setOffersOnly] = useState(false);
  const [ratingOnly, setRatingOnly] = useState(false);
  const [sortBy, setSortBy] = useState("Recommended");

  const setFavorites = useFavorites((s) => s.setFavorites);

  // GharCoins listener
  useEffect(() => {
    let unsubscribeUser: (() => void) | undefined;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      unsubscribeUser?.();

      if (!user) {
        setCoins(0);
        return;
      }

      const userRef = doc(db, "users", user.uid);

      unsubscribeUser = onSnapshot(userRef, (snapshot) => {
        if (snapshot.exists()) {
          const balance = snapshot.data().rewardCoins;
          setCoins(typeof balance === "number" ? balance : 0);
        } else {
          setCoins(0);
        }
      });
    });

    return () => {
      unsubscribeAuth();
      unsubscribeUser?.();
    };
  }, []);

  // Save / remove favorite chef
  const saveFavoriteChef = async (chef: any) => {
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
      await deleteDoc(snap.docs[0].ref);

      setFavoriteChefs((prev) =>
        prev.filter((id) => id !== chef.id)
      );

      return;
    }

    await addDoc(collection(db, "favoriteChefs"), {
      userId: user.uid,
      chefId: chef.id,
      chefName: chef.name,
      avatar: chef.avatar,
      speciality: chef.speciality,
      createdAt: new Date(),
    });

    setFavoriteChefs((prev) => [...prev, chef.id]);
  };

  // Fetch dishes
  useEffect(() => {
    const fetchDishes = async () => {
      const snapshot = await getDocs(collection(db, "dishes"));

      const data = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      data.sort(
        (a: any, b: any) =>
          (b.rating || 0) - (a.rating || 0)
      );

      setFoodItems(data);
    };

    fetchDishes();
  }, []);

  
  // Fetch approved, active and open chefs
useEffect(() => {
  const fetchChefs = async () => {
    try {
      const q = query(
        collection(db, "chefs"),
        where("status", "==", "approved"),
        where("isActive", "==", true),
        where("isOpen", "==", true)
      );

      const snapshot = await getDocs(q);

console.log("CHEF QUERY SIZE:", snapshot.size);

const data = snapshot.docs.map((chefDoc) => ({
  id: chefDoc.id,
  ...chefDoc.data(),
}));

console.log("FETCHED CHEFS:", data);

setChefItems(data);


    } catch (error) {
      console.error("Error fetching nearby chefs:", error);
    }
  };

  fetchChefs();
}, []);

  // Load favorites and notifications
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) return;

      const q = query(
        collection(db, "favorites"),
        where("userId", "==", user.uid)
      );

      const snap = await getDocs(q);

      const ids = snap.docs.map((doc) => doc.data().dishId);

      setFavorites(ids);

      const chefQuery = query(
        collection(db, "favoriteChefs"),
        where("userId", "==", user.uid)
      );

      const chefSnap = await getDocs(chefQuery);

      const chefIds = chefSnap.docs.map(
        (doc) => doc.data().chefId
      );

      setFavoriteChefs(chefIds);

      const notificationsQuery = query(
        collection(db, "notifications"),
        where("userId", "==", user.uid),
        where("read", "==", false)
      );

      const notificationsSnap = await getDocs(notificationsQuery);

      setUnreadCount(notificationsSnap.size);
    });

    return () => unsubscribe();
  }, [setFavorites]);

  // Fetch customer's default address
useEffect(() => {
  let unsubscribeAuth: (() => void) | undefined;

  unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
    if (!user) {
      setDefaultAddress(null);
      return;
    }

    try {
      const q = query(
        collection(db, "addresses"),
        where("userId", "==", user.uid),
        where("isDefault", "==", true),
        limit(1)
      );

      const snapshot = await getDocs(q);

      if (!snapshot.empty) {
        setDefaultAddress({
          id: snapshot.docs[0].id,
          ...snapshot.docs[0].data(),
        });
      } else {
        setDefaultAddress(null);
      }
    } catch (error) {
      console.error("Default address error:", error);
      setDefaultAddress(null);
    }
  });

  return () => {
    unsubscribeAuth?.();
  };
}, []);

  // Fetch offer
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

  // Fetch categories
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
          (a.order || 0) - (b.order || 0)
      );

      setCategoryItems(data.slice(0, 8));
    };

    fetchCategories();
  }, []);

  // Filter dishes
  const filteredFoodItems = foodItems.filter((dish) => {
    const searchText = search.toLowerCase();

    // Search
    const matchSearch =
      dish.name?.toLowerCase().includes(searchText) ||
      dish.description?.toLowerCase().includes(searchText) ||
      dish.chefName?.toLowerCase().includes(searchText) ||
      dish.kitchenName?.toLowerCase().includes(searchText) ||
      dish.category?.toLowerCase().includes(searchText);

    // Category
    const matchCategory =
      selectedCategory === "All" ||
      dish.category === selectedCategory;

    // Availability
    const matchAvailable = dish.available !== false;

    // Price
    const price = Number(dish.price || 0);
    let matchPrice = true;

    if (selectedPrice === "Under 100") {
      matchPrice = price < 100;
    } else if (selectedPrice === "100-200") {
      matchPrice = price >= 100 && price <= 200;
    } else if (selectedPrice === "200-300") {
      matchPrice = price > 200 && price <= 300;
    } else if (selectedPrice === "Above 300") {
      matchPrice = price > 300;
    }

    // Veg / Non-Veg
    const matchFoodType =
      foodType === "All" ||
      (foodType === "Veg" && dish.veg === true) ||
      (foodType === "Non-Veg" && dish.veg === false);

    // Offers
    const matchOffers =
      !offersOnly || Number(dish.discount || 0) > 0;

    // Rating
    const matchRating =
      !ratingOnly || Number(dish.rating || 0) >= 4;

    return (
      matchSearch &&
      matchCategory &&
      matchAvailable &&
      matchPrice &&
      matchFoodType &&
      matchOffers &&
      matchRating
    );
  });

  // Sorting
  const sortedFoodItems = [...filteredFoodItems].sort(
    (a: any, b: any) => {
      if (sortBy === "Price Low to High") {
        return Number(a.price || 0) - Number(b.price || 0);
      }

      if (sortBy === "Price High to Low") {
        return Number(b.price || 0) - Number(a.price || 0);
      }

      if (sortBy === "Top Rated") {
        return Number(b.rating || 0) - Number(a.rating || 0);
      }

      // Recommended
      if ((a.isPopular ? 1 : 0) !== (b.isPopular ? 1 : 0)) {
        return (b.isPopular ? 1 : 0) - (a.isPopular ? 1 : 0);
      }

      return Number(b.rating || 0) - Number(a.rating || 0);
    }
  );

  // Calculate nearby kitchen distances
const nearbyChefs = (() => {
  const customerLat = defaultAddress?.latitude;
  console.log("CUSTOMER ADDRESS:", defaultAddress);
console.log("CHEF ITEMS:", chefItems);
  const customerLng = defaultAddress?.longitude;

  if (
    typeof customerLat !== "number" ||
    typeof customerLng !== "number"
  ) {
    return [];
  }

  return chefItems
    .filter(
      (chef) =>
        typeof chef.latitude === "number" &&
        typeof chef.longitude === "number"
    )
    .map((chef) => ({
      ...chef,
      distance: calculateDistance(
        customerLat,
        customerLng,
        chef.latitude,
        chef.longitude
      ),
    }))
    .filter(
      (chef) => chef.distance <= Number(nearbyRadius)
    )
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 5);
})();

  return (
    <PhoneShell>

      {/* Header */}
      <div className="bg-gradient-to-b from-[oklch(0.97_0.04_50)] to-background px-4 pt-4 pb-3">
        <div className="flex items-center justify-between">
          <div>
            <Link
              to="/addresses"
              className="block cursor-pointer rounded-lg transition-colors hover:bg-black/5"
            >
              <p className="text-xs text-muted-foreground">
                Deliver To
              </p>

              <div className="flex items-center gap-1">
                <h3 className="font-semibold">
                  {defaultAddress?.addressType || "Add Delivery Address"}
                </h3>
                <ChevronRight className="h-4 w-4" />
              </div>

              <p className="text-xs text-muted-foreground">
                {defaultAddress
                  ? `${defaultAddress.houseNo || ""}, ${defaultAddress.city || ""}`
                  : "Tap to add your delivery address"}
              </p>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/rewards"
              className="flex items-center gap-1 rounded-full bg-warning/20 px-2.5 py-1.5 text-xs font-bold text-[oklch(0.45_0.15_60)]"
            >
              <Coins className="h-3.5 w-3.5" /> {coins}
            </Link>

            <Link
              to="/notification"
              className="relative flex h-9 w-9 items-center justify-center rounded-full bg-card border border-border"
            >
              <Bell className="h-4 w-4" />

              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </Link>
          </div>
        </div>

        {/* Search */}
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

      {/* GharCoins */}
      <Link
        to="/rewards"
        className="block mx-4 mt-3 rounded-xl bg-yellow-100 p-3 hover:bg-yellow-200 transition-colors"
      >
        <h3 className="font-bold">💰 Earn GharCoins</h3>
        <p className="text-sm">
          Get 10 GharCoins on every delivered order and redeem rewards.
        </p>
        <p className="mt-2 text-xs font-semibold text-yellow-800">
          View Rewards →
        </p>
      </Link>

      {/* Hero Banner */}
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

            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(
                  offer?.coupon || "GHAR50"
                );
                alert("Coupon code copied!");
              }}
              className="inline-flex items-center gap-1 font-bold underline"
            >
              {offer?.coupon || "GHAR50"}
              <Copy className="h-3 w-3" />
            </button>

            {offer?.discount && (
              <> · Flat {offer.discount}% OFF</>
            )}
          </p>
        </div>
      </div>

      {/* Categories */}
      <section className="px-4 pt-5">
        <h3 className="text-sm font-bold mb-3">
          What's on your mind?
        </h3>

        <div className="flex gap-3 overflow-x-auto pb-2">
          <button
            onClick={() => setSelectedCategory("All")}
            className="flex min-w-[68px] flex-col items-center gap-1.5"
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
            <span className="text-[11px]">All</span>
          </button>

          {categoryItems.map((c: any) => (
            <button
              key={c.slug}
              onClick={() => setSelectedCategory(c.name)}
              className="flex min-w-[68px] flex-col items-center gap-1.5"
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
              <span className="text-[11px] font-medium text-center">
                {c.name}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Food Filters */}
      <section className="px-4 pt-4 space-y-3">

        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold">Filter & Sort</h3>

          <button
            onClick={() => {
              setSelectedCategory("All");
              setSelectedPrice("All");
              setFoodType("All");
              setOffersOnly(false);
              setRatingOnly(false);
              setSortBy("Recommended");
              setSearch("");
            }}
            className="text-xs text-primary font-semibold"
          >
            Clear Filters
          </button>
        </div>

        {/* Price */}
        <div>
          <p className="mb-2 text-xs font-semibold text-muted-foreground">
            Price Range
          </p>

          <div className="flex gap-2 overflow-x-auto pb-2">
            {[
              "All",
              "Under 100",
              "100-200",
              "200-300",
              "Above 300",
            ].map((price) => (
              <button
                key={price}
                onClick={() => setSelectedPrice(price)}
                className={`shrink-0 rounded-full border px-3 py-2 text-xs ${
                  selectedPrice === price
                    ? "bg-primary text-primary-foreground"
                    : "bg-card"
                }`}
              >
                {price === "All"
                  ? "All Prices"
                  : price === "Under 100"
                  ? "Under ₹100"
                  : price === "100-200"
                  ? "₹100–₹200"
                  : price === "200-300"
                  ? "₹200–₹300"
                  : "Above ₹300"}
              </button>
            ))}
          </div>
        </div>

        {/* Food Type */}
        <div>
          <p className="mb-2 text-xs font-semibold text-muted-foreground">
            Food Type
          </p>

          <div className="flex gap-2">
            {["All", "Veg", "Non-Veg"].map((type) => (
              <button
                key={type}
                onClick={() => setFoodType(type)}
                className={`rounded-full border px-3 py-2 text-xs ${
                  foodType === type
                    ? "bg-primary text-primary-foreground"
                    : "bg-card"
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        {/* Offers and Rating */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setOffersOnly(!offersOnly)}
            className={`rounded-full border px-3 py-2 text-xs ${
              offersOnly
                ? "bg-primary text-primary-foreground"
                : "bg-card"
            }`}
          >
            🏷 Offers
          </button>

          <button
            onClick={() => setRatingOnly(!ratingOnly)}
            className={`rounded-full border px-3 py-2 text-xs ${
              ratingOnly
                ? "bg-primary text-primary-foreground"
                : "bg-card"
            }`}
          >
            ⭐ 4.0+ Rating
          </button>
        </div>

        {/* Sort */}
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold">
            Sort By
          </span>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="rounded-lg border bg-card px-3 py-2 text-xs"
          >
            <option value="Recommended">Recommended</option>
            <option value="Price Low to High">
              Price: Low to High
            </option>
            <option value="Price High to Low">
              Price: High to Low
            </option>
            <option value="Top Rated">Top Rated</option>
          </select>
        </div>

        <p className="text-xs text-muted-foreground">
          {sortedFoodItems.length} dishes found
        </p>
      </section>

      {/* Order From Neighbors */}
      <div className="px-4 pt-4">
        <Link
          to="/neighbor-food"
          className="block rounded-2xl bg-green-50 border border-green-200 p-4"
        >
          <h3 className="font-bold">
            🏡 Order From Your Neighbors
          </h3>
          <p className="text-sm text-muted-foreground">
            Healthy homemade meals near you
          </p>
        </Link>
      </div>

      {/* Quick Links */}
      <section className="px-4 pt-5">
        <div className="grid grid-cols-2 gap-3">
          <Link
            to="/tiffin"
            className="rounded-2xl p-3 text-white"
            style={{ background: "var(--gradient-fresh)" }}
          >
            <Calendar className="h-5 w-5" />
            <div className="mt-2 font-bold text-sm leading-tight">
              Daily Tiffin Plan
            </div>
            <div className="text-[11px] opacity-90">
              From ₹89/meal
            </div>
          </Link>

          <Link
            to="/student-meals"
            className="rounded-2xl p-3 text-white"
            style={{
              background:
                "linear-gradient(135deg, oklch(0.55 0.18 265), oklch(0.7 0.16 285))",
            }}
          >
            <GraduationCap className="h-5 w-5" />
            <div className="mt-2 font-bold text-sm leading-tight">
              Student Meal Plan
            </div>
            <div className="text-[11px] opacity-90">
              20% off · Hostel friendly
            </div>
          </Link>
        </div>
      </section>

      {/* New Features */}
      <section className="px-4 pt-5">
        <h3 className="text-sm font-bold mb-3">
          New Features
        </h3>

        <div className="grid grid-cols-2 gap-3">
          <Link
            to="/neighbor-food"
            className="rounded-2xl p-3 bg-card border border-border shadow-[var(--shadow-card)]"
          >
            <div className="text-2xl">🏠</div>
            <div className="mt-2 font-bold text-sm">
              Neighbor Food
            </div>
            <div className="text-[11px] text-muted-foreground">
              Order from nearby homes
            </div>
          </Link>

          <Link
            to="/street-food"
            className="rounded-2xl p-3 bg-card border border-border shadow-[var(--shadow-card)]"
          >
            <div className="text-2xl">🌮</div>
            <div className="mt-2 font-bold text-sm">
              Street Food
            </div>
            <div className="text-[11px] text-muted-foreground">
              Local vendors near you
            </div>
          </Link>

          <Link
            to="/ai-health-report"
            className="rounded-2xl p-3 bg-card border border-border shadow-[var(--shadow-card)]"
          >
            <div className="text-2xl">🤖</div>
            <div className="mt-2 font-bold text-sm">
              AI Verified Food
            </div>
            <div className="text-[11px] text-muted-foreground">
              Health & hygiene scores
            </div>
          </Link>

          <Link
            to="/parent-plan"
            className="rounded-2xl p-3 bg-card border border-border shadow-[var(--shadow-card)]"
          >
            <div className="text-2xl">👨‍👩‍👧</div>
            <div className="mt-2 font-bold text-sm">
              Parent Plans
            </div>
            <div className="text-[11px] text-muted-foreground">
              Sponsor student meals
            </div>
          </Link>
        </div>
      </section>


      {/* Nearby Home Kitchens */}
<section className="pt-6">
  <SectionHeader
    title="Nearby Home Kitchens"
    subtitle="Real homes, real cooks near you"
    link="/chefs"
  />

  <div className="px-4 pb-3">
    <div className="flex items-center justify-between gap-2">
      <p className="text-xs font-semibold text-muted-foreground">
        Kitchens within
      </p>

      <select
        value={nearbyRadius}
        onChange={(e) => setNearbyRadius(e.target.value)}
        className="rounded-lg border border-border bg-card px-3 py-2 text-xs"
      >
        <option value="2">2 km</option>
        <option value="5">5 km</option>
        <option value="10">10 km</option>
        <option value="25">25 km</option>
      </select>
    </div>
  </div>

  {!defaultAddress ||
  typeof defaultAddress.latitude !== "number" ||
  typeof defaultAddress.longitude !== "number" ? (
    <div className="mx-4 rounded-2xl border border-orange-200 bg-orange-50 p-4">
      <p className="text-sm font-bold text-orange-800">
        📍 Delivery location required
      </p>

      <p className="mt-1 text-xs text-orange-700">
        Nearby kitchens dekhne ke liye pehle apne delivery address mein
        current location save karein.
      </p>

      <Link
        to="/addresses"
        className="mt-3 inline-flex rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
      >
        Add / Update Location
      </Link>
    </div>
  ) : nearbyChefs.length === 0 ? (
    <div className="mx-4 rounded-2xl border border-border bg-card p-4 text-center">
      <p className="text-sm font-semibold">
        No kitchens found within {nearbyRadius} km
      </p>

      <p className="mt-1 text-xs text-muted-foreground">
        Try increasing the distance radius.
      </p>
    </div>
  ) : (
    <div className="scroll-x flex gap-3 overflow-x-auto px-4 pb-2">
      {nearbyChefs.map((chef) => (
        <Link
          key={chef.id}
          to="/chef/$id"
          params={{ id: chef.id }}
          className="w-[260px] flex-shrink-0 overflow-hidden rounded-2xl bg-card shadow-[var(--shadow-card)]"
        >
          <div className="relative h-32">
            <img
              src={
                chef.avatar ||
                `https://ui-avatars.com/api/?name=${encodeURIComponent(
                  chef.name || "Home Chef"
                )}`
              }
              alt={chef.kitchenName || "Home Kitchen"}
              loading="lazy"
              className="h-full w-full object-cover"
            />

            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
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
              <span className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-success px-2 py-0.5 text-[10px] font-bold text-success-foreground">
                <Leaf className="h-2.5 w-2.5" />
                {chef.badge}
              </span>
            )}

            <span className="absolute bottom-2 right-2 rounded-full bg-green-500 px-2 py-1 text-[10px] font-bold text-white">
              🟢 Open
            </span>
          </div>

          <div className="p-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1">
                <h4 className="text-sm font-semibold">
                  {chef.kitchenName || "Home Kitchen"}
                </h4>

                {chef.verified && (
                  <span className="text-xs text-blue-500">✔️</span>
                )}
              </div>

              <span className="text-[11px] font-bold text-success">
                ★ {chef.rating || 0}
              </span>
            </div>

            <p className="text-[11px] text-muted-foreground">
              👨‍🍳 {chef.name}
            </p>

            <p className="text-[11px] text-muted-foreground">
              {chef.speciality || "Homemade Food"}
            </p>

            <p className="mt-1 text-[11px] text-muted-foreground">
              ⭐ {chef.rating || 0} • {chef.orders || 0}+ Orders
            </p>

            <p className="text-[11px] text-muted-foreground">
              🚴 {chef.deliveryTime || 25} mins
            </p>

            <p className="mt-1 text-xs font-bold text-green-700">
              📍 {chef.distance < 1
                ? `${Math.round(chef.distance * 1000)} m away`
                : `${chef.distance.toFixed(1)} km away`}
            </p>
          </div>
        </Link>
      ))}
    </div>
  )}
</section>

      {/* Festival */}
      <section className="px-4 pt-4">
        <Link
          to="/festival"
          className="flex items-center gap-3 rounded-2xl border border-warning/40 bg-warning/10 p-3"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-warning text-xl">
            🪔
          </div>

          <div className="flex-1">
            <div className="font-bold text-sm">
              Festival Special Menu
            </div>
            <div className="text-[11px] text-muted-foreground">
              Diwali sweets & thalis from home chefs
            </div>
          </div>

          <ChevronRight className="h-5 w-5 text-muted-foreground" />
        </Link>
      </section>

      {/* Popular Dishes */}
      <section className="pt-5 pb-4">
        <div className="px-4 flex items-center justify-between mb-3">
          <div>
            <h3 className="text-sm font-bold flex items-center gap-1.5">
              <Flame className="h-4 w-4 text-primary" />
              Popular near you
            </h3>
            <p className="text-[11px] text-muted-foreground">
              Hot from the home kitchen
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 px-4">
          {sortedFoodItems.map((dish) => (
            <DishCard key={dish.id} dish={dish} />
          ))}
        </div>
      </section>

      {/* See All */}
      <section className="px-4 pb-6">
        <Link
          to="/category/$slug"
          params={{ slug: "homemade" }}
          className="flex h-12 items-center justify-center rounded-xl border border-primary/30 bg-primary/5 text-sm font-semibold text-primary"
        >
          See all homemade food
        </Link>
      </section>

    </PhoneShell>
  );
}

function SectionHeader({
  title,
  subtitle,
  link,
}: {
  title: string;
  subtitle?: string;
  link?: string;
}) {
  return (
    <div className="flex items-end justify-between px-4 pb-3">
      <div>
        <h3 className="text-sm font-bold">{title}</h3>
        {subtitle && (
          <p className="text-[11px] text-muted-foreground">
            {subtitle}
          </p>
        )}
      </div>

      {link && (
        <Link
          to={link}
          className="text-xs font-semibold text-primary"
        >
          See all
        </Link>
      )}
    </div>
  );
}
