import { createFileRoute } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { auth } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { query, where } from "firebase/firestore";

export const Route = createFileRoute(
  "/chef-reviews"
)({
  component: ReviewsPage,
});

function ReviewsPage() {
  const [reviews, setReviews] = useState<any[]>([]);

  useEffect(() => {
    const fetchReviews = async () => {
      const user = auth.currentUser;

if (!user) return;

const q = query(
  collection(db, "reviews"),
  where("chefId", "==", user.uid)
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

  const avgRating =
    reviews.length > 0
      ? (
          reviews.reduce(
            (sum, r) => sum + r.rating,
            0
          ) / reviews.length
        ).toFixed(1)
      : "0";

  return (
    <div className="phone-frame flex flex-col bg-background">
      <TopBar title="Customer Reviews" />

      <div className="p-4">
        <div className="rounded-xl border p-4 mb-4">
          <div className="text-2xl font-bold">
            ⭐ {avgRating}
          </div>
          <div>
            {reviews.length} Reviews
          </div>
        </div>
        {reviews.map((review) => (
  <div
    key={review.id}
    className="rounded-xl border p-3 mb-3 bg-card"
  >
    <div className="flex items-center justify-between">
      <div className="font-bold">
        ⭐ {review.rating}/5
      </div>

      <div className="text-xs text-muted-foreground">
        Customer Review
      </div>
    </div>

    <div className="mt-2 text-sm">
      {review.review}
    </div>

    {review.tags?.length > 0 && (
      <div className="mt-3 flex flex-wrap gap-2">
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
        className="mt-3 w-full h-48 rounded-lg object-cover"
      />
    )}
  </div>
))}
      </div>
    </div>
  );
}