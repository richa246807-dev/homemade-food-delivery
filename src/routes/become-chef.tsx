
import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { ChefHat, User, Mail, Phone, MapPin, Store, ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/become-chef")({
  component: BecomeChef,
});

function BecomeChef() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    kitchenName: "",
    address: "",
    foodCategory: "",
    experience: "",
    fssaiNumber: "",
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
      !form.kitchenName.trim() ||
      !form.address.trim() ||
      !form.foodCategory
    ) {
      alert("Please fill all required fields.");
      return;
    }

    if (!/^[6-9]\d{9}$/.test(form.phone.trim())) {
      alert("Please enter a valid 10-digit Indian mobile number.");
      return;
    }

    try {
      setLoading(true);

      await addDoc(collection(db, "chefApplications"), {
        fullName: form.fullName.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        kitchenName: form.kitchenName.trim(),
        address: form.address.trim(),
        foodCategory: form.foodCategory,
        experience: form.experience.trim(),
        fssaiNumber: form.fssaiNumber.trim(),
        status: "pending",
        createdAt: serverTimestamp(),
      });

      alert("Your chef application has been submitted successfully!");

      setForm({
        fullName: "",
        email: "",
        phone: "",
        kitchenName: "",
        address: "",
        foodCategory: "",
        experience: "",
        fssaiNumber: "",
      });

      await navigate({ to: "/login" });
    } catch (error) {
      console.error("Chef application error:", error);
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
            <ChefHat className="h-9 w-9 text-primary" />
          </div>

          <h1 className="text-2xl font-bold">Become a Home Chef</h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Share your homemade food with people around you.
            Submit your details for admin review.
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

          <Field
            icon={<Store className="h-4 w-4" />}
            name="kitchenName"
            placeholder="Kitchen / Business Name *"
            value={form.kitchenName}
            onChange={handleChange}
            required
          />

          <div>
            <label className="mb-2 block text-sm font-medium">
              Food Category *
            </label>
            <select
              name="foodCategory"
              value={form.foodCategory}
              onChange={handleChange}
              required
              className="h-12 w-full rounded-xl border border-input bg-background px-4 text-sm"
            >
              <option value="">Select food category</option>
              <option value="North Indian">North Indian</option>
              <option value="South Indian">South Indian</option>
              <option value="Snacks">Snacks</option>
              <option value="Sweets">Sweets</option>
              <option value="Healthy Food">Healthy Food</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Kitchen Address *
            </label>
            <div className="flex gap-3 rounded-xl border border-input bg-background p-3">
              <MapPin className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" />
              <textarea
                name="address"
                placeholder="Enter complete kitchen address"
                value={form.address}
                onChange={handleChange}
                required
                rows={3}
                className="w-full resize-none bg-transparent text-sm outline-none"
              />
            </div>
          </div>

          <Field
            name="experience"
            placeholder="Cooking Experience (e.g. 3 years)"
            value={form.experience}
            onChange={handleChange}
          />

          <Field
            name="fssaiNumber"
            placeholder="FSSAI Registration / License Number (if applicable)"
            value={form.fssaiNumber}
            onChange={handleChange}
          />

          <button
            type="submit"
            disabled={loading}
            className="h-12 w-full rounded-xl bg-primary font-semibold text-primary-foreground disabled:opacity-50"
          >
            {loading ? "Submitting..." : "Submit Chef Application"}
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
