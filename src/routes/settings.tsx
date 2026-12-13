import { createFileRoute } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import { Bell, Globe, Moon, FileText, Shield, LogOut } from "lucide-react";
import { useState } from "react";
import { auth } from "@/lib/firebase";
import { signOut } from "firebase/auth";
import { useNavigate } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";

export const Route = createFileRoute("/settings")({
  component: Settings,
});

function Settings() {
  const [language, setLanguage] = useState("English");
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState(true);
  const [darkMode, setDarkMode] = useState(false);

  const handleLogout = async () => {
    await signOut(auth);
    navigate({ to: "/login" });
  };

  return (
    <div className="phone-frame flex flex-col bg-background">
      <TopBar title="Settings" />

      <div className="p-4 space-y-3">

        <div className="rounded-xl border p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Bell className="h-5 w-5 text-primary" />
            <span>Push Notifications</span>
          </div>

          <input
            type="checkbox"
            checked={notifications}
            onChange={() =>
              setNotifications(!notifications)
            }
          />
        </div>

        <div className="rounded-xl border p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Moon className="h-5 w-5 text-primary" />
            <span>Dark Mode</span>
          </div>

          <input
            type="checkbox"
            checked={darkMode}
            onChange={() =>
              setDarkMode(!darkMode)
            }
          />
        </div>
        <div className="flex items-center justify-between border rounded-lg p-3">
  <div className="flex items-center gap-2">
    <Globe size={18} />
    <span>Language</span>
  </div>

  <select
    value={language}
    onChange={(e) =>
      setLanguage(e.target.value)
    }
    className="border rounded px-2 py-1"
  >
    <option>English</option>
    <option>हिन्दी</option>
    <option>বাংলা</option>
    <option>தமிழ்</option>
    <option>తెలుగు</option>
    <option>मराठी</option>
  </select>
</div>
  
        <Link
  to="/privacy"
  className="flex items-center gap-2 border rounded-lg p-3"
>
  <Shield size={18} />
  <span>Privacy Policy</span>
</Link>

<Link
  to="/terms"
  className="flex items-center gap-2 border rounded-lg p-3"
>
  <FileText size={18} />
  <span>Terms & Conditions</span>
</Link>

        <button
          onClick={handleLogout}
          className="w-full rounded-xl bg-red-500 text-white py-3 font-semibold flex items-center justify-center gap-2"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>

      </div>
    </div>
  );
}