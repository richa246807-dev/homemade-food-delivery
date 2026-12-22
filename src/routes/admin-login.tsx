import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
} from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { Mail, Lock, ShieldCheck, Eye, EyeOff } from "lucide-react";
import logo from "@/assets/logo.png";

export const Route = createFileRoute("/admin-login")({
  component: AdminLogin,
});

function AdminLogin() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!email.trim() || !password) {
      alert("Please enter email and password.");
      return;
    }

    try {
      setLoading(true);

      const userCredential = await signInWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );

      const user = userCredential.user;

      const userDoc = await getDoc(doc(db, "users", user.uid));

console.log("Logged in UID:", user.uid);
console.log("User document exists:", userDoc.exists());
console.log("User data:", userDoc.exists() ? userDoc.data() : null);

if (!userDoc.exists() || userDoc.data().role !== "admin") {
  await signOut(auth);
  alert("Admin role not found. Please check Firestore users document.");
  return;
}






      navigate({ to: "/admin" });
    } catch (error: any) {
      console.error("Admin login error:", error);
      alert(error.message || "Admin login failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      alert("Please enter your admin email first.");
      return;
    }

    try {
      await sendPasswordResetEmail(auth, email.trim());
      alert("Password reset email sent. Please check your inbox.");
    } catch (error: any) {
      alert(error.message || "Unable to send reset email.");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-950 px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-gray-800 bg-gray-900 p-8 shadow-2xl">
        <div className="mb-7 text-center">
          <img
            src={logo}
            alt="GharKaKhana"
            className="mx-auto mb-5 h-16 w-16 rounded-xl object-contain"
          />

          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-orange-500/10">
            <ShieldCheck className="h-7 w-7 text-orange-400" />
          </div>

          <h1 className="text-2xl font-bold text-white">
            Admin Login
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            Sign in to manage GharKaKhana
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-300">
              Admin Email
            </label>

            <div className="flex items-center rounded-lg border border-gray-700 bg-gray-800 px-3">
              <Mail className="h-5 w-5 text-gray-400" />

              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter admin email"
                className="w-full bg-transparent px-3 py-3 text-white outline-none"
                required
              />
            </div>
          </div>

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
                placeholder="Enter password"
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

          <div className="text-right">
            <button
              type="button"
              onClick={handleForgotPassword}
              className="text-sm text-orange-400 hover:text-orange-300"
            >
              Forgot Password?
            </button>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-orange-500 py-3 font-semibold text-white transition hover:bg-orange-600 disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Login as Admin"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-gray-500">
          Restricted access. Authorized administrators only.
        </p>
      </div>
    </div>
  );
}
