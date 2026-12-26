import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { signInWithEmailAndPassword, sendPasswordResetEmail, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import logo from "@/assets/logo.png";
import { Mail, Lock, ChefHat, ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/chef-login")({
  component: ChefLogin,
});

function ChefLogin() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleForgotPassword = async () => {
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      alert("Please enter your registered email first.");
      return;
    }

    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      alert("Password reset link sent. Please check your email.");
    } catch (error: any) {
      console.error(error);
      alert(error.message || "Unable to send reset email.");
    }
  };

  const handleLogin = async () => {
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      alert("Please enter email and password.");
      return;
    }

    try {
      setLoading(true);

      const credential = await signInWithEmailAndPassword(
        auth,
        cleanEmail,
        password
      );

      const user = credential.user;

      // Check user role
      const userSnap = await getDoc(doc(db, "users", user.uid));

      if (!userSnap.exists()) {
        alert("User profile not found. Please contact admin.");
        await signOut(auth);
        return;
      }

      const userData = userSnap.data();

      const role = String(userData.role || "")
        .trim()
        .toLowerCase()
        .replace(/[\s_-]/g, "");

      if (role !== "chef") {
        alert("This account is not registered as a Chef account.");
        await signOut(auth);
        return;
      }

      // Check chef profile
      const chefSnap = await getDoc(doc(db, "chefs", user.uid));

      if (!chefSnap.exists()) {
        alert("Chef profile not found. Please contact admin.");
        await signOut(auth);
        return;
      }

      const chefData = chefSnap.data();

      if (chefData.isActive === false) {
        alert("Your Chef account is disabled.");
        await signOut(auth);
        return;
      }

      if (chefData.status !== "approved") {
        alert("Your Chef account is waiting for Admin approval.");
        await signOut(auth);
        return;
      }

      alert("Chef login successful!");

      await navigate({ to: "/chef-dashboard" });

    } catch (error: any) {
      console.error("Chef Login Error:", error);

      const messages: Record<string, string> = {
        "auth/invalid-credential": "Incorrect email or password.",
        "auth/user-not-found": "No account found with this email.",
        "auth/wrong-password": "Incorrect password.",
        "auth/invalid-email": "Please enter a valid email.",
        "auth/too-many-requests": "Too many attempts. Please try again later.",
        "auth/network-request-failed": "Network error. Please check your internet.",
      };

      alert(messages[error.code] || "Chef login failed. Please try again.");

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="phone-frame flex min-h-screen flex-col bg-background">

      <div className="px-6 pt-10">
        <Link
          to="/profile"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Profile
        </Link>
      </div>

      <div className="px-6 pt-10 pb-8 text-center">
        <img
          src={logo}
          alt="GharKaKhana"
          className="mx-auto h-20 w-20"
        />

        <div className="mt-4 flex justify-center">
          <div className="rounded-full bg-primary/10 p-3">
            <ChefHat className="h-7 w-7 text-primary" />
          </div>
        </div>

        <h1 className="mt-3 text-2xl font-bold">
          Home Chef Login
        </h1>

        <p className="mt-1 text-sm text-muted-foreground">
          Welcome back! Manage your kitchen and orders.
        </p>
      </div>

      <div className="flex-1 space-y-4 px-6">

        <label className="flex h-12 items-center gap-3 rounded-xl border border-input bg-card px-4">
          <Mail className="h-4 w-4 text-muted-foreground" />
          <input
            type="email"
            placeholder="Chef Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="flex-1 bg-transparent text-sm outline-none"
          />
        </label>

        <label className="flex h-12 items-center gap-3 rounded-xl border border-input bg-card px-4">
          <Lock className="h-4 w-4 text-muted-foreground" />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="flex-1 bg-transparent text-sm outline-none"
          />
        </label>

        <button
          type="button"
          onClick={handleForgotPassword}
          className="block w-full text-right text-xs font-semibold text-primary"
        >
          Forgot password?
        </button>

        <button
          type="button"
          onClick={handleLogin}
          disabled={loading}
          className="flex h-12 w-full items-center justify-center rounded-xl bg-primary font-semibold text-primary-foreground disabled:opacity-50"
        >
          {loading ? "Logging in..." : "Login as Chef"}
        </button>

        <p className="pt-4 text-center text-xs text-muted-foreground">
          Only approved Home Chefs can access the dashboard.
        </p>

      </div>
    </div>
  );
}
