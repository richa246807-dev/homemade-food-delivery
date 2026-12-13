import { createFileRoute } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import { useEffect, useState } from "react";
import { auth, db } from "@/lib/firebase";
import {
  collection,
  query,
  where,
  getDocs,
  orderBy,
} from "firebase/firestore";

export const Route = createFileRoute("/rewards-history")({
  component: RewardsHistory,
});

function RewardsHistory() {
  const [history, setHistory] = useState<any[]>([]);

  useEffect(() => {
    const fetchHistory = async () => {
      const user = auth.currentUser;

      if (!user) return;

      const q = query(
        collection(db, "coinHistory"),
        where("userId", "==", user.uid),
        orderBy("createdAt", "desc")
      );

      const snap = await getDocs(q);

      const data = snap.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      setHistory(data);
    };

    fetchHistory();
  }, []);

  return (
    <div className="phone-frame flex flex-col bg-background">
      <TopBar title="Coin History" />

      <div className="p-4">
        {history.length === 0 ? (
          <div className="rounded-xl border p-4 text-center">
            No coin history found
          </div>
        ) : (
          <div className="space-y-3">
            {history.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border p-3 bg-card"
              >
                <div className="flex justify-between">
                  <div>
                    <div className="font-semibold">
                      {item.source}
                    </div>

                    <div className="text-xs text-muted-foreground">
                      {item.type}
                    </div>
                  </div>

                  <div
                    className={`font-bold ${
                      item.type === "earned"
                        ? "text-green-600"
                        : "text-red-600"
                    }`}
                  >
                    {item.type === "earned" ? "+" : "-"}
                    {item.coins}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}