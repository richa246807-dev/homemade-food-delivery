import { useState } from "react";
import {
  createFileRoute,
  useNavigate,
  Link,
} from "@tanstack/react-router";

import {
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
} from "firebase/auth";

import { doc, getDoc } from "firebase/firestore";

import { auth, db } from "@/lib/firebase";
import { Mail, Lock, Bike, Eye, EyeOff } from "lucide-react";
import logo from "@/assets/logo.png";

export const Route = createFileRoute("/delivery-login")({
  component: DeliveryLogin,
});

function DeliveryLogin() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Delivery Partner Login
  const handleLogin = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    if (!email.trim() || !password) {
      alert("Please enter email and password.");
      return;
    }

    try {
      setLoading(true);

      // Step 1: Firebase Authentication
      const userCredential = await signInWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );

      const user = userCredential.user;

      // Step 2: Verify user role
      const userSnap = await getDoc(
        doc(db, "users", user.uid)
      );

      if (!userSnap.exists() || userSnap.data().role !== "delivery") {
        await signOut(auth);
        alert("Access denied. Delivery partner account required.");
        return;
      }

      // Step 3: Verify delivery partner profile
      const partnerSnap = await getDoc(
        doc(db, "deliveryPartner", user.uid)
      );

      if (!partnerSnap.exists()) {
        await signOut(auth);
        alert("Delivery partner profile not found. Contact admin.");
        return;
      }

      // Step 4: Navigate to dashboard
      navigate({ to: "/delivery", replace: true });

    } catch (error: any) {
      console.error("Delivery Login Error:", error);

      if (error.code === "auth/invalid-credential") {
        alert("Invalid email or password.");
      } else if (error.code === "auth/user-not-found") {
        alert("Account not found.");
      } else if (error.code === "auth/too-many-requests") {
        alert("Too many attempts. Please try again later.");
      } else {
        alert(error.message || "Delivery login failed.");
      }
    } finally {
      setLoading(false);
    }
  };

  // Forgot Password
  const handleForgotPassword = async () => {
    if (!email.trim()) {
      alert("Please enter your email first.");
      return;
    }

    try {
      await sendPasswordResetEmail(auth, email.trim());

      alert("Password reset email sent. Check your inbox.");

    } catch (error: any) {
      console.error("Password Reset Error:", error);
      alert(error.message || "Unable to send reset email.");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-950 px-4 py-10">

      <div className="w-full max-w-md rounded-2xl border border-gray-800 bg-gray-900 p-8 shadow-2xl">

        {/* Header */}
        <div className="mb-7 text-center">

          <img
            src={logo}
            alt="GharKaKhana"
            className="mx-auto mb-5 h-16 w-16 rounded-xl object-contain"
          />

          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-green-500/10">
            <Bike className="h-7 w-7 text-green-400" />
          </div>

          <h1 className="text-2xl font-bold text-white">
            Delivery Partner Login
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            Sign in to manage your deliveries
          </p>

        </div>

        {/* Login Form */}
        <form onSubmit={handleLogin} className="space-y-5">

          {/* Email */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-300">
              Email Address
            </label>

            <div className="flex items-center rounded-lg border border-gray-700 bg-gray-800 px-3">

              <Mail className="h-5 w-5 text-gray-400" />

              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="w-full bg-transparent px-3 py-3 text-white outline-none"
                required
              />

            </div>
          </div>

          {/* Password */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-300">
              Password
            </label>

            <div className="flex items-center rounded-lg border border-gray-700 bg-gray-800 px-3">

              <Lock className="h-5 w-5 text-gray-400" />

              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full bg-transparent px-3 py-3 text-white outline-none"
                required
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-gray-400 hover:text-white"
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5" />
                ) : (
                  <Eye className="h-5 w-5" />
                )}
              </button>

            </div>
          </div>

          {/* Forgot Password */}
          <div className="text-right">
            <button
              type="button"
              onClick={handleForgotPassword}
              className="text-sm text-green-400 hover:text-green-300"
            >
              Forgot Password?
            </button>
          </div>

          {/* Login Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-green-600 py-3 font-semibold text-white transition hover:bg-green-700 disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Login as Delivery Partner"}
          </button>

        </form>

        {/* Footer */}
        <div className="mt-6 text-center">

          <p className="text-xs text-gray-500">
            Authorized delivery partners only.
          </p>

          <Link
            to="/"
            className="mt-4 inline-block text-sm text-green-400 hover:text-green-300"
          >
            Back to Home
          </Link>

        </div>

      </div>
    </div>
  );
}
