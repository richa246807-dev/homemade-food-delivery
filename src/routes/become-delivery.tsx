import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import {
  User,
  Mail,
  Phone,
  MapPin,
  Bike,
  ArrowLeft,
  CreditCard,
} from "lucide-react";

export const Route = createFileRoute("/become-delivery")({
  component: BecomeDelivery,
});

function BecomeDelivery() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    address: "",
    vehicleType: "",
    vehicleNumber: "",
    licenseNumber: "",
    experience: "",
  });

  const [loading, setLoading] = useState(false);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (
      !form.fullName.trim() ||
      !form.email.trim() ||
      !form.phone.trim() ||
      !form.address.trim() ||
      !form.vehicleType ||
      !form.vehicleNumber.trim() ||
      !form.licenseNumber.trim()
    ) {
      alert("Please fill all required fields.");
      return;
    }

    if (!/^[6-9]\d{9}$/.test(form.phone.trim())) {
      alert("Please enter a valid 10-digit mobile number.");
      return;
    }

    try {
      setLoading(true);

      await addDoc(collection(db, "deliveryApplications"), {
        fullName: form.fullName.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        address: form.address.trim(),
        vehicleType: form.vehicleType,
        vehicleNumber: form.vehicleNumber.trim().toUpperCase(),
        licenseNumber: form.licenseNumber.trim().toUpperCase(),
        experience: form.experience.trim(),
        status: "pending",
        createdAt: serverTimestamp(),
      });

      alert("Delivery Partner application submitted successfully!");

      setForm({
        fullName: "",
        email: "",
        phone: "",
        address: "",
        vehicleType: "",
        vehicleNumber: "",
        licenseNumber: "",
        experience: "",
      });

      await navigate({ to: "/login" });
    } catch (error) {
      console.error("Delivery application error:", error);
      alert("Unable to submit application. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background px-5 py-8">
      <div className="mx-auto max-w-xl">
        <Link
          to="/signup"
          className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Link>

        <div className="mb-7 text-center">
          <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
            <Bike className="h-9 w-9 text-primary" />
          </div>

          <h1 className="text-2xl font-bold">
            Become a Delivery Partner
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Join GharKaKhana and deliver homemade happiness.
            Submit your details for admin approval.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-sm"
        >
          <Field
            icon={<User className="h-4 w-4" />}
            name="fullName"
            placeholder="Full Name *"
            value={form.fullName}
            onChange={handleChange}
            required
          />

          <Field
            icon={<Mail className="h-4 w-4" />}
            name="email"
            type="email"
            placeholder="Email Address *"
            value={form.email}
            onChange={handleChange}
            required
          />

          <Field
            icon={<Phone className="h-4 w-4" />}
            name="phone"
            type="tel"
            placeholder="10-digit Mobile Number *"
            value={form.phone}
            onChange={handleChange}
            required
          />

          <div>
            <label className="mb-2 block text-sm font-medium">
              Address *
            </label>

            <div className="flex gap-3 rounded-xl border border-input bg-background p-3">
              <MapPin className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" />
              <textarea
                name="address"
                placeholder="Enter your complete address"
                value={form.address}
                onChange={handleChange}
                required
                rows={3}
                className="w-full resize-none bg-transparent text-sm outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Vehicle Type *
            </label>

            <select
              name="vehicleType"
              value={form.vehicleType}
              onChange={handleChange}
              required
              className="h-12 w-full rounded-xl border border-input bg-background px-4 text-sm"
            >
              <option value="">Select vehicle</option>
              <option value="Bike">Bike</option>
              <option value="Scooter">Scooter</option>
              <option value="Cycle">Cycle</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <Field
            icon={<Bike className="h-4 w-4" />}
            name="vehicleNumber"
            placeholder="Vehicle Registration Number *"
            value={form.vehicleNumber}
            onChange={handleChange}
            required
          />

          <Field
            icon={<CreditCard className="h-4 w-4" />}
            name="licenseNumber"
            placeholder="Driving Licence Number *"
            value={form.licenseNumber}
            onChange={handleChange}
            required
          />

          <Field
            name="experience"
            placeholder="Delivery Experience (e.g. 1 year)"
            value={form.experience}
            onChange={handleChange}
          />

          <button
            type="submit"
            disabled={loading}
            className="h-12 w-full rounded-xl bg-primary font-semibold text-primary-foreground disabled:opacity-50"
          >
            {loading ? "Submitting..." : "Submit Application"}
          </button>

          <p className="text-center text-xs text-muted-foreground">
            Your application will be reviewed by the GharKaKhana admin team.
          </p>
        </form>
      </div>
    </div>
  );
}

function Field({ icon, ...props }: any) {
  return (
    <label className="flex min-h-12 items-center gap-3 rounded-xl border border-input bg-background px-4">
      {icon && (
        <span className="text-muted-foreground">{icon}</span>
      )}

      <input
        {...props}
        className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
      />
    </label>
  );
}
