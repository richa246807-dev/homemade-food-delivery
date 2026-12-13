import { createFileRoute } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";

export const Route = createFileRoute("/terms")({
  component: Terms,
});

function Terms() {
  return (
    <div className="phone-frame flex flex-col bg-background">
      <TopBar title="Terms & Conditions" />

      <div className="p-4 space-y-3 text-sm">
        <p>
          Orders once confirmed may not be cancellable after
          preparation starts.
        </p>

        <p>
          Users must provide accurate delivery information.
        </p>

        <p>
          GharKaKhana reserves the right to suspend accounts
          involved in fraudulent activity.
        </p>
      </div>
    </div>
  );
}