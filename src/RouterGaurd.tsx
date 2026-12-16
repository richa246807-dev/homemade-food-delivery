
import { useEffect, useState } from "react";
import { RouterProvider } from "@tanstack/react-router";
import { getRouter } from "./router";
import { listenAuth } from "@/lib/authListener";

export default function RouterGuard() {
  const [router] = useState(() => getRouter());
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = listenAuth((user) => {
      // Wait until Firebase confirms authentication state
      setAuthLoading(false);

      // Do not globally redirect logged-out users here.
      // Public pages like login and signup must remain accessible.
    });

    return () => unsubscribe();
  }, []);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">
          Loading GharKaKhana...
        </p>
      </div>
    );
  }

  return <RouterProvider router={router} />;
}
