import { doc, getDoc } from "firebase/firestore";
import { db, auth } from "@/lib/firebase";
import {
  createFileRoute,
  Link,
  useNavigate,
} from "@tanstack/react-router";
import logo from "@/assets/logo.png";
import { Mail, Lock } from "lucide-react";
import { useState } from "react";
import {
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
} from "firebase/auth";

export const Route = createFileRoute("/login")({
  component: Login,
});

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const handleForgotPassword = async () => {
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      alert("Please enter your registered email address first.");
      return;
    }

    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      alert("Password reset link sent! Please check your email inbox.");
    } catch (error: any) {
      console.error("Password reset error:", error);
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
  
      const userCredential = await signInWithEmailAndPassword(
        auth,
        cleanEmail,
        password
      );
  
      const user = userCredential.user;
  
      const userDoc = await getDoc(doc(db, "users", user.uid));
  
      if (!userDoc.exists()) {
        alert("User profile not found. Please contact admin.");
        await signOut(auth);
        return;
      }
  
      const userData = userDoc.data();
  
      const role = String(userData.role || "")
        .trim()
        .toLowerCase()
        .replace(/[\s_-]/g, "");
  
      if (role !== "customer") {
        alert(
          "This login is only for customers. Please use your respective login portal."
        );
        await signOut(auth);
        return;
      }
  
      alert("Customer login successful!");
  
      await navigate({ to: "/" });
  
    } catch (error: any) {
      console.error("Login Error:", error);
  
      const messages: Record<string, string> = {
        "auth/invalid-credential": "Incorrect email or password.",
        "auth/user-not-found": "No account found with this email.",
        "auth/wrong-password": "Incorrect password.",
        "auth/invalid-email": "Please enter a valid email.",
        "auth/too-many-requests": "Too many attempts. Please try again later.",
        "auth/network-request-failed":
          "Network error. Please check your internet.",
      };
  
      alert(
        messages[error.code] || "Login failed. Please try again."
      );
  
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="phone-frame flex flex-col bg-background">
      <div className="px-6 pt-12 pb-8 text-center">
        <img src={logo} alt="GharKaKhana" className="mx-auto h-20 w-20" />

        <h1 className="mt-3 text-2xl font-bold">
          Welcome Back
        </h1>

        <p className="mt-1 text-sm text-muted-foreground">
          Sign in to order homemade goodness
        </p>
      </div>

      <div className="flex-1 space-y-4 px-6">
        <Field
          icon={<Mail className="h-4 w-4" />}
          placeholder="Email"
          type="email"
          value={email}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            setEmail(e.target.value)
          }
        />

        <Field
          icon={<Lock className="h-4 w-4" />}
          placeholder="Password"
          type="password"
          value={password}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            setPassword(e.target.value)
          }
        />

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
          className="mt-2 flex h-12 w-full items-center justify-center rounded-xl bg-primary font-semibold text-primary-foreground shadow-[var(--shadow-glow)] disabled:opacity-50"
        >
          {loading ? "Logging in..." : "Login"}
        </button>

        <div className="flex items-center gap-3 py-2 text-xs text-muted-foreground">
          <div className="h-px flex-1 bg-border" />
          or continue with
          <div className="h-px flex-1 bg-border" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled
            className="h-11 rounded-xl border border-border bg-card text-sm font-medium opacity-50"
          >
            Google
          </button>

          <button
            type="button"
            disabled
            className="h-11 rounded-xl border border-border bg-card text-sm font-medium opacity-50"
          >
            Phone
          </button>
        </div>

        <p className="pt-4 text-center text-sm text-muted-foreground">
          New here?{" "}
          <Link to="/signup" className="font-semibold text-primary">
            Create account
          </Link>
        </p>
      </div>
    </div>
  );
}

function Field({ icon, ...props }: any) {
  return (
    <label className="flex h-12 items-center gap-3 rounded-xl border border-input bg-card px-4">
      <span className="text-muted-foreground">{icon}</span>

      <input
        {...props}
        className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
      />
    </label>
  );
}
