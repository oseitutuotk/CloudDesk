import { lazy, Suspense } from "react";
import { Providers } from "@/app/Providers";
import { envError } from "@/lib/env";

// Only bundled in development; the import is removed from production builds.
const UiGallery = import.meta.env.DEV ? lazy(() => import("@/dev/UiGallery")) : null;

/** Temporary root. Routing arrives with the auth step. */
export function App() {
  if (UiGallery && window.location.pathname === "/_ui") {
    return (
      <Providers>
        <Suspense>
          <UiGallery />
        </Suspense>
      </Providers>
    );
  }

  if (envError) {
    return (
      <main className="grid min-h-dvh place-items-center p-6">
        <div className="max-w-md rounded-card border border-line bg-surface p-6">
          <h1 className="text-md font-semibold">Configuration needed</h1>
          <p className="mt-2 text-muted">{envError}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <p className="text-muted">Setup complete.</p>
    </main>
  );
}
