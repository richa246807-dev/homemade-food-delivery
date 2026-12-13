import { createFileRoute } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";

export const Route = createFileRoute("/privacy")({
  component: Privacy,
});

function Privacy() {
  return (
    <div className="phone-frame flex flex-col bg-background">
      <TopBar title="Privacy Policy" />

      <div className="p-4 space-y-3 text-sm">
        <p>
          GharKaKhana collects basic user information such as
          name, email, phone number and delivery address.
        </p>

        <p>
          We use this information only for order processing,
          delivery and customer support.
        </p>

        <p>
          We do not sell your personal data to third parties.
        </p>
      </div>
    </div>
  );
}