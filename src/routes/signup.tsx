
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { createUserWithEmailAndPassword } from "firebase/auth";
import {
  doc,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";
import {
  User,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";

import { auth, db } from "@/lib/firebase";
import logo from "@/assets/logo.png";

export const Route = createFileRoute("/signup")({
  component: Signup,
});

function Signup() {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [loading, setLoading] = useState(false);

  const passwordStrength =
    password.length === 0
      ? 0
      : [
          password.length >= 6,
          /[A-Z]/.test(password),
          /[0-9]/.test(password),
          /[^A-Za-z0-9]/.test(password),
        ].filter(Boolean).length;

  const handleSignup = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();

    if (
      !cleanName ||
      !cleanEmail ||
      !cleanPhone ||
      !password ||
      !confirmPassword
    ) {
      alert("Please fill in all fields.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      alert("Please enter a valid email address.");
      return;
    }

    if (!/^\d{10}$/.test(cleanPhone)) {
      alert("Please enter a valid 10-digit phone number.");
      return;
    }

    if (password.length < 6) {
      alert("Password must contain at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      alert("Passwords do not match.");
      return;
    }

    if (!termsAccepted) {
      alert("Please accept the Terms & Privacy Policy.");
      return;
    }

    try {
      setLoading(true);

      const userCredential = await createUserWithEmailAndPassword(
        auth,
        cleanEmail,
        password
      );

      const user = userCredential.user;

      await setDoc(doc(db, "users", user.uid), {
        uid: user.uid,
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        role: "customer",
        rewardCoins: 0,
        createdAt: serverTimestamp(),
      });

      alert("Customer account created successfully!");

      navigate({ to: "/" });
    } catch (error: any) {
      console.error("Signup error:", error);

      const messages: Record<string, string> = {
        "auth/email-already-in-use":
          "This email is already registered. Please login.",
        "auth/invalid-email":
          "Please enter a valid email address.",
        "auth/weak-password":
          "Please choose a stronger password.",
        "auth/network-request-failed":
          "Network error. Please try again.",
        "permission-denied":
          "Database permission denied. Please contact admin.",
      };

      alert(
        messages[error.code] ||
          "Account creation failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F8F2] px-4 py-7 sm:flex sm:items-center sm:justify-center">
      <div className="mx-auto w-full max-w-md overflow-hidden rounded-[28px] border border-[#E6EBDD] bg-white shadow-[0_20px_70px_rgba(35,75,45,0.10)]">

        <div className="relative overflow-hidden bg-[#174D35] px-7 pb-8 pt-8 text-white">
          <div className="absolute -right-12 -top-16 h-48 w-48 rounded-full bg-white/5" />
          <div className="absolute -bottom-20 -left-12 h-44 w-44 rounded-full bg-white/5" />

          <div className="relative">
            <div className="flex items-center gap-3">
              <img
                src={logo}
                alt="GharKaKhana"
                className="h-14 w-14 rounded-2xl bg-white object-contain p-1"
              />

              <div>
                <p className="text-lg font-extrabold tracking-wide">
                  GharKaKhana
                </p>
                <p className="text-xs text-green-100">
                  Homemade food, made with love
                </p>
              </div>
            </div>

            <h1 className="mt-8 text-3xl font-extrabold">
              Create your account
            </h1>

            <p className="mt-2 text-sm leading-6 text-green-100">
              Join our community and enjoy the goodness of homemade food.
            </p>
          </div>
        </div>

        <form onSubmit={handleSignup} className="space-y-4 px-6 py-7">

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-gray-700">
              Full name
            </label>

            <div className="flex h-12 items-center gap-3 rounded-xl border border-gray-200 bg-[#FAFBF8] px-4 focus-within:border-[#236B47]">
              <User size={18} className="text-gray-400" />

              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                autoComplete="name"
                className="w-full bg-transparent text-sm outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-gray-700">
              Email address
            </label>

            <div className="flex h-12 items-center gap-3 rounded-xl border border-gray-200 bg-[#FAFBF8] px-4 focus-within:border-[#236B47]">
              <Mail size={18} className="text-gray-400" />

              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                className="w-full bg-transparent text-sm outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-gray-700">
              Phone number
            </label>

            <div className="flex h-12 items-center gap-3 rounded-xl border border-gray-200 bg-[#FAFBF8] px-4 focus-within:border-[#236B47]">
              <Phone size={18} className="text-gray-400" />

              <span className="border-r border-gray-200 pr-3 text-sm text-gray-500">
                +91
              </span>

              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={phone}
                onChange={(e) =>
                  setPhone(e.target.value.replace(/\D/g, ""))
                }
                placeholder="10-digit mobile number"
                autoComplete="tel-national"
                className="w-full bg-transparent text-sm outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-gray-700">
              Password
            </label>

            <div className="flex h-12 items-center gap-3 rounded-xl border border-gray-200 bg-[#FAFBF8] px-4 focus-within:border-[#236B47]">
              <Lock size={18} className="text-gray-400" />

              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a password"
                autoComplete="new-password"
                className="w-full bg-transparent text-sm outline-none"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-gray-400"
                aria-label="Toggle password visibility"
              >
                {showPassword ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}
              </button>
            </div>

            {password.length > 0 && (
              <div className="mt-2">
                <div className="flex gap-1">
                  {[1, 2, 3, 4].map((level) => (
                    <div
                      key={level}
                      className={`h-1 flex-1 rounded-full ${
                        passwordStrength >= level
                          ? "bg-[#278653]"
                          : "bg-gray-200"
                      }`}
                    />
                  ))}
                </div>

                <p className="mt-1 text-[11px] text-gray-500">
                  {passwordStrength <= 1
                    ? "Weak password"
                    : passwordStrength <= 2
                    ? "Fair password"
                    : passwordStrength === 3
                    ? "Good password"
                    : "Strong password"}
                </p>
              </div>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-gray-700">
              Confirm password
            </label>

            <div className="flex h-12 items-center gap-3 rounded-xl border border-gray-200 bg-[#FAFBF8] px-4 focus-within:border-[#236B47]">
              <Lock size={18} className="text-gray-400" />

              <input
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Enter password again"
                autoComplete="new-password"
                className="w-full bg-transparent text-sm outline-none"
              />

              <button
                type="button"
                onClick={() =>
                  setShowConfirmPassword(!showConfirmPassword)
                }
                className="text-gray-400"
                aria-label="Toggle confirm password visibility"
              >
                {showConfirmPassword ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}
              </button>
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-2 pt-1 text-xs leading-5 text-gray-600">
            <input
              type="checkbox"
              checked={termsAccepted}
              onChange={(e) => setTermsAccepted(e.target.checked)}
              className="mt-1 accent-[#236B47]"
            />

            <span>
              I agree to the Terms & Conditions and Privacy Policy.
            </span>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1D6843] text-sm font-bold text-white shadow-lg shadow-green-900/15 transition hover:bg-[#174D35] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Creating account..." : "Create Account"}

            {!loading && <ArrowRight size={18} />}
          </button>

          <div className="flex items-center justify-center gap-2 pt-2 text-sm text-gray-500">
            <span>Already have an account?</span>

            <Link
              to="/login"
              className="font-bold text-[#1D6843] hover:underline"
            >
              Login
            </Link>
          </div>

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-gray-400">
            <CheckCircle2 size={13} />
            Your account details are securely handled.
          </div>

          <div className="pt-3 text-center text-sm text-gray-500">
            Want to become a Home Chef?{" "}
            <Link
              to="/become-chef"
              className="font-bold text-[#1D6843] hover:underline"
            >
              Apply here
            </Link>
          </div>

        </form>
      </div>
    </div>
  );
}
