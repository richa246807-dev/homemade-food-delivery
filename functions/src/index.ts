import {setGlobalOptions} from "firebase-functions";
import {onCall, HttpsError} from "firebase-functions/v2/https";
import {onDocumentUpdated} from "firebase-functions/v2/firestore";
import {initializeApp} from "firebase-admin/app";
import {getFirestore, FieldValue} from "firebase-admin/firestore";

initializeApp();

const db = getFirestore();

setGlobalOptions({
  maxInstances: 10,
  region: "asia-south2",
});

// Admin-only order status update
export const updateOrderStatus = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Please login first.");
  }

  const adminRef = db.collection("users").doc(request.auth.uid);
  const adminSnap = await adminRef.get();

  if (!adminSnap.exists || adminSnap.data()?.role !== "admin") {
    throw new HttpsError("permission-denied", "Admin access required.");
  }

  const {orderId, status} = request.data;

  const allowedStatuses = [
    "Pending",
    "Preparing",
    "Out for Delivery",
    "Delivered",
    "Cancelled",
  ];

  if (
    typeof orderId !== "string" ||
    !allowedStatuses.includes(status)
  ) {
    throw new HttpsError("invalid-argument", "Invalid order or status.");
  }

  const orderRef = db.collection("orders").doc(orderId);

  await db.runTransaction(async (transaction) => {
    const orderSnap = await transaction.get(orderRef);

    if (!orderSnap.exists) {
      throw new HttpsError("not-found", "Order not found.");
    }

    const order = orderSnap.data()!;

    if (order.status === "Delivered" && status !== "Delivered") {
      throw new HttpsError(
        "failed-precondition",
        "Delivered orders cannot be reopened."
      );
    }

    if (order.status === status) return;

    transaction.update(orderRef, {
      status,
      updatedAt: FieldValue.serverTimestamp(),
    });
    if (order.userId) {
      const notificationRef = db.collection("notifications").doc();
      transaction.set(notificationRef, {
        userId: order.userId,
        title: "Order Update",
        message: `Your order is now ${status}`,
        icon: status === "Preparing" ? "🍳" :
          status === "Out for Delivery" ? "🚴" :
            status === "Delivered" ? "🎉" : "📦",
        read: false,
        createdAt: FieldValue.serverTimestamp(),
      });
    }
  });

  return {success: true};
});

// Credit 10 GharCoins exactly once when order becomes Delivered
export const creditDeliveryCoins = onDocumentUpdated(
  "orders/{orderId}",
  async (event) => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();

    if (!before || !after) return;

    if (
      before.status === "Delivered" ||
      after.status !== "Delivered"
    ) {
      return;
    }

    const orderId = event.params.orderId;
    const orderRef = db.collection("orders").doc(orderId);

    await db.runTransaction(async (transaction) => {
      const orderSnap = await transaction.get(orderRef);

      if (!orderSnap.exists) return;

      const order = orderSnap.data()!;

      if (
        order.status !== "Delivered" ||
        order.coinsCredited === true
      ) {
        return;
      }

      if (typeof order.userId !== "string") return;

      const userRef = db.collection("users").doc(order.userId);
      const userSnap = await transaction.get(userRef);

      if (!userSnap.exists) return;

      const historyRef = db.collection("coinHistory").doc(
        `delivery_${orderId}`
      );

      transaction.update(userRef, {
        rewardCoins: FieldValue.increment(10),
        earnedCoins: FieldValue.increment(10),
      });

      transaction.update(orderRef, {
        coinsCredited: true,
        coinsEarned: 10,
        coinsCreditedAt: FieldValue.serverTimestamp(),
      });

      transaction.set(historyRef, {
        userId: order.userId,
        orderId,
        type: "earned",
        coins: 10,
        description: "Order delivered",
        createdAt: FieldValue.serverTimestamp(),
      });
    });
  }
);
