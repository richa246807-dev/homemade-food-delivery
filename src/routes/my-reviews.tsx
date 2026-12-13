import { createFileRoute } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import { useEffect, useState } from "react";
import { auth, db } from "@/lib/firebase";
import {
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";

export const Route = createFileRoute("/my-reviews")({
  component: MyReviews,
});

function MyReviews() {
  const [reviews, setReviews] = useState<any[]>([]);

  useEffect(() => {
    const fetchReviews = async () => {
      const user = auth.currentUser;

      if (!user) return;

      const q = query(
        collection(db, "reviews"),
        where("userId", "==", user.uid)
      );

      const snapshot = await getDocs(q);

      const data = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      setReviews(data);
    };

    fetchReviews();
  }, []);

  return (
    <div className="phone-frame flex flex-col bg-background">
      <TopBar title="My Reviews" />

      <div className="p-4">
        {reviews.length === 0 ? (
          <div className="text-center text-muted-foreground">
            No Reviews Yet
          </div>
        ) : (
          reviews.map((review) => (
            <div
              key={review.id}
              className="rounded-xl border p-3 mb-3 bg-card"
            >
              <div className="font-bold">
                ⭐ {review.rating}/5
              </div>

              <div className="text-sm mt-1">
                {review.dishName}
              </div>

              <div className="mt-2 text-sm">
                {review.review}
              </div>

              {review.tags?.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {review.tags.map((tag: string) => (
                    <span
                      key={tag}
                      className="rounded-full bg-primary/10 px-2 py-1 text-xs text-primary"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              {review.photoUrl && (
                <img
                  src={review.photoUrl}
                  alt="Review"
                  className="mt-3 h-24 w-24 rounded-lg object-cover"
                />
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}