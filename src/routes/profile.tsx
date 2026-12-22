import { useEffect, useState } from "react";
import { auth, db } from "@/lib/firebase";
import {
  doc,
  getDoc,
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { PhoneShell } from "@/components/PhoneShell";
import {
  ChevronRight,
  Heart,
  MapPin,
  Gift,
  HelpCircle,
  Coins,
  ShoppingBag,
  Settings,
  ChefHat,
  Bike,
  Shield,
} from "lucide-react";
import { signOut, onAuthStateChanged, type User } from "firebase/auth";

export const Route = createFileRoute("/profile")({ component: Profile });

function Profile() {
  const navigate = useNavigate();

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [userData, setUserData] = useState<any>(null);
  const [reviewsCount, setReviewsCount] = useState(0);
  const [ordersCount, setOrdersCount] = useState(0);

  // 1) Sirf auth state sunna + redirect (Firestore ka isse koi lena-dena nahi)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthLoading(false);
    });
    return unsubscribe;
  }, []);

  // 2) Auth ready hone ke baad hi redirect
  useEffect(() => {
    if (!authLoading && !authUser) {
      navigate({ to: "/login", replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, authUser]);

  // 3) User mile to profile data load karo
  useEffect(() => {
    if (!authUser) return;
    let cancelled = false;

    const loadProfile = async () => {
      // Pehle Firebase Auth ka data dikha do (Firestore fail ho to bhi page chale)
      const baseProfile = {
        uid: authUser.uid,
        name:
          authUser.displayName || authUser.email?.split("@")[0] || "User",
        email: authUser.email || "",
        phone: authUser.phoneNumber || "",
        rewardCoins: 0,
      };
      if (!cancelled) setUserData(baseProfile);

      try {
        const docSnap = await getDoc(doc(db, "users", authUser.uid));
        if (!cancelled && docSnap.exists()) {
          setUserData({ ...baseProfile, ...docSnap.data() });
        }
      } catch (error) {
        console.error("User doc error:", error);
      }

      try {
        const ordersSnap = await getDocs(
          query(collection(db, "orders"), where("userId", "==", authUser.uid))
        );
        if (!cancelled) setOrdersCount(ordersSnap.size);
      } catch (error) {
        console.error("Orders error:", error);
      }

      try {
        const reviewsSnap = await getDocs(
          query(collection(db, "reviews"), where("userId", "==", authUser.uid))
        );
        if (!cancelled) setReviewsCount(reviewsSnap.size);
      } catch (error) {
        console.error("Reviews error:", error);
      }
    };

    loadProfile();
    return () => {
      cancelled = true;
    };
  }, [authUser]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate({ to: "/login", replace: true });
    } catch (error) {
      console.error("Logout error:", error);
      alert("Logout failed. Please try again.");
    }
  };

  const sections = [
    {
      title: "Your Activity",
      items: [
        { icon: ShoppingBag, label: "Order History", to: "/orders" },
        { icon: Heart, label: "Favourites", to: "/" },
        { icon: MapPin, label: "Saved Addresses", to: "/addresses" },
      ],
    },
    {
      title: "Rewards",
      items: [
        {
          icon: Coins,
          label: `GharCoins · ${userData?.rewardCoins || 0}`,
          to: "/rewards",
        },
        { icon: Gift, label: "Refer & Earn ₹100", to: "/refer" },
      ],
    },
    
    {
      title: "Switch role",
      items: [
        {
          icon: ChefHat,
          label: "Home Chef Dashboard",
          to: "/chef-dashboard",
        },
        {
          icon: Bike,
          label: "Delivery Partner Login",
          to: "/delivery-login",
        },
        {
          icon: Shield,
          label: "Admin Login",
          to: "/admin-login",
        },
      ],
    },
    
    {
      title: "Help & Settings",
      items: [
        { icon: HelpCircle, label: "Help & Support", to: "/help" },
        { icon: Settings, label: "Settings", to: "/settings" },
      ],
    },
  ];

  const memberLevel =
    ordersCount >= 15 ? "Gold" : ordersCount >= 5 ? "Silver" : "Bronze";

  const healthLevel =
    ordersCount >= 20
      ? "Health Champion"
      : ordersCount >= 10
      ? "Health Conscious User"
      : "Healthy Beginner";

  const referralCode =
    userData?.uid?.slice(0, 6).toUpperCase() || "GHR001";

  if (authLoading || !authUser) {
    return (
      <PhoneShell>
        <div className="min-h-[60vh] flex items-center justify-center">
          <p className="text-muted-foreground">Loading your profile...</p>
        </div>
      </PhoneShell>
    );
  }

  return (
    <PhoneShell>
      <div className="bg-gradient-to-b from-[oklch(0.97_0.04_50)] to-background px-4 pt-6 pb-5">
        <div className="flex items-center gap-4">
          <div className="h-16 w-16 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-2xl font-bold shadow-[var(--shadow-glow)]">
            {userData?.name
              ?.split(" ")
              .map((n: string) => n[0])
              .join("")
              .slice(0, 2)
              .toUpperCase() || "..."}
          </div>

          <div className="flex-1">
            <h1 className="text-lg font-bold">{userData?.name || "Loading..."}</h1>
            <p className="text-xs text-muted-foreground">
              {userData
                ? [userData.phone, userData.email].filter(Boolean).join(" · ")
                : "Loading profile..."}
            </p>
            <Link
              to="/edit-profile"
              className="mt-1 inline-block text-xs font-semibold text-primary"
            >
              Edit Profile
            </Link>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-card p-3 shadow-[var(--shadow-soft)]">
          <Link to="/orders" className="text-center">
            <div className="text-lg font-extrabold text-primary">{ordersCount}</div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
              Orders
            </div>
          </Link>

          <div className="text-center">
            <div className="text-lg font-extrabold text-primary">
              {userData?.rewardCoins || 0}
            </div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
              Coins
            </div>
          </div>

          <Link to="/my-reviews" className="text-center">
            <div className="text-lg font-extrabold text-primary">{reviewsCount}</div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
              Reviews
            </div>
          </Link>
        </div>

        <div className="rounded-xl border p-3 mt-3">
          <h3 className="font-semibold mb-2">About</h3>
          <p className="text-sm text-muted-foreground">
            {userData?.description || "No description added"}
          </p>
        </div>

        <div className="mt-3 rounded-xl bg-warning/10 border border-warning/30 p-3 text-center">
          ⭐ {memberLevel} Member
          <p className="text-xs text-muted-foreground">
            {memberLevel === "Gold"
              ? "Free delivery on orders above ₹199"
              : memberLevel === "Silver"
              ? "Extra rewards on every order"
              : "Place more orders to unlock benefits"}
          </p>
        </div>

        <div className="mt-3 rounded-xl bg-green-50 border border-green-200 p-3">
          🛡️ {healthLevel}
          <p className="text-xs">
            {healthLevel === "Health Champion"
              ? "You regularly choose healthy homemade meals."
              : healthLevel === "Health Conscious User"
              ? "Building healthy eating habits."
              : "Order more healthy meals to improve your health badge."}
          </p>
        </div>

        <div className="mt-3 rounded-xl bg-blue-50 border border-blue-200 p-3">
          🎁 Invite Friends
          <p className="text-xs">
            Earn ₹100 + 50 GharCoins for every successful referral.
          </p>
          <div className="mt-2 flex items-center justify-between rounded-lg bg-white px-3 py-2">
            <span className="font-semibold">{referralCode}</span>
            <button
              onClick={() => {
                navigator.clipboard.writeText(referralCode);
                alert("Referral Code Copied!");
              }}
              className="text-primary text-sm font-semibold"
            >
              Copy
            </button>
          </div>
        </div>
      </div>

      <div className="px-4 pb-6 space-y-5">
        {sections.map((sec) => (
          <div key={sec.title}>
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2 px-1">
              {sec.title}
            </h3>
            <div className="rounded-2xl bg-card shadow-[var(--shadow-soft)] overflow-hidden">
              {sec.items.map((it) => {
                const Icon = it.icon;
                return (
                  <Link
                    key={it.label}
                    to={it.to}
                    className="flex items-center gap-3 px-4 py-3.5 border-b border-border last:border-0 active:bg-muted"
                  >
                    <Icon className="h-4 w-4 text-primary" />
                    <span className="flex-1 text-sm font-medium">{it.label}</span>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </Link>
                );
              })}
            </div>
          </div>
        ))}

        <button
          onClick={handleLogout}
          className="w-full rounded-xl bg-red-500 text-white py-3 font-semibold"
        >
          Logout
        </button>

        <p className="text-center text-[11px] text-muted-foreground">
          GharKaKhana v1.0 · Made with 🧡 in India
        </p>
      </div>
    </PhoneShell>
  );
}