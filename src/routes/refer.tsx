import { createFileRoute } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import { auth } from "@/lib/firebase";
import { Gift, Copy, Share2 } from "lucide-react";

export const Route = createFileRoute("/refer")({
  component: Refer,
});

function Refer() {
  const referralCode =
    auth.currentUser?.uid
      ?.slice(0, 6)
      .toUpperCase() || "GHR001";

  const copyCode = () => {
    navigator.clipboard.writeText(referralCode);
    alert("Referral Code Copied!");
  };

  const shareCode = async () => {
    try {
      await navigator.share({
        title: "GharKaKhana",
        text: `Use my referral code ${referralCode} and earn rewards on GharKaKhana!`,
      });
    } catch (error) {
      console.log(error);
    }
  };

  return (
    <div className="phone-frame flex flex-col bg-background">
      <TopBar title="Refer & Earn" />

      <div className="p-4">
        <div className="rounded-2xl bg-card border p-5 text-center">
          <Gift className="mx-auto h-12 w-12 text-primary" />

          <h2 className="mt-3 text-xl font-bold">
            Invite Friends & Earn
          </h2>

          <p className="mt-2 text-sm text-muted-foreground">
            Earn 100 GharCoins when your friend places
            their first order.
          </p>

          <div className="mt-5 rounded-xl border-2 border-dashed border-primary p-4">
            <div className="text-xs text-muted-foreground">
              Your Referral Code
            </div>

            <div className="mt-2 text-3xl font-extrabold text-primary tracking-widest">
              {referralCode}
            </div>
          </div>

          <div className="mt-4 flex gap-3">
            <button
              onClick={copyCode}
              className="flex-1 rounded-xl bg-primary text-primary-foreground py-3 font-semibold flex items-center justify-center gap-2"
            >
              <Copy className="h-4 w-4" />
              Copy
            </button>

            <button
              onClick={shareCode}
              className="flex-1 rounded-xl border py-3 font-semibold flex items-center justify-center gap-2"
            >
              <Share2 className="h-4 w-4" />
              Share
            </button>
          </div>
        </div>

        <div className="mt-5 rounded-2xl bg-green-50 border border-green-200 p-4">
          <h3 className="font-bold">
            🎁 Rewards
          </h3>

          <ul className="mt-2 text-sm space-y-2">
            <li>✅ You earn 100 GharCoins</li>
            <li>✅ Friend gets ₹50 OFF</li>
            <li>✅ Unlimited referrals allowed</li>
          </ul>
        </div>
      </div>
    </div>
  );
}