import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import { useEffect, useState } from "react";
import { auth, db } from "@/lib/firebase";
import { doc, getDoc, updateDoc } from "firebase/firestore";

export const Route = createFileRoute("/edit-profile")({
  component: EditProfile,
});

function EditProfile() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [description, setDescription] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const loadUser = async () => {
      const user = auth.currentUser;

      if (!user) return;

      const snap = await getDoc(
        doc(db, "users", user.uid)
      );

      if (snap.exists()) {
        setName(snap.data().name || "");
        setPhone(snap.data().phone || "");
        setDescription(
          snap.data().description || ""
        );
      }
    };

    loadUser();
  }, []);

  const saveProfile = async () => {
    try {
      const user = auth.currentUser;

      if (!user) return;

      await updateDoc(
        doc(db, "users", user.uid),
        {
          name,
          phone,
          description,
        }
      );

      alert("Profile Updated Successfully 🎉");

      navigate({ to: "/profile" });
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="phone-frame flex flex-col bg-background">
      <TopBar title="Edit Profile" />

      <div className="p-4 space-y-4">
        <input
          value={name}
          onChange={(e) =>
            setName(e.target.value)
          }
          placeholder="Full Name"
          className="w-full rounded-xl border p-3"
        />

        <input
          value={phone}
          onChange={(e) =>
            setPhone(e.target.value)
          }
          placeholder="Phone Number"
          className="w-full rounded-xl border p-3"
        />

<textarea
  value={description}
  onChange={(e) =>
    setDescription(e.target.value)
  }
  placeholder="Tell people about yourself..."
  className="w-full rounded-xl border p-3"
  rows={4}
/>

        <button
          onClick={saveProfile}
          className="w-full rounded-xl bg-primary text-white py-3 font-semibold"
        >
          Save Changes
        </button>
      </div>
    </div>
  );
}