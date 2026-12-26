import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import { useEffect, useState } from "react";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged, type User } from "firebase/auth";
import {
  collection,
  getDocs,
  query,
  where,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  writeBatch,
  serverTimestamp,
} from "firebase/firestore";

export const Route = createFileRoute("/addresses")({
  component: Addresses,
});

function Addresses() {
  const navigate = useNavigate();
  const [latitude, setLatitude] = useState<number | null>(null);
const [longitude, setLongitude] = useState<number | null>(null);
const [locationAccuracy, setLocationAccuracy] = useState<number | null>(null);
const [detectingLocation, setDetectingLocation] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [addresses, setAddresses] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [houseNo, setHouseNo] = useState("");
  const [apartment, setApartment] = useState("");
  const [landmark, setLandmark] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [pincode, setPincode] = useState("");
  const [addressType, setAddressType] = useState("Home");
  const [editingId, setEditingId] = useState("");

  // 1. Track login state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // 2. Reusable loader
  const loadAddresses = async (uid: string) => {
    try {
      const q = query(collection(db, "addresses"), where("userId", "==", uid));
      const snapshot = await getDocs(q);
      setAddresses(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch (error) {
      console.error("LOAD ERROR:", error);
      alert("Could not load addresses. Check Firestore rules.");
    }
  };

  useEffect(() => {
    if (user) loadAddresses(user.uid);
  }, [user]);

  const resetForm = () => {
    setEditingId("");
    setFullName("");
    setPhone("");
    setHouseNo("");
    setApartment("");
    setLandmark("");
    setCity("");
    setStateName("");
    setPincode("");
    setAddressType("Home");
  };

  const toggleForm = () => {
    if (showForm) {
      setShowForm(false);
      resetForm();
    } else {
      resetForm(); // fresh form for a NEW address
      setShowForm(true);
    }
  };

  const editAddress = (address: any) => {
    setEditingId(address.id);
    setFullName(address.fullName || "");
    setPhone(address.phone || "");
    setHouseNo(address.houseNo || "");
    setApartment(address.apartment || "");
    setLandmark(address.landmark || "");
    setCity(address.city || "");
    setStateName(address.state || "");
    setPincode(address.pincode || "");
    setAddressType(address.addressType || "Home");
    setLatitude(
      typeof address.latitude === "number" ? address.latitude : null
    );
    setLongitude(
      typeof address.longitude === "number" ? address.longitude : null
    );
    setLocationAccuracy(
      typeof address.locationAccuracy === "number"
        ? address.locationAccuracy
        : null
    );
    setShowForm(true);
  };

  const detectCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert("Your browser does not support location detection.");
      return;
    }
  
    setDetectingLocation(true);
  
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        const accuracy = position.coords.accuracy;
  
        setLatitude(lat);
        setLongitude(lng);
        setLocationAccuracy(accuracy);
  
        setDetectingLocation(false);
  
        alert(
          `Location detected successfully!\nAccuracy: approximately ${Math.round(accuracy)} meters`
        );
      },
      (error) => {
        setDetectingLocation(false);
  
        if (error.code === error.PERMISSION_DENIED) {
          alert("Location permission denied. Please allow location access.");
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          alert("Your current location is unavailable.");
        } else {
          alert("Location detection timed out. Please try again.");
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      }
    );
  };

  const saveAddress = async () => {
    if (!user) {
      alert("Please login first");
      return;
    }
    if (!fullName.trim() || !houseNo.trim() || !city.trim() || !stateName.trim()) {
      alert("Please fill all required fields");
      return;
    }
    if (!/^\d{10}$/.test(phone)) {
      alert("Enter a valid 10-digit phone number");
      return;
    }
    if (!/^\d{6}$/.test(pincode)) {
      alert("Enter a valid 6-digit pincode");
      return;
    }

    const data = {
      fullName,
      phone,
      houseNo,
      apartment,
      landmark,
      city,
      state: stateName,
      pincode,
      addressType,
      latitude,
      longitude,
      locationAccuracy,
    };
   
   
   

    try {
      setSaving(true);
      if (editingId) {
        await updateDoc(doc(db, "addresses", editingId), data);
      } else {
        await addDoc(collection(db, "addresses"), {
          ...data,
          userId: user.uid,
          isDefault: addresses.length === 0, // first address = default
          createdAt: serverTimestamp(),
        });
      }
      await loadAddresses(user.uid); // refresh list
      setShowForm(false);
      resetForm();
    } catch (error: any) {
      console.error("ADDRESS ERROR:", error);
      alert("Save failed: " + (error?.code || error?.message));
    } finally {
      setSaving(false);
    }
  };

  const makeDefault = async (selectedId: string) => {
    const batch = writeBatch(db);
    addresses.forEach((a) => {
      batch.update(doc(db, "addresses", a.id), { isDefault: a.id === selectedId });
    });
    await batch.commit();
    setAddresses((prev) =>
      prev.map((a) => ({ ...a, isDefault: a.id === selectedId }))
    );
  };

  const deleteAddress = async (id: string) => {
    if (!confirm("Delete this address?")) return;
    try {
      await deleteDoc(doc(db, "addresses", id));
      setAddresses((prev) => prev.filter((a) => a.id !== id));
    } catch (error: any) {
      alert("Delete failed: " + (error?.code || error?.message));
    }
  };

  const deliverHere = async (id: string) => {
    try {
      await makeDefault(id);
      navigate({ to: "/checkout", search: { parentPlan: "true" } });
    } catch (error: any) {
      alert("Failed: " + (error?.code || error?.message));
    }
  };

  if (!authReady) {
    return <div className="phone-frame p-4">Loading...</div>;
  }

  if (!user) {
    return (
      <div className="phone-frame flex flex-col bg-background">
        <TopBar title="Saved Addresses" />
        <div className="p-4">Please login to manage addresses.</div>
      </div>
    );
  }

  const field = "w-full border rounded p-2";

  return (
    <div className="phone-frame flex flex-col bg-background">
      <TopBar title="Saved Addresses" />

      <div className="p-4">
        {addresses.length === 0 && (
          <p className="mb-4 text-sm text-muted-foreground">No saved addresses yet.</p>
        )}

        {addresses.map((address) => (
          <div key={address.id} className="rounded-xl border p-4 mb-4 bg-card">
            <div className="font-bold text-base">
              🏠 {address.addressType}
              {address.isDefault && " (Default)"}
            </div>
            <div className="mt-2 font-medium">{address.fullName}</div>
            <div className="mt-1 text-sm">+91 {address.phone}</div>
            <div className="mt-2 text-sm text-muted-foreground">
              {address.houseNo}, {address.apartment}
            </div>
            <div className="mt-1 text-sm text-muted-foreground">{address.landmark}</div>
            <div className="mt-1 text-sm text-muted-foreground">
              {address.city}, {address.state} - {address.pincode}
            </div>

            <div className="mt-4 flex gap-2">
              <button
                onClick={() => deliverHere(address.id)}
                className="flex-1 rounded-lg bg-primary text-white px-3 py-2 text-sm"
              >
                Deliver Here
              </button>
              <button
                onClick={() => editAddress(address)}
                className="flex-1 rounded-lg border px-3 py-2 text-sm"
              >
                Edit
              </button>
              <button
                onClick={() => deleteAddress(address.id)}
                className="flex-1 rounded-lg bg-red-500 text-white px-3 py-2 text-sm"
              >
                Delete
              </button>
            </div>
          </div>
        ))}

        <button onClick={toggleForm} className="w-full rounded-xl bg-primary text-white py-3">
          {showForm ? "Cancel" : "+ Add New Address"}
        </button>

        {showForm && (
          <div className="mt-4 rounded-xl border p-4 space-y-3">
            <button
  type="button"
  onClick={detectCurrentLocation}
  disabled={detectingLocation}
  className="w-full rounded-xl border border-primary bg-primary/5 text-primary py-3 font-semibold disabled:opacity-60"
>
  {detectingLocation
    ? "Detecting Location..."
    : "📍 Use My Current Location"}
</button>

{latitude !== null && longitude !== null && (
  <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
    <p className="font-semibold">✓ Location detected</p>
    <p>Latitude: {latitude}</p>
    <p>Longitude: {longitude}</p>
    <p>
      Accuracy: approximately {Math.round(locationAccuracy || 0)} meters
    </p>
  </div>
)}
            <input placeholder="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} className={field} />
            <input placeholder="Phone Number" inputMode="numeric" maxLength={10} value={phone} onChange={(e) => setPhone(e.target.value)} className={field} />
            <input placeholder="House / Flat No" value={houseNo} onChange={(e) => setHouseNo(e.target.value)} className={field} />
            <input placeholder="Apartment / Building" value={apartment} onChange={(e) => setApartment(e.target.value)} className={field} />
            <input placeholder="Landmark" value={landmark} onChange={(e) => setLandmark(e.target.value)} className={field} />
            <input placeholder="City" value={city} onChange={(e) => setCity(e.target.value)} className={field} />
            <input placeholder="State" value={stateName} onChange={(e) => setStateName(e.target.value)} className={field} />
            <input placeholder="Pincode" inputMode="numeric" maxLength={6} value={pincode} onChange={(e) => setPincode(e.target.value)} className={field} />

            <select value={addressType} onChange={(e) => setAddressType(e.target.value)} className={field}>
              <option>Home</option>
              <option>Work</option>
              <option>Other</option>
            </select>

            <button
              onClick={saveAddress}
              disabled={saving}
              className="w-full rounded-xl bg-green-500 text-white py-3 disabled:opacity-60"
            >
              {saving ? "Saving..." : editingId ? "Update Address" : "Save Address"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}