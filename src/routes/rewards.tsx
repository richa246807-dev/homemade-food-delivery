import { createFileRoute } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import { Coins, Gift, Zap } from "lucide-react";
import { useEffect, useState } from "react";
import { auth, db } from "@/lib/firebase";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { Link } from "@tanstack/react-router";

export const Route = createFileRoute("/rewards")({ component: Rewards });

function Rewards() {
  const [earnedCoins, setEarnedCoins] = useState(0);
const [redeemedCoins, setRedeemedCoins] = useState(0);
  const [coins, setCoins] = useState(0);
  const tier =
  coins >= 500
    ? "Gold"
    : coins >= 200
    ? "Silver"
    : "Bronze";

    const earnWays = [
      {
        i: Zap,
        t: "Order homemade food",
        s: `Total Earned: ${earnedCoins} coins`,
      },
      {
        i: Gift,
        t: "Refer a friend",
        s: "Earn +100 coins per successful referral",
      },
      {
        i: Coins,
        t: "Daily streak bonus",
        s: `Current Balance: ${coins} coins`,
      },
    ];

    const redeemReward = async (
      requiredCoins: number,
      rewardName: string
    ) => {
      const user = auth.currentUser;
    
      if (!user) return;
    
      if (coins < requiredCoins) {
        alert("Not enough coins!");
        return;
      }
    
      const userRef = doc(db, "users", user.uid);
    
      await updateDoc(userRef, {
        rewardCoins: coins - requiredCoins,
        redeemedCoins: redeemedCoins + requiredCoins,
      });
    
      alert(`${rewardName} Redeemed Successfully!`);
    
      setCoins(coins - requiredCoins);
      setRedeemedCoins(
        redeemedCoins + requiredCoins
      );
    };

  useEffect(() => {
    const fetchCoins = async () => {
      const user = auth.currentUser;
  
      if (!user) return;
  
      const snap = await getDoc(
        doc(db, "users", user.uid)
      );
  
      if (snap.exists()) {
        setCoins(
          snap.data().rewardCoins || 0
        );
        setEarnedCoins(
          snap.data().earnedCoins || 0
        );
        
        setRedeemedCoins(
          snap.data().redeemedCoins || 0
        );
      }
    };
  
    fetchCoins();
  }, []);

  return (
    <div className="phone-frame flex flex-col bg-background">
      <TopBar title="GharCoins" />
      <div className="m-4 rounded-2xl p-5 text-white shadow-[var(--shadow-glow)]" style={{ background: "var(--gradient-warm)" }}>
        <div className="flex items-center gap-2 text-xs font-bold uppercase opacity-90"><Coins className="h-4 w-4" /> Your Balance</div>
        <div className="mt-2 text-5xl font-extrabold">{coins}</div>
        <p className="mt-1 text-sm opacity-90">≈ ₹{coins} savings</p>
        <div className="mt-4 grid grid-cols-3 divide-x divide-white/30 rounded-xl bg-white/15 backdrop-blur text-center text-xs py-2.5">
        <div>
  <b className="block text-base">
    +{earnedCoins}
  </b>
  earned
</div>

<div>
  <b className="block text-base">
    {redeemedCoins}
  </b>
  redeemed
</div>
          <div><b className="block text-base"></b>{tier}</div>
        </div>
      </div>

      <div className="px-4">
        <h3 className="text-sm font-bold mb-2">Earn more coins</h3>
        <div className="space-y-2">
        {earnWays.map((x) => {
            const Icon = x.i;
            return (
              <div key={x.t} className="flex items-center gap-3 rounded-2xl bg-card p-3 border border-border">
                <div className="h-10 w-10 rounded-xl bg-primary/15 text-primary flex items-center justify-center"><Icon className="h-5 w-5" /></div>
                <div className="flex-1"><div className="text-sm font-semibold">{x.t}</div><div className="text-[11px] text-muted-foreground">{x.s}</div></div>
                {x.t === "Refer a friend" ? (
<Link
to="/refer"
className="text-xs font-bold text-primary"
>
REFER →
</Link>
) : (
  <Link
    to="/rewards-history"
    className="text-xs font-bold text-primary"
  >
    VIEW →
  </Link>
)}

              </div>
            );
          })}
        </div>

        <h3 className="text-sm font-bold mt-5 mb-2">Redeem</h3>
        <div className="grid grid-cols-2 gap-3 pb-6">
        {[
  { title: "₹50 OFF", coins: 50 },
  { title: "Free delivery", coins: 30 },
  { title: "₹100 OFF", coins: 100 },
  { title: "Mystery Box", coins: 200 },
].map((reward) => (
            <div key={reward.title} className="rounded-2xl bg-card border border-dashed border-primary/40 p-3 text-center">
              <Gift className="mx-auto h-6 w-6 text-primary" />
              <div className="mt-1 text-sm font-bold">
  {reward.title}
</div>

<div className="text-[11px] text-muted-foreground">
  {reward.coins} coins
</div>
              <button
              onClick={() =>
                redeemReward(
                  reward.coins,
                  reward.title
                )
              }
  className="mt-2 h-8 w-full rounded-lg bg-primary text-primary-foreground text-xs font-semibold"
>
  Redeem
</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
