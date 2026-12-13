import { createFileRoute } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import { useEffect, useState } from "react";
import { auth, db } from "@/lib/firebase";
import {
  collection,
  getDocs,
  query,
  where,
  addDoc,
  serverTimestamp,
} from "firebase/firestore";
import { deleteDoc, doc } from "firebase/firestore";
import { updateDoc } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { useNavigate } from "@tanstack/react-router";

export const Route = createFileRoute("/addresses")({
  component: Addresses,
});

function Addresses() {
  const navigate = useNavigate();
const [addresses, setAddresses] = useState<any[]>([]);
const [showForm, setShowForm] = useState(false);
const [fullName, setFullName] = useState("");
const [phone, setPhone] = useState("");

const [houseNo, setHouseNo] = useState("");
const [apartment, setApartment] = useState("");
const [landmark, setLandmark] = useState("");

const [city, setCity] = useState("");
const [stateName, setStateName] = useState("");
const [pincode, setPincode] = useState("");
const [editingId, setEditingId] = useState("");



const makeDefault = async (selectedId: string) => {
    for (const address of addresses) {
      await updateDoc(
        doc(db, "addresses", address.id),
        {
          isDefault: address.id === selectedId,
        }
      );
    }
  
    setAddresses((prev) =>
      prev.map((address) => ({
        ...address,
        isDefault: address.id === selectedId,
      }))
    );
  
    alert("Default Address Updated");
  };

const deleteAddress = async (id: string) => {
    await deleteDoc(doc(db, "addresses", id));
  
    setAddresses((prev) =>
      prev.filter((address) => address.id !== id)
    );
  
    alert("Address Deleted");
  };

const [addressType, setAddressType] = useState("Home");
useEffect(() => {
  const unsubscribe = onAuthStateChanged(
    auth,
    async (user) => {
      if (!user) return;

      const q = query(
        collection(db, "addresses"),
        where("userId", "==", user.uid)
      );

      const snapshot = await getDocs(q);

      const data = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      console.log("ADDRESSES:", data);

      setAddresses(data);
    }
  );

  return () => unsubscribe();
}, []);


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
      
        setShowForm(true);
      };

      const saveAddress = async () => {
        const user = auth.currentUser;
      
        if (!user) {
          console.log("NO USER");
          return;
        }
      
        try {
          if (editingId) {
            await updateDoc(
              doc(db, "addresses", editingId),
              {
                fullName,
                phone,
                houseNo,
                apartment,
                landmark,
                city,
                state: stateName,
                pincode,
                addressType,
              }
            );
      
            alert("Address Updated");
          } else {
            console.log("BEFORE ADDDOC");
      
            const docRef = await addDoc(
              collection(db, "addresses"),
              {
                userId: user.uid,
                fullName,
                phone,
                houseNo,
                apartment,
                landmark,
                city,
                state: stateName,
                pincode,
                addressType,
                isDefault: false,
                createdAt: serverTimestamp(),
              }
            );
      
            console.log("AFTER ADDDOC");
            console.log("DOC ID:", docRef.id);
      
            alert("Address Added");
          }
      
          setShowForm(false);
          setEditingId("");
      
          console.log("ADDRESS SAVED");
      
        } catch (error) {
          console.error(
            "ADDRESS ERROR:",
            error
          );
        }
      };


  return (
    <div className="phone-frame flex flex-col bg-background">
      <TopBar title="Saved Addresses" />

      <div className ="p-4">
      {addresses.map((address) => (
  <div
    key={address.id}
    className="rounded-xl border p-4 mb-4 bg-card"
  >
    <div className="font-bold text-base">
      🏠 {address.addressType}
      {address.isDefault && " (Default)"}
    </div>

    <div className=" mt-2 font-medium">
      {address.fullName}
    </div>

    <div className="mt-1 text-sm">
      +91 {address.phone}
    </div>

    <div className="mt-1 text-sm text-muted-foreground mt-2">
      {address.houseNo}, {address.apartment}
    </div>

    <div className="mt-1 text-sm text-muted-foreground">
      {address.landmark}
    </div>

    <div className="mt-1 text-sm text-muted-foreground">
      {address.city}, {address.state} - {address.pincode}
    </div>
    <div className="mt-4 flex gap-2">

<button
  onClick={async () => {
    await makeDefault(address.id);

    navigate({
      to: "/checkout",
    });
  }}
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


<button
  onClick={() => setShowForm(!showForm)}
  className="w-full rounded-xl bg-primary text-white py-3"
>
  + Add New Address
</button>

{showForm && (
  <div className="mt-4 rounded-xl border p-4 space-y-3">

    <input
      placeholder="Full Name"
      value={fullName}
      onChange={(e) => setFullName(e.target.value)}
      className="w-full border rounded p-2"
    />

    <input
      placeholder="Phone Number"
      value={phone}
      onChange={(e) => setPhone(e.target.value)}
      className="w-full border rounded p-2"
    />

    <input
      placeholder="House / Flat No"
      value={houseNo}
      onChange={(e) => setHouseNo(e.target.value)}
      className="w-full border rounded p-2"
    />

    <input
      placeholder="Apartment / Building"
      value={apartment}
      onChange={(e) => setApartment(e.target.value)}
      className="w-full border rounded p-2"
    />

    <input
      placeholder="Landmark"
      value={landmark}
      onChange={(e) => setLandmark(e.target.value)}
      className="w-full border rounded p-2"
    />

    <input
      placeholder="City"
      value={city}
      onChange={(e) => setCity(e.target.value)}
      className="w-full border rounded p-2"
    />

    <input
      placeholder="State"
      value={stateName}
      onChange={(e) => setStateName(e.target.value)}
      className="w-full border rounded p-2"
    />

    <input
      placeholder="Pincode"
      value={pincode}
      onChange={(e) => setPincode(e.target.value)}
      className="w-full border rounded p-2"
    />

    <select
      value={addressType}
      onChange={(e) => setAddressType(e.target.value)}
      className="w-full border rounded p-2"
    >
      <option>Home</option>
      <option>Work</option>
      <option>Other</option>
    </select>

    <button
      onClick={saveAddress}
      className="w-full rounded-xl bg-green-500 text-white py-3"
    >
      Save Address
    </button>

  </div>
)}
</div>

</div>

    
  );
}